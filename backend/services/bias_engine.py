import warnings
from typing import Optional

import numpy as np
import pandas as pd
from fairlearn.metrics import (
    MetricFrame,
    demographic_parity_difference,
    demographic_parity_ratio,
    equalized_odds_difference,
    false_negative_rate,
    false_positive_rate,
    selection_rate,
)
from sklearn.preprocessing import LabelEncoder

warnings.filterwarnings("ignore")


class BiasEngine:
    """
    Core bias detection engine. Supports:
    - Dataset-level bias (pre-model)
    - Model-level bias (post-prediction)
    - Intersectional analysis (multiple protected attributes simultaneously)
    - Proxy detection (attributes correlated with protected classes)
    """

    def __init__(self):
        self.results = {}

    # ─────────────────────────────────────────────────────────────────────────
    # DATASET AUDIT
    # ─────────────────────────────────────────────────────────────────────────

    def audit_dataset(
        self,
        df: pd.DataFrame,
        protected_attributes: list[str],
        label_column: str,
        favorable_label: int = 1,
        proxy_threshold: float = 0.5,
    ) -> dict:
        """
        Run full dataset-level bias audit.
        Returns metrics for each protected attribute and intersections.
        """
        results = {
            "per_attribute": {},
            "intersectional": {},
            "proxy_attributes": [],
            "dataset_stats": self._dataset_stats(df, protected_attributes, label_column),
        }

        for attr in protected_attributes:
            results["per_attribute"][attr] = self._attribute_metrics(
                df, attr, label_column, favorable_label
            )

        if len(protected_attributes) >= 2:
            for i in range(len(protected_attributes)):
                for j in range(i + 1, len(protected_attributes)):
                    a1, a2 = protected_attributes[i], protected_attributes[j]
                    key = f"{a1}_x_{a2}"
                    results["intersectional"][key] = self._intersectional_metrics(
                        df, a1, a2, label_column, favorable_label
                    )

        results["proxy_attributes"] = self._detect_proxies(
            df, protected_attributes, label_column, threshold=proxy_threshold
        )

        return results

    def _dataset_stats(self, df, protected_attrs, label_col):
        stats = {"total_rows": len(df), "label_distribution": {}}
        for val in df[label_col].unique():
            stats["label_distribution"][str(val)] = int((df[label_col] == val).sum())
        for attr in protected_attrs:
            stats[f"{attr}_distribution"] = df[attr].value_counts().to_dict()
        return stats

    def _attribute_metrics(self, df, attr, label_col, favorable_label):
        groups = df[attr].unique()
        metrics = {}

        for group in groups:
            group_df = df[df[attr] == group]
            positive_rate = (group_df[label_col] == favorable_label).mean()
            metrics[str(group)] = {
                "count": int(len(group_df)),
                "positive_rate": round(float(positive_rate), 4),
                "share_of_total": round(len(group_df) / len(df), 4),
            }

        rates = [v["positive_rate"] for v in metrics.values()]
        if max(rates) > 0:
            disparate_impact = min(rates) / max(rates)
        else:
            disparate_impact = 1.0

        spd = max(rates) - min(rates)

        return {
            "group_metrics": metrics,
            "disparate_impact_ratio": round(disparate_impact, 4),
            "statistical_parity_difference": round(spd, 4),
            "eeoc_flag": disparate_impact < 0.8,
            "severity": self._severity(disparate_impact),
        }

    def _intersectional_metrics(self, df, attr1, attr2, label_col, favorable_label):
        df = df.copy()
        df["_intersection"] = df[attr1].astype(str) + " × " + df[attr2].astype(str)
        return self._attribute_metrics(df, "_intersection", label_col, favorable_label)

    def _detect_proxies(self, df, protected_attrs, label_col, threshold=0.5):
        proxies = []
        non_protected = [c for c in df.columns if c not in protected_attrs + [label_col]]

        for pattr in protected_attrs:
            if df[pattr].dtype == "object":
                le = LabelEncoder()
                pattr_encoded = le.fit_transform(df[pattr].astype(str))
            else:
                pattr_encoded = df[pattr].values

            for col in non_protected:
                try:
                    if df[col].dtype == "object":
                        le = LabelEncoder()
                        col_encoded = le.fit_transform(df[col].astype(str))
                    else:
                        col_encoded = df[col].fillna(df[col].median()).values

                    corr = abs(np.corrcoef(pattr_encoded, col_encoded)[0, 1])
                    if corr >= threshold:
                        proxies.append(
                            {
                                "column": col,
                                "correlated_with": pattr,
                                "correlation": round(float(corr), 4),
                                "risk": "high" if corr >= 0.7 else "medium",
                            }
                        )
                except Exception:
                    pass

        return sorted(proxies, key=lambda x: x["correlation"], reverse=True)

    # ─────────────────────────────────────────────────────────────────────────
    # MODEL AUDIT
    # ─────────────────────────────────────────────────────────────────────────

    def audit_model(
        self,
        df: pd.DataFrame,
        y_true: pd.Series,
        y_pred: pd.Series,
        protected_attributes: list[str],
        favorable_label: int = 1,
    ) -> dict:
        """
        Run fairness metrics on model predictions using Fairlearn MetricFrame.
        """
        results = {"per_attribute": {}, "intersectional": {}, "overall": {}}

        results["overall"] = {
            "accuracy": round(float((y_true == y_pred).mean()), 4),
            "positive_prediction_rate": round(float((y_pred == favorable_label).mean()), 4),
        }

        for attr in protected_attributes:
            sensitive = df[attr]

            mf = MetricFrame(
                metrics={
                    "selection_rate": selection_rate,
                    "false_positive_rate": false_positive_rate,
                    "false_negative_rate": false_negative_rate,
                },
                y_true=y_true,
                y_pred=y_pred,
                sensitive_features=sensitive,
            )

            dpd = demographic_parity_difference(y_true, y_pred, sensitive_features=sensitive)
            dpr = demographic_parity_ratio(y_true, y_pred, sensitive_features=sensitive)
            eod = equalized_odds_difference(y_true, y_pred, sensitive_features=sensitive)

            results["per_attribute"][attr] = {
                "by_group": mf.by_group.round(4).to_dict(),
                "demographic_parity_difference": round(float(dpd), 4),
                "demographic_parity_ratio": round(float(dpr), 4),
                "equalized_odds_difference": round(float(eod), 4),
                "eeoc_flag": float(dpr) < 0.8,
                "severity": self._severity(float(dpr)),
            }

        results["counterfactual"] = self._counterfactual_check(df, y_pred, protected_attributes)

        return results

    def _counterfactual_check(self, df, y_pred, protected_attrs):
        results = {}
        for attr in protected_attrs:
            groups = df[attr].unique()
            if len(groups) == 2:
                g0, g1 = groups
                pred_g0 = y_pred[df[attr] == g0].mean()
                pred_g1 = y_pred[df[attr] == g1].mean()
                results[attr] = {
                    "prediction_rate_group_0": round(float(pred_g0), 4),
                    "prediction_rate_group_1": round(float(pred_g1), 4),
                    "difference": round(abs(float(pred_g0) - float(pred_g1)), 4),
                    "counterfactual_risk": abs(float(pred_g0) - float(pred_g1)) > 0.1,
                }
        return results

    # ─────────────────────────────────────────────────────────────────────────
    # HELPERS
    # ─────────────────────────────────────────────────────────────────────────

    def _severity(self, ratio: float) -> str:
        if ratio >= 0.9:
            return "low"
        elif ratio >= 0.8:
            return "medium"
        elif ratio >= 0.6:
            return "high"
        else:
            return "critical"

    def compute_overall_fairness_score(self, audit_results: dict) -> float:
        scores = []
        for attr_data in audit_results.get("per_attribute", {}).values():
            di = attr_data.get("disparate_impact_ratio") or attr_data.get(
                "demographic_parity_ratio"
            )
            if di is not None:
                scores.append(min(float(di), 1.0) * 100)
        return round(float(np.mean(scores)), 1) if scores else 100.0
