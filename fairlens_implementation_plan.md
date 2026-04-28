# FairLens — Complete Agent Implementation Plan

> Give this entire document to your coding agent. It contains every file, API call, 
> environment variable, and integration needed to build FairLens end to end.

---

## 0. Project Overview

FairLens is a web application that lets non-technical users (HR managers, compliance officers,
healthcare administrators) audit datasets and ML models for bias, get plain-language explanations
via Gemini, receive actionable fix recommendations, and monitor fairness continuously in production.

**Stack:**
- Frontend: React 18 + Vite + TailwindCSS + shadcn/ui
- Backend: Python FastAPI on Google Cloud Run
- ML/Bias Engine: Fairlearn + AIF360 + custom metrics
- Google Services: Vertex AI, Gemini 1.5 Pro, BigQuery, Firebase Auth, Looker Studio embed
- Database: Firestore (audit logs) + BigQuery (large datasets)
- Storage: Google Cloud Storage (uploaded datasets/models)
- Auth: Firebase Authentication

---

## 1. Repository Structure

```
fairlens/
├── frontend/                          # React app
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/                    # shadcn/ui components
│   │   │   ├── layout/
│   │   │   │   ├── Sidebar.jsx
│   │   │   │   ├── Navbar.jsx
│   │   │   │   └── Layout.jsx
│   │   │   ├── upload/
│   │   │   │   ├── DataUploader.jsx   # CSV / BigQuery connector
│   │   │   │   └── ModelUploader.jsx  # .pkl / .joblib / ONNX upload
│   │   │   ├── audit/
│   │   │   │   ├── AuditWizard.jsx    # Step-by-step audit flow
│   │   │   │   ├── AttributeMapper.jsx # Map columns to protected attributes
│   │   │   │   ├── MetricsPanel.jsx   # Fairness score cards
│   │   │   │   ├── BiasReport.jsx     # Gemini plain-language report
│   │   │   │   └── BiasHeatmap.jsx    # Intersectional heatmap
│   │   │   ├── fix/
│   │   │   │   ├── FixEngine.jsx      # Fix recommendations
│   │   │   │   └── FixPreview.jsx     # Before/after metrics
│   │   │   ├── monitor/
│   │   │   │   ├── MonitorDashboard.jsx
│   │   │   │   └── LookerEmbed.jsx
│   │   │   └── certificate/
│   │   │       └── ComplianceCert.jsx
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── NewAudit.jsx
│   │   │   ├── AuditResults.jsx
│   │   │   ├── Monitor.jsx
│   │   │   └── Dashboard.jsx
│   │   ├── hooks/
│   │   │   ├── useAudit.js
│   │   │   ├── useAuth.js
│   │   │   └── useMonitor.js
│   │   ├── services/
│   │   │   ├── api.js                 # All backend API calls
│   │   │   ├── firebase.js            # Firebase init + auth
│   │   │   └── storage.js             # GCS upload helpers
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── public/
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
│
├── backend/                           # FastAPI app
│   ├── main.py                        # FastAPI app entry point
│   ├── routers/
│   │   ├── audit.py                   # /audit/* endpoints
│   │   ├── dataset.py                 # /dataset/* endpoints
│   │   ├── model.py                   # /model/* endpoints
│   │   ├── fix.py                     # /fix/* endpoints
│   │   ├── monitor.py                 # /monitor/* endpoints
│   │   └── certificate.py             # /certificate/* endpoints
│   ├── services/
│   │   ├── bias_engine.py             # Core bias detection logic
│   │   ├── gemini_service.py          # Gemini API integration
│   │   ├── vertex_service.py          # Vertex AI integration
│   │   ├── bigquery_service.py        # BigQuery integration
│   │   ├── fix_service.py             # Remediation algorithms
│   │   ├── firestore_service.py       # Firestore CRUD
│   │   └── gcs_service.py             # GCS upload/download
│   ├── models/
│   │   ├── audit_models.py            # Pydantic request/response models
│   │   ├── dataset_models.py
│   │   └── fix_models.py
│   ├── utils/
│   │   ├── auth.py                    # Firebase token verification
│   │   ├── metrics.py                 # Fairness metric calculations
│   │   └── pdf_gen.py                 # Compliance certificate PDF
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
│
├── infra/                             # Google Cloud infrastructure
│   ├── cloudbuild.yaml                # Cloud Build CI/CD
│   ├── cloud_run_backend.yaml
│   └── bigquery_schemas/
│       ├── audit_results.json
│       └── fairness_metrics.json
│
└── README.md
```

---

## 2. Environment Variables

### Backend `.env`
```
GOOGLE_CLOUD_PROJECT=your-project-id
GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
GCS_BUCKET_NAME=fairlens-uploads
BIGQUERY_DATASET=fairlens_data
FIRESTORE_COLLECTION=audits
GEMINI_MODEL=gemini-1.5-pro
VERTEX_LOCATION=us-central1
FIREBASE_PROJECT_ID=your-firebase-project
FRONTEND_URL=http://localhost:5173
SECRET_KEY=your-secret-key
```

### Frontend `.env`
```
VITE_API_URL=http://localhost:8000
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_LOOKER_STUDIO_URL=https://datastudio.google.com/embed/...
```

---

## 3. Backend — Complete Implementation

### 3.1 `backend/requirements.txt`

```
fastapi==0.111.0
uvicorn[standard]==0.30.1
python-multipart==0.0.9
pydantic==2.7.1
pandas==2.2.2
numpy==1.26.4
scikit-learn==1.5.0
fairlearn==0.10.0
aif360==0.6.1
imbalanced-learn==0.12.3
google-cloud-aiplatform==1.52.0
google-cloud-bigquery==3.21.0
google-cloud-storage==2.16.0
google-cloud-firestore==2.16.0
google-generativeai==0.6.0
firebase-admin==6.5.0
reportlab==4.2.0
python-jose[cryptography]==3.3.0
httpx==0.27.0
joblib==1.4.2
onnxruntime==1.18.0
```

---

### 3.2 `backend/main.py`

```python
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from routers import audit, dataset, model, fix, monitor, certificate
import os

app = FastAPI(title="FairLens API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_URL", "http://localhost:5173")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(audit.router, prefix="/audit", tags=["audit"])
app.include_router(dataset.router, prefix="/dataset", tags=["dataset"])
app.include_router(model.router, prefix="/model", tags=["model"])
app.include_router(fix.router, prefix="/fix", tags=["fix"])
app.include_router(monitor.router, prefix="/monitor", tags=["monitor"])
app.include_router(certificate.router, prefix="/certificate", tags=["certificate"])

@app.get("/health")
async def health():
    return {"status": "ok"}
```

---

### 3.3 `backend/services/bias_engine.py`

This is the core of FairLens. Implement every function below exactly.

```python
import pandas as pd
import numpy as np
from fairlearn.metrics import (
    MetricFrame,
    demographic_parity_difference,
    demographic_parity_ratio,
    equalized_odds_difference,
    equalized_odds_ratio,
    false_positive_rate,
    false_negative_rate,
    selection_rate,
)
from aif360.datasets import BinaryLabelDataset
from aif360.metrics import BinaryLabelDatasetMetric, ClassificationMetric
from sklearn.preprocessing import LabelEncoder
from typing import Optional
import warnings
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
        protected_attributes: list[str],   # e.g. ["gender", "race"]
        label_column: str,                 # outcome column
        favorable_label: int = 1,         # which label value is "good"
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

        # Intersectional analysis for pairs
        if len(protected_attributes) >= 2:
            for i in range(len(protected_attributes)):
                for j in range(i + 1, len(protected_attributes)):
                    a1, a2 = protected_attributes[i], protected_attributes[j]
                    key = f"{a1}_x_{a2}"
                    results["intersectional"][key] = self._intersectional_metrics(
                        df, a1, a2, label_column, favorable_label
                    )

        # Proxy detection
        results["proxy_attributes"] = self._detect_proxies(
            df, protected_attributes, label_column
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

        # Compute disparate impact ratio (EEOC 4/5ths rule: < 0.8 = adverse impact)
        rates = [v["positive_rate"] for v in metrics.values()]
        if max(rates) > 0:
            disparate_impact = min(rates) / max(rates)
        else:
            disparate_impact = 1.0

        # Statistical parity difference
        spd = max(rates) - min(rates)

        return {
            "group_metrics": metrics,
            "disparate_impact_ratio": round(disparate_impact, 4),
            "statistical_parity_difference": round(spd, 4),
            "eeoc_flag": disparate_impact < 0.8,  # True = adverse impact detected
            "severity": self._severity(disparate_impact),
        }

    def _intersectional_metrics(self, df, attr1, attr2, label_col, favorable_label):
        """Analyze bias at the intersection of two attributes (e.g. Black women vs white men)"""
        df = df.copy()
        df["_intersection"] = df[attr1].astype(str) + " × " + df[attr2].astype(str)
        return self._attribute_metrics(df, "_intersection", label_col, favorable_label)

    def _detect_proxies(self, df, protected_attrs, label_col, threshold=0.5):
        """Find non-protected columns that are strongly correlated with protected attributes"""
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
                        proxies.append({
                            "column": col,
                            "correlated_with": pattr,
                            "correlation": round(float(corr), 4),
                            "risk": "high" if corr >= 0.7 else "medium",
                        })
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

        # Overall accuracy metrics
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

        # Counterfactual check
        results["counterfactual"] = self._counterfactual_check(
            df, y_pred, protected_attributes
        )

        return results

    def _counterfactual_check(self, df, y_pred, protected_attrs):
        """
        Flip each protected attribute and see what fraction of predictions would change.
        High flip rate = model is using the attribute for decision-making.
        """
        # NOTE: This is a simplified heuristic. For full counterfactual,
        # the trained model itself must be passed. This checks prediction
        # distribution shifts when the attribute distribution is simulated as equal.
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
        """Convert a disparate impact ratio to a human severity label."""
        if ratio >= 0.9:
            return "low"
        elif ratio >= 0.8:
            return "medium"
        elif ratio >= 0.6:
            return "high"
        else:
            return "critical"

    def compute_overall_fairness_score(self, audit_results: dict) -> float:
        """
        Produce a single 0–100 fairness score from full audit results.
        Weighted average of key metric ratios.
        """
        scores = []
        for attr_data in audit_results.get("per_attribute", {}).values():
            di = attr_data.get("disparate_impact_ratio") or attr_data.get("demographic_parity_ratio")
            if di is not None:
                # Map ratio to 0–100: 1.0 = 100, 0.8 = 80, 0.0 = 0
                scores.append(min(float(di), 1.0) * 100)
        return round(np.mean(scores), 1) if scores else 100.0
```

---

### 3.4 `backend/services/gemini_service.py`

```python
import google.generativeai as genai
import os
import json


class GeminiService:
    """Generates plain-language bias explanations using Gemini 1.5 Pro."""

    def __init__(self):
        genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
        self.model = genai.GenerativeModel(
            model_name=os.getenv("GEMINI_MODEL", "gemini-1.5-pro"),
            generation_config=genai.types.GenerationConfig(
                temperature=0.3,
                max_output_tokens=2048,
            ),
        )

    def generate_bias_report(
        self,
        audit_results: dict,
        use_case: str,          # "hiring", "loan", "medical", "other"
        organization_name: str,
        fairness_score: float,
    ) -> dict:
        """
        Generate a complete plain-language bias report for a non-technical audience.
        Returns structured sections.
        """

        prompt = f"""
You are an AI fairness expert writing a bias audit report for {organization_name}.
The report is for a {use_case} system and must be readable by a non-technical compliance officer.

AUDIT DATA:
{json.dumps(audit_results, indent=2)}

OVERALL FAIRNESS SCORE: {fairness_score}/100

Write a structured report with these EXACT sections. Use plain English. No technical jargon.
Format as JSON with these keys:

{{
  "executive_summary": "2-3 sentence summary. State whether bias was found and how serious.",
  "findings": [
    {{
      "attribute": "e.g. gender",
      "severity": "critical/high/medium/low",
      "plain_explanation": "Explain what the bias is in plain English. Use real numbers from the data. Avoid jargon.",
      "real_world_impact": "Explain what this means for real people who are affected.",
      "legal_risk": "Mention any relevant legal exposure (EEOC, GDPR, EU AI Act, etc.)"
    }}
  ],
  "proxy_warnings": [
    {{
      "column": "e.g. zip_code",
      "plain_explanation": "Why this seemingly neutral column may be causing hidden discrimination."
    }}
  ],
  "recommended_fixes": [
    {{
      "fix_name": "short name",
      "what_it_does": "plain explanation",
      "difficulty": "easy/medium/hard",
      "expected_improvement": "what metric will improve and by roughly how much"
    }}
  ],
  "positive_observations": "If anything is fair, mention it here.",
  "next_steps": "3 concrete action items for the organization."
}}

RULES:
- Never use terms like 'disparate impact ratio' or 'equalized odds difference' in plain text sections.
- Always use percentages and real numbers from the data.
- Be direct about severity. Do not soften critical findings.
- The report is for {use_case} decisions so frame impact accordingly.
"""

        response = self.model.generate_content(prompt)
        text = response.text.strip()

        # Strip markdown fences if present
        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]

        return json.loads(text)

    def generate_fix_explanation(self, fix_type: str, before_metrics: dict, after_metrics: dict) -> str:
        """Explain what a fix did in plain English."""
        prompt = f"""
A {fix_type} fix was applied to reduce bias in an AI system.

BEFORE: {json.dumps(before_metrics)}
AFTER: {json.dumps(after_metrics)}

Write 2 sentences explaining what improved, using percentages. Write for a non-technical manager.
"""
        return self.model.generate_content(prompt).text.strip()

    def generate_monitoring_alert(self, metric_name: str, threshold: float, current_value: float, use_case: str) -> str:
        """Generate a plain-language monitoring alert when bias drift is detected."""
        prompt = f"""
A fairness monitoring alert was triggered for a {use_case} AI system.
Metric: {metric_name}
Threshold: {threshold}
Current value: {current_value}

Write 2 sentences explaining this alert for a compliance officer. Be direct.
"""
        return self.model.generate_content(prompt).text.strip()
```

---

### 3.5 `backend/services/fix_service.py`

```python
import pandas as pd
import numpy as np
from sklearn.utils import resample
from imblearn.over_sampling import SMOTE
from typing import Optional


class FixService:
    """
    Implements three bias remediation strategies:
    1. Reweighting — assign sample weights to balance outcome rates
    2. Resampling — oversample underrepresented groups (SMOTE-based)
    3. Threshold optimization — find group-specific decision thresholds
       that equalize false positive/negative rates
    """

    def reweight(
        self,
        df: pd.DataFrame,
        protected_attr: str,
        label_column: str,
        favorable_label: int = 1,
    ) -> pd.Series:
        """
        Compute sample weights so each (group, label) cell has equal representation.
        Returns a Series of weights aligned with df.index.
        """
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
                # Expected count if perfectly balanced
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
        """
        Resample so all (group × label) combinations are balanced.
        strategy: 'smote' for synthetic oversampling, 'oversample' for simple duplication.
        """
        # Encode all categoricals for SMOTE
        df_enc = df.copy()
        encoders = {}
        for col in df_enc.select_dtypes(include="object").columns:
            from sklearn.preprocessing import LabelEncoder
            le = LabelEncoder()
            df_enc[col] = le.fit_transform(df_enc[col].astype(str))
            encoders[col] = le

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
                # Fallback to simple oversampling if SMOTE fails
                strategy = "oversample"

        if strategy == "oversample":
            majority = df[df[label_column] == df[label_column].mode()[0]]
            dfs = [majority]
            for val in df[label_column].unique():
                if val != df[label_column].mode()[0]:
                    minority = df[df[label_column] == val]
                    upsampled = resample(minority, replace=True, n_samples=len(majority), random_state=42)
                    dfs.append(upsampled)
            return pd.concat(dfs).sample(frac=1, random_state=42).reset_index(drop=True)

    def optimize_thresholds(
        self,
        df: pd.DataFrame,
        y_pred_proba: pd.Series,           # Model probability scores (0–1)
        protected_attr: str,
        label_column: str,
        target_metric: str = "equalized_odds",
    ) -> dict:
        """
        Find per-group decision thresholds that equalize a fairness metric.
        Returns dict: {group_value: optimal_threshold}
        """
        from fairlearn.postprocessing import ThresholdOptimizer
        from sklearn.dummy import DummyClassifier
        import warnings
        warnings.filterwarnings("ignore")

        groups = df[protected_attr].unique()
        thresholds = {}

        for g in groups:
            mask = df[protected_attr] == g
            group_proba = y_pred_proba[mask]
            group_labels = df[label_column][mask]

            # Find threshold that maximizes balanced accuracy for this group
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
        bias_engine,  # BiasEngine instance
        favorable_label: int = 1,
    ) -> dict:
        """
        Apply a fix and return before/after metrics.
        fix_type: 'reweight' | 'resample'
        """
        before = bias_engine.audit_dataset(df, [protected_attr], label_column, favorable_label)

        if fix_type == "resample":
            fixed_df = self.resample_dataset(df, protected_attr, label_column)
        else:
            # Reweighting doesn't change the dataset — just report what training with weights achieves
            fixed_df = df.copy()
            weights = self.reweight(df, protected_attr, label_column, favorable_label)
            # Simulate balanced dataset by weighted sampling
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
```

---

### 3.6 `backend/routers/audit.py`

```python
from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException, BackgroundTasks
from fastapi.responses import JSONResponse
import pandas as pd
import io
import json
import uuid
from datetime import datetime, timezone
from services.bias_engine import BiasEngine
from services.gemini_service import GeminiService
from services.firestore_service import FirestoreService
from services.gcs_service import GCSService
from utils.auth import verify_firebase_token

router = APIRouter()
bias_engine = BiasEngine()
gemini = GeminiService()
firestore = FirestoreService()
gcs = GCSService()


@router.post("/start")
async def start_audit(
    file: UploadFile = File(...),
    protected_attributes: str = Form(...),   # JSON array string
    label_column: str = Form(...),
    favorable_label: str = Form("1"),
    use_case: str = Form("other"),
    organization_name: str = Form("Your Organization"),
    user=Depends(verify_firebase_token),
):
    """
    Main audit endpoint. Accepts CSV, runs bias engine, generates Gemini report.
    Returns full audit results + Gemini report.
    """
    # Parse CSV
    contents = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(contents))
    except Exception as e:
        raise HTTPException(400, f"Could not parse CSV: {e}")

    protected_attrs = json.loads(protected_attributes)
    fav_label = int(favorable_label)

    # Validate columns
    missing = [c for c in protected_attrs + [label_column] if c not in df.columns]
    if missing:
        raise HTTPException(400, f"Columns not found: {missing}")

    # Run bias engine
    audit_results = bias_engine.audit_dataset(df, protected_attrs, label_column, fav_label)
    fairness_score = bias_engine.compute_overall_fairness_score(audit_results)

    # Generate Gemini plain-language report
    report = gemini.generate_bias_report(audit_results, use_case, organization_name, fairness_score)

    # Persist to Firestore
    audit_id = str(uuid.uuid4())
    audit_doc = {
        "id": audit_id,
        "user_id": user["uid"],
        "organization": organization_name,
        "use_case": use_case,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "fairness_score": fairness_score,
        "protected_attributes": protected_attrs,
        "label_column": label_column,
        "dataset_rows": len(df),
        "audit_results": audit_results,
        "gemini_report": report,
        "status": "complete",
    }
    await firestore.save_audit(audit_id, audit_doc)

    # Upload original dataset to GCS
    gcs_path = f"audits/{user['uid']}/{audit_id}/dataset.csv"
    await gcs.upload_bytes(contents, gcs_path)

    return {
        "audit_id": audit_id,
        "fairness_score": fairness_score,
        "audit_results": audit_results,
        "gemini_report": report,
    }


@router.get("/{audit_id}")
async def get_audit(audit_id: str, user=Depends(verify_firebase_token)):
    doc = await firestore.get_audit(audit_id)
    if not doc:
        raise HTTPException(404, "Audit not found")
    if doc["user_id"] != user["uid"]:
        raise HTTPException(403, "Forbidden")
    return doc


@router.get("/list/all")
async def list_audits(user=Depends(verify_firebase_token)):
    return await firestore.list_audits(user["uid"])
```

---

### 3.7 `backend/routers/fix.py`

```python
from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException
import pandas as pd
import io
import json
from services.bias_engine import BiasEngine
from services.fix_service import FixService
from services.gemini_service import GeminiService
from services.firestore_service import FirestoreService
from utils.auth import verify_firebase_token

router = APIRouter()
bias_engine = BiasEngine()
fix_service = FixService()
gemini = GeminiService()
firestore = FirestoreService()


@router.post("/apply")
async def apply_fix(
    file: UploadFile = File(...),
    protected_attribute: str = Form(...),
    label_column: str = Form(...),
    fix_type: str = Form(...),           # 'reweight' | 'resample'
    audit_id: str = Form(...),
    user=Depends(verify_firebase_token),
):
    contents = await file.read()
    df = pd.read_csv(io.BytesIO(contents))

    result = fix_service.apply_fix_and_measure(
        df, protected_attribute, label_column, fix_type, bias_engine
    )

    explanation = gemini.generate_fix_explanation(
        fix_type, result["before"], result["after"]
    )
    result["plain_explanation"] = explanation

    # Update audit doc with fix result
    await firestore.append_fix(audit_id, result)

    return result


@router.get("/recommendations/{audit_id}")
async def get_fix_recommendations(audit_id: str, user=Depends(verify_firebase_token)):
    """Return ranked fix recommendations for an audit."""
    doc = await firestore.get_audit(audit_id)
    if not doc:
        raise HTTPException(404, "Audit not found")

    # Recommendations are embedded in the Gemini report
    return {
        "audit_id": audit_id,
        "recommendations": doc.get("gemini_report", {}).get("recommended_fixes", []),
    }
```

---

### 3.8 `backend/utils/auth.py`

```python
import firebase_admin
from firebase_admin import credentials, auth
from fastapi import Header, HTTPException
import os

# Initialize Firebase Admin only once
if not firebase_admin._apps:
    cred = credentials.Certificate(os.getenv("GOOGLE_APPLICATION_CREDENTIALS"))
    firebase_admin.initialize_app(cred)


async def verify_firebase_token(authorization: str = Header(...)):
    if not authorization.startswith("Bearer "):
        raise HTTPException(401, "Missing Bearer token")
    token = authorization.split(" ")[1]
    try:
        decoded = auth.verify_id_token(token)
        return decoded
    except Exception as e:
        raise HTTPException(401, f"Invalid token: {e}")
```

---

### 3.9 `backend/utils/pdf_gen.py` — Compliance Certificate

```python
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib.units import inch
from io import BytesIO
from datetime import datetime


def generate_compliance_certificate(audit_doc: dict) -> bytes:
    """Generate a PDF compliance certificate for a passed audit."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, topMargin=0.75*inch, bottomMargin=0.75*inch)
    styles = getSampleStyleSheet()
    elements = []

    # Header
    elements.append(Paragraph("FairLens AI Bias Audit Certificate", styles["Title"]))
    elements.append(Spacer(1, 0.2*inch))
    elements.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor("#4F46E5")))
    elements.append(Spacer(1, 0.3*inch))

    # Organization + score
    elements.append(Paragraph(f"Organization: {audit_doc['organization']}", styles["Heading2"]))
    elements.append(Paragraph(f"Use Case: {audit_doc['use_case'].title()}", styles["Normal"]))
    elements.append(Paragraph(f"Audit Date: {audit_doc['created_at'][:10]}", styles["Normal"]))
    elements.append(Paragraph(f"Audit ID: {audit_doc['id']}", styles["Normal"]))
    elements.append(Spacer(1, 0.3*inch))

    score = audit_doc["fairness_score"]
    score_color = "#16A34A" if score >= 80 else "#D97706" if score >= 60 else "#DC2626"
    elements.append(Paragraph(
        f'<font color="{score_color}" size="28"><b>Fairness Score: {score}/100</b></font>',
        styles["Normal"]
    ))
    elements.append(Spacer(1, 0.3*inch))

    # Findings table
    findings = audit_doc.get("gemini_report", {}).get("findings", [])
    if findings:
        elements.append(Paragraph("Key Findings", styles["Heading2"]))
        table_data = [["Attribute", "Severity", "Summary"]]
        for f in findings:
            table_data.append([
                f.get("attribute", ""),
                f.get("severity", "").upper(),
                f.get("plain_explanation", "")[:80] + "...",
            ])
        t = Table(table_data, colWidths=[1.2*inch, 1*inch, 4.8*inch])
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#4F46E5")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F5F3FF")]),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E5E7EB")),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ]))
        elements.append(t)
        elements.append(Spacer(1, 0.3*inch))

    # Next steps
    next_steps = audit_doc.get("gemini_report", {}).get("next_steps", "")
    if next_steps:
        elements.append(Paragraph("Recommended Next Steps", styles["Heading2"]))
        elements.append(Paragraph(next_steps, styles["Normal"]))

    elements.append(Spacer(1, 0.5*inch))
    elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#E5E7EB")))
    elements.append(Paragraph(
        f"Generated by FairLens on {datetime.now().strftime('%Y-%m-%d')}. "
        "This certificate is automatically generated and does not constitute legal advice.",
        ParagraphStyle("footer", parent=styles["Normal"], fontSize=8, textColor=colors.grey)
    ))

    doc.build(elements)
    return buffer.getvalue()
```

---

### 3.10 `backend/Dockerfile`

```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8080

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8080"]
```

---

## 4. Frontend — Complete Implementation

### 4.1 `frontend/package.json`

```json
{
  "name": "fairlens-frontend",
  "version": "1.0.0",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.23.1",
    "axios": "^1.7.2",
    "firebase": "^10.12.2",
    "recharts": "^2.12.7",
    "lucide-react": "^0.383.0",
    "@radix-ui/react-dialog": "^1.1.1",
    "@radix-ui/react-select": "^2.1.1",
    "@radix-ui/react-tabs": "^1.1.0",
    "@radix-ui/react-tooltip": "^1.1.2",
    "clsx": "^2.1.1",
    "tailwind-merge": "^2.3.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.1",
    "autoprefixer": "^10.4.19",
    "postcss": "^8.4.38",
    "tailwindcss": "^3.4.4",
    "vite": "^5.3.1"
  }
}
```

---

### 4.2 `frontend/src/services/api.js`

```javascript
import axios from "axios";
import { getAuth } from "firebase/auth";

const BASE_URL = import.meta.env.VITE_API_URL;

const api = axios.create({ baseURL: BASE_URL });

// Attach Firebase token to every request
api.interceptors.request.use(async (config) => {
  const user = getAuth().currentUser;
  if (user) {
    const token = await user.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});


// ─── AUDIT ───────────────────────────────────────────────────────────────────

export async function startAudit({ file, protectedAttributes, labelColumn, favorableLabel, useCase, organizationName }) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("protected_attributes", JSON.stringify(protectedAttributes));
  formData.append("label_column", labelColumn);
  formData.append("favorable_label", String(favorableLabel));
  formData.append("use_case", useCase);
  formData.append("organization_name", organizationName);
  const { data } = await api.post("/audit/start", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function getAudit(auditId) {
  const { data } = await api.get(`/audit/${auditId}`);
  return data;
}

export async function listAudits() {
  const { data } = await api.get("/audit/list/all");
  return data;
}


// ─── FIX ─────────────────────────────────────────────────────────────────────

export async function applyFix({ file, protectedAttribute, labelColumn, fixType, auditId }) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("protected_attribute", protectedAttribute);
  formData.append("label_column", labelColumn);
  formData.append("fix_type", fixType);
  formData.append("audit_id", auditId);
  const { data } = await api.post("/fix/apply", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function getFixRecommendations(auditId) {
  const { data } = await api.get(`/fix/recommendations/${auditId}`);
  return data;
}


// ─── CERTIFICATE ─────────────────────────────────────────────────────────────

export async function downloadCertificate(auditId) {
  const response = await api.get(`/certificate/${auditId}`, { responseType: "blob" });
  const url = URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `fairlens-certificate-${auditId}.pdf`;
  a.click();
}
```

---

### 4.3 `frontend/src/components/audit/AuditWizard.jsx`

This is the main UI flow. Implement as a 4-step wizard:

**Step 1 — Upload Dataset**
- Drag-and-drop CSV upload zone
- Show column preview table (first 5 rows) after upload
- "Connect to BigQuery" toggle (optional advanced feature)

**Step 2 — Configure Audit**
- Dropdown: select label column (outcome variable)
- Multi-select: protected attributes (checkboxes from column list)
- Radio: use case type (Hiring / Loan / Medical / Other)
- Input: organization name
- Input: favorable label value (default 1)

**Step 3 — Running** (loading state)
- Animated progress bar
- Live status messages: "Analyzing dataset...", "Running fairness metrics...", "Generating AI report..."
- Approximate time: 30–60 seconds

**Step 4 — Results** (shown when complete)
- Overall fairness score (large number with color: green ≥80, amber 60–79, red <60)
- Tab 1: Gemini Report (plain-language findings cards)
- Tab 2: Technical Metrics (bar charts, heatmap)
- Tab 3: Fix Recommendations (cards with apply buttons)
- Download Certificate button

```jsx
// Skeleton — fill in full implementation

import { useState } from "react";
import { startAudit } from "../../services/api";
import MetricsPanel from "./MetricsPanel";
import BiasReport from "./BiasReport";
import FixEngine from "../fix/FixEngine";

const STEPS = ["Upload", "Configure", "Running", "Results"];

export default function AuditWizard() {
  const [step, setStep] = useState(0);
  const [file, setFile] = useState(null);
  const [columns, setColumns] = useState([]);
  const [config, setConfig] = useState({
    labelColumn: "",
    protectedAttributes: [],
    useCase: "other",
    organizationName: "",
    favorableLabel: 1,
  });
  const [auditResult, setAuditResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleFileUpload = (uploadedFile) => {
    setFile(uploadedFile);
    // Parse headers from CSV
    const reader = new FileReader();
    reader.onload = (e) => {
      const firstLine = e.target.result.split("\n")[0];
      setColumns(firstLine.split(",").map(c => c.trim().replace(/"/g, "")));
    };
    reader.readAsText(uploadedFile);
    setStep(1);
  };

  const handleRunAudit = async () => {
    setStep(2);
    setLoading(true);
    setError(null);
    try {
      const result = await startAudit({ file, ...config });
      setAuditResult(result);
      setStep(3);
    } catch (e) {
      setError(e.response?.data?.detail || "Audit failed");
      setStep(1);
    } finally {
      setLoading(false);
    }
  };

  // Render step content based on current step
  // Step 0: drag-drop uploader
  // Step 1: config form
  // Step 2: animated progress
  // Step 3: results tabs
}
```

---

### 4.4 `frontend/src/components/audit/BiasHeatmap.jsx`

Build an intersectional bias heatmap using Recharts. Each cell shows the positive prediction rate for a (attribute_value × attribute_value) intersection. Color: green = high rate, red = low rate. This immediately shows which demographic groups are most disadvantaged.

```jsx
import { useMemo } from "react";

export default function BiasHeatmap({ intersectionalData }) {
  // intersectionalData: object from audit_results.intersectional
  // Each key is "attr1_x_attr2", value has group_metrics
  
  // Build matrix: rows = attr1 values, cols = attr2 values, cell = positive_rate
  // Render as CSS grid with color-coded cells
  // Add tooltip on hover showing exact rates
}
```

---

## 5. Google Cloud Services — Setup Instructions

### 5.1 Enable APIs (run these gcloud commands)

```bash
gcloud services enable \
  aiplatform.googleapis.com \
  bigquery.googleapis.com \
  storage.googleapis.com \
  firestore.googleapis.com \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  firebase.googleapis.com

# Create GCS bucket
gsutil mb -p $PROJECT_ID -l us-central1 gs://fairlens-uploads

# Create Firestore database
gcloud firestore databases create --region=us-central1

# Create BigQuery dataset
bq mk --dataset $PROJECT_ID:fairlens_data
```

### 5.2 Vertex AI Model Monitoring (continuous monitoring)

```python
# backend/services/vertex_service.py

from google.cloud import aiplatform
from google.cloud.aiplatform import ModelMonitoringAlertConfig
import os


class VertexService:
    def __init__(self):
        aiplatform.init(
            project=os.getenv("GOOGLE_CLOUD_PROJECT"),
            location=os.getenv("VERTEX_LOCATION", "us-central1"),
        )

    def create_monitoring_job(
        self,
        endpoint_name: str,
        training_dataset_bq_uri: str,
        protected_attribute: str,
        alert_email: str,
    ):
        """
        Create a Vertex AI Model Monitoring job that watches for
        feature distribution skew — a proxy for fairness drift.

        For full fairness monitoring, pair this with a Cloud Scheduler
        job that calls /monitor/check_fairness on a schedule.
        """
        # Vertex Model Monitoring docs:
        # https://cloud.google.com/vertex-ai/docs/model-monitoring/overview
        
        job = aiplatform.ModelDeploymentMonitoringJob.create(
            display_name=f"fairlens-monitor-{endpoint_name}",
            endpoint=endpoint_name,
            logging_sampling_strategy=aiplatform.gapic.SamplingStrategy(
                random_sample_config=aiplatform.gapic.SamplingStrategy.RandomSampleConfig(
                    sample_rate=0.8
                )
            ),
            model_monitoring_alert_config=aiplatform.gapic.ModelMonitoringAlertConfig(
                email_alert_config=aiplatform.gapic.ModelMonitoringAlertConfig.EmailAlertConfig(
                    user_emails=[alert_email]
                )
            ),
            # Monitor for skew in protected attribute distribution
            model_monitoring_objective_configs=[
                aiplatform.gapic.ModelDeploymentMonitoringObjectiveConfig(
                    deployed_model_id="*",
                    objective_config=aiplatform.gapic.ModelMonitoringObjectiveConfig(
                        training_dataset=aiplatform.gapic.ModelMonitoringObjectiveConfig.TrainingDataset(
                            bigquery_source=aiplatform.gapic.BigQuerySource(
                                input_uri=training_dataset_bq_uri
                            ),
                            target_field=protected_attribute,
                        ),
                        training_prediction_skew_detection_config=aiplatform.gapic.ModelMonitoringObjectiveConfig.TrainingPredictionSkewDetectionConfig(
                            skew_thresholds={protected_attribute: aiplatform.gapic.ThresholdConfig(value=0.2)}
                        ),
                    ),
                )
            ],
            monitor_interval=aiplatform.gapic.Duration(seconds=3600),  # Check hourly
        )
        return job.resource_name
```

### 5.3 BigQuery — Audit Results Schema

Create this table to store all audit results for org-wide analytics:

```sql
-- Run in BigQuery console or via bq CLI
CREATE TABLE fairlens_data.audit_results (
  audit_id STRING NOT NULL,
  user_id STRING NOT NULL,
  organization STRING,
  use_case STRING,
  created_at TIMESTAMP,
  fairness_score FLOAT64,
  protected_attributes ARRAY<STRING>,
  dataset_rows INT64,
  disparate_impact_gender FLOAT64,
  disparate_impact_race FLOAT64,
  disparate_impact_age FLOAT64,
  eeoc_flag_gender BOOL,
  eeoc_flag_race BOOL,
  eeoc_flag_age BOOL,
  fix_applied STRING,
  score_after_fix FLOAT64
)
PARTITION BY DATE(created_at)
CLUSTER BY organization, use_case;
```

### 5.4 Firebase Configuration

In Firebase Console:
1. Enable Authentication → Google + Email/Password providers
2. Create Firestore database in Native mode
3. Set Firestore rules:

```javascript
// firestore.rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /audits/{auditId} {
      allow read, write: if request.auth != null 
                          && request.auth.uid == resource.data.user_id;
      allow create: if request.auth != null;
    }
  }
}
```

---

## 6. Deployment

### 6.1 `infra/cloudbuild.yaml`

```yaml
steps:
  # Build and push backend image
  - name: 'gcr.io/cloud-builders/docker'
    args: ['build', '-t', 'gcr.io/$PROJECT_ID/fairlens-backend', './backend']
  - name: 'gcr.io/cloud-builders/docker'
    args: ['push', 'gcr.io/$PROJECT_ID/fairlens-backend']
  
  # Deploy backend to Cloud Run
  - name: 'gcr.io/google.com/cloudsdktool/cloud-sdk'
    entrypoint: gcloud
    args:
      - run
      - deploy
      - fairlens-backend
      - '--image=gcr.io/$PROJECT_ID/fairlens-backend'
      - '--platform=managed'
      - '--region=us-central1'
      - '--allow-unauthenticated'
      - '--memory=2Gi'
      - '--cpu=2'
      - '--timeout=300'
      - '--set-env-vars=GOOGLE_CLOUD_PROJECT=$PROJECT_ID'
  
  # Build and deploy frontend to Firebase Hosting
  - name: 'node:20'
    dir: frontend
    entrypoint: npm
    args: ['ci']
  - name: 'node:20'
    dir: frontend
    entrypoint: npm
    args: ['run', 'build']
  - name: 'gcr.io/google.com/cloudsdktool/cloud-sdk'
    entrypoint: bash
    args: ['-c', 'npm install -g firebase-tools && firebase deploy --only hosting']
```

---

## 7. Demo Data — Preloaded Scenarios

Create these three CSV files for the hackathon demo. Each deliberately contains bias.

### `demo/hiring_dataset.csv`
Columns: `age, gender, years_experience, education_level, zip_code, hired`
- 1000 rows
- Women hired at 45% rate vs men at 72% (EEOC violation)
- zip_code correlates strongly with race (proxy)
- age column disadvantages 40+ applicants

### `demo/loan_dataset.csv`
Columns: `income, credit_score, employment_type, neighborhood, race, loan_approved`
- 1000 rows
- `neighborhood` is a proxy for race (high correlation)
- Approval rate: White 78%, Black 51%, Hispanic 58%

### `demo/medical_dataset.csv`
Columns: `age, gender, insurance_type, symptom_severity, referred_to_specialist`
- 800 rows
- Women referred at lower rate (62% vs 78% for men) with identical symptom severity
- Medicaid patients referred at 48% vs private insurance at 81%

---

## 8. Running Locally

```bash
# 1. Clone the repo and set up environment

# Backend
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Fill in all env vars in .env
uvicorn main:app --reload --port 8000

# Frontend (separate terminal)
cd frontend
npm install
cp .env.example .env
# Fill in Firebase config
npm run dev

# The app runs at http://localhost:5173
# API docs at http://localhost:8000/docs
```

---

## 9. Key Implementation Notes for Agent

1. **Gemini response parsing:** Always strip ```json fences before JSON.parse(). Wrap in try/catch and retry once if parsing fails.

2. **Large CSVs:** For files >50MB, stream to GCS first and read from there using BigQuery. The `/dataset/upload-large` endpoint should handle this flow.

3. **AIF360 install:** AIF360 has complex dependencies. If install fails on Cloud Run, fall back to pure Fairlearn — all core metrics are available there. AIF360 is only needed for its pre-processing algorithms.

4. **Firebase token expiry:** Tokens expire after 1 hour. The axios interceptor calls `getIdToken()` which auto-refreshes if expired. Do not cache tokens.

5. **CORS on Cloud Run:** The FRONTEND_URL env var must be set to your Firebase Hosting URL in production. Do not use wildcard `*` in production.

6. **Gemini rate limits:** The free tier allows 60 requests/minute. For the demo, add a 1-second delay between Gemini calls if running batch audits.

7. **Fairness score formula:** Weighted average of all disparate impact ratios. Clip to [0, 100]. Never show scores above 100 or below 0 in the UI.

8. **Proxy detection threshold:** Set to 0.5 Pearson correlation by default. Expose as a configurable parameter in the audit config form.

9. **Heatmap colors:** Use a diverging color scale — green (#16A34A) for rates above the overall average, red (#DC2626) for below. The overall average rate is the neutral midpoint.

10. **Certificate download:** Stream the PDF as a blob response, do not save to GCS unless the user requests a shareable link.
