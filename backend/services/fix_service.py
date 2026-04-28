import warnings
from typing import Optional

import numpy as np
import pandas as pd
from imblearn.over_sampling import SMOTE
from sklearn.utils import resample


class FixService:
    """
    Implements three bias remediation strategies:
    1. Reweighting — assign sample weights to balance outcome rates
    2. Resampling — oversample underrepresented groups (SMOTE-based)
    3. Threshold optimization — find group-specific decision thresholds
    """

    def reweight(
        self,
        df: pd.DataFrame,
        protected_attr: str,
        label_column: str,
        favorable_label: int = 1,
    ) -> pd.Series:
        n = len(df)
        weights = pd.Series(1.0, index=df.index)

        groups = df[protected_attr].unique()
        labels = df[label_column].unique()

        for g in groups:
            for l in labels:
                mask = (df[protected_attr] == g) & (df[label_column] == l)
                cell_size = mask.sum()
                if cell_size == 0:
                    continue
                expected = n / (len(groups) * len(labels))
                weights[mask] = expected / cell_size

        return weights

    def resample_dataset(
        self,
        df: pd.DataFrame,
        protected_attr: str,
        label_column: str,
        strategy: str = "smote",
    ) -> pd.DataFrame:
        from sklearn.preprocessing import LabelEncoder

        df_enc = df.copy()
        for col in df_enc.select_dtypes(include="object").columns:
            le = LabelEncoder()
            df_enc[col] = le.fit_transform(df_enc[col].astype(str))

        X = df_enc.drop(columns=[label_column])
        y = df_enc[label_column]

        if strategy == "smote":
            try:
                sm = SMOTE(random_state=42)
                X_res, y_res = sm.fit_resample(X, y)
                df_res = pd.DataFrame(X_res, columns=X.columns)
                df_res[label_column] = y_res
                return df_res
            except Exception:
                strategy = "oversample"

        if strategy == "oversample":
            mode_val = df[label_column].mode()[0]
            majority = df[df[label_column] == mode_val]
            dfs = [majority]
            for val in df[label_column].unique():
                if val != mode_val:
                    minority = df[df[label_column] == val]
                    upsampled = resample(
                        minority, replace=True, n_samples=len(majority), random_state=42
                    )
                    dfs.append(upsampled)
            return pd.concat(dfs).sample(frac=1, random_state=42).reset_index(drop=True)

        return df

    def optimize_thresholds(
        self,
        df: pd.DataFrame,
        y_pred_proba: pd.Series,
        protected_attr: str,
        label_column: str,
        target_metric: str = "equalized_odds",
    ) -> dict:
        warnings.filterwarnings("ignore")

        groups = df[protected_attr].unique()
        thresholds = {}

        for g in groups:
            mask = df[protected_attr] == g
            group_proba = y_pred_proba[mask]
            group_labels = df[label_column][mask]

            best_t, best_score = 0.5, -1
            for t in np.arange(0.1, 0.91, 0.05):
                preds = (group_proba >= t).astype(int)
                tp = ((preds == 1) & (group_labels == 1)).sum()
                tn = ((preds == 0) & (group_labels == 0)).sum()
                fp = ((preds == 1) & (group_labels == 0)).sum()
                fn = ((preds == 0) & (group_labels == 1)).sum()
                tpr = tp / (tp + fn + 1e-9)
                tnr = tn / (tn + fp + 1e-9)
                balanced = (tpr + tnr) / 2
                if balanced > best_score:
                    best_score = balanced
                    best_t = t

            thresholds[str(g)] = round(float(best_t), 2)

        return thresholds

    def apply_fix_and_measure(
        self,
        df: pd.DataFrame,
        protected_attr: str,
        label_column: str,
        fix_type: str,
        bias_engine,
        favorable_label: int = 1,
    ) -> dict:
        before = bias_engine.audit_dataset(df, [protected_attr], label_column, favorable_label)

        if fix_type == "resample":
            fixed_df = self.resample_dataset(df, protected_attr, label_column)
        else:
            weights = self.reweight(df, protected_attr, label_column, favorable_label)
            fixed_df = df.sample(n=len(df), weights=weights, replace=True, random_state=42)

        after = bias_engine.audit_dataset(fixed_df, [protected_attr], label_column, favorable_label)

        return {
            "fix_type": fix_type,
            "before": before,
            "after": after,
            "before_score": bias_engine.compute_overall_fairness_score(before),
            "after_score": bias_engine.compute_overall_fairness_score(after),
            "fixed_dataset_rows": len(fixed_df),
        }
