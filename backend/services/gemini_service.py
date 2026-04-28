import json
import os

import google.generativeai as genai


class GeminiService:
    """Generates plain-language bias explanations using Gemini 1.5 Pro."""

    def __init__(self):
        api_key = os.getenv("GEMINI_API_KEY")
        self._configured = bool(api_key)
        if api_key:
            genai.configure(api_key=api_key)
        self.model = genai.GenerativeModel(
            model_name=os.getenv("GEMINI_MODEL", "gemini-1.5-pro"),
            generation_config=genai.types.GenerationConfig(
                temperature=0.3,
                max_output_tokens=2048,
            ),
        )

    def _parse_json_response(self, text: str) -> dict:
        t = text.strip()
        if t.startswith("```"):
            parts = t.split("```")
            if len(parts) >= 2:
                t = parts[1]
                if t.startswith("json"):
                    t = t[4:].lstrip()
        return json.loads(t)

    def generate_bias_report(
        self,
        audit_results: dict,
        use_case: str,
        organization_name: str,
        fairness_score: float,
    ) -> dict:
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

        if not self._configured:
            return self._fallback_report(audit_results, fairness_score, "GEMINI_API_KEY not set")

        last_err = None
        for attempt in range(2):
            try:
                response = self.model.generate_content(prompt)
                text = response.text.strip()
                return self._parse_json_response(text)
            except json.JSONDecodeError as e:
                last_err = e
                prompt = (
                    prompt
                    + "\n\nIMPORTANT: Your previous reply was not valid JSON. Reply with ONLY a single valid JSON object, no markdown."
                )
            except Exception as e:
                last_err = e
                break
        return self._fallback_report(audit_results, fairness_score, str(last_err))

    def _fallback_report(self, audit_results: dict, fairness_score: float, err: str) -> dict:
        findings = []
        for attr, data in audit_results.get("per_attribute", {}).items():
            di = data.get("disparate_impact_ratio") or data.get("demographic_parity_ratio")
            sev = data.get("severity", "medium")
            findings.append(
                {
                    "attribute": attr,
                    "severity": sev,
                    "plain_explanation": f"Group outcomes differ; balance indicator is about {di}.",
                    "real_world_impact": "Some groups may receive systematically different outcomes.",
                    "legal_risk": "Review under applicable fairness and non-discrimination rules.",
                }
            )
        return {
            "executive_summary": f"Fairness score is {fairness_score}/100. Automated narrative unavailable ({err[:120]}).",
            "findings": findings or [{"attribute": "overall", "severity": "medium", "plain_explanation": "See technical metrics.", "real_world_impact": "N/A", "legal_risk": "Consult counsel."}],
            "proxy_warnings": [
                {"column": p["column"], "plain_explanation": f"Correlates with {p['correlated_with']}."}
                for p in audit_results.get("proxy_attributes", [])[:5]
            ],
            "recommended_fixes": [
                {
                    "fix_name": "Reweighting",
                    "what_it_does": "Balance training samples across groups and labels.",
                    "difficulty": "easy",
                    "expected_improvement": "May improve group balance metrics.",
                }
            ],
            "positive_observations": "Review detailed metrics in the dashboard.",
            "next_steps": "Validate data quality; document decisions; consider remediation.",
        }

    def generate_fix_explanation(self, fix_type: str, before_metrics: dict, after_metrics: dict) -> str:
        prompt = f"""
A {fix_type} fix was applied to reduce bias in an AI system.

BEFORE: {json.dumps(before_metrics)}
AFTER: {json.dumps(after_metrics)}

Write 2 sentences explaining what improved, using percentages. Write for a non-technical manager.
"""
        try:
            return self.model.generate_content(prompt).text.strip()
        except Exception:
            return (
                f"The {fix_type} change adjusted the dataset; compare before and after scores in the dashboard."
            )

    def generate_monitoring_alert(
        self, metric_name: str, threshold: float, current_value: float, use_case: str
    ) -> str:
        prompt = f"""
A fairness monitoring alert was triggered for a {use_case} AI system.
Metric: {metric_name}
Threshold: {threshold}
Current value: {current_value}

Write 2 sentences explaining this alert for a compliance officer. Be direct.
"""
        try:
            return self.model.generate_content(prompt).text.strip()
        except Exception:
            return (
                f"{metric_name} is {current_value}, above the threshold {threshold} for {use_case}. Investigate drift."
            )
