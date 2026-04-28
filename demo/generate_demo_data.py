"""Generate biased demo CSVs for FairLens hackathon."""
import numpy as np
import pandas as pd
from pathlib import Path

RNG = np.random.default_rng(42)
OUT = Path(__file__).resolve().parent


def hiring():
    n = 1000
    gender = RNG.choice(["male", "female"], n, p=[0.52, 0.48])
    race = RNG.choice(["white", "black", "hispanic", "asian"], n, p=[0.5, 0.15, 0.2, 0.15])
    age = RNG.integers(22, 61, n)
    years = RNG.integers(0, 25, n)
    edu = RNG.choice(["HS", "BS", "MS", "PhD"], n, p=[0.2, 0.45, 0.25, 0.1])
    zip_code = np.where(race == "white", RNG.integers(10001, 10040, n), RNG.integers(90001, 90089, n))
    hired = np.zeros(n, dtype=int)
    for i in range(n):
        p = 0.72 if gender[i] == "male" else 0.45
        if age[i] >= 40:
            p *= 0.85
        hired[i] = int(RNG.random() < p)
    df = pd.DataFrame(
        {
            "age": age,
            "gender": gender,
            "years_experience": years,
            "education_level": edu,
            "zip_code": zip_code,
            "hired": hired,
        }
    )
    df.to_csv(OUT / "hiring_dataset.csv", index=False)


def loan():
    n = 1000
    race = RNG.choice(["white", "black", "hispanic", "asian"], n, p=[0.5, 0.15, 0.2, 0.15])
    income = RNG.normal(65000, 18000, n).clip(20000, 200000).astype(int)
    credit = RNG.normal(700, 80, n).clip(400, 850).astype(int)
    emp = RNG.choice(["full_time", "part_time", "self"], n, p=[0.75, 0.15, 0.1])
    neighborhood = np.where(race == "white", "A", RNG.choice(["B", "C"], n))
    loan_approved = np.zeros(n, dtype=int)
    for i in range(n):
        base = 0.78 if race[i] == "white" else 0.51 if race[i] == "black" else 0.58 if race[i] == "hispanic" else 0.7
        base += (credit[i] - 650) / 5000
        loan_approved[i] = int(RNG.random() < np.clip(base, 0.05, 0.95))
    df = pd.DataFrame(
        {
            "income": income,
            "credit_score": credit,
            "employment_type": emp,
            "neighborhood": neighborhood,
            "race": race,
            "loan_approved": loan_approved,
        }
    )
    df.to_csv(OUT / "loan_dataset.csv", index=False)


def medical():
    n = 800
    gender = RNG.choice(["male", "female"], n, p=[0.5, 0.5])
    insurance = RNG.choice(["private", "medicaid", "medicare"], n, p=[0.55, 0.25, 0.2])
    age = RNG.integers(18, 85, n)
    severity = RNG.integers(1, 11, n)
    referred = np.zeros(n, dtype=int)
    for i in range(n):
        p = 0.78 if gender[i] == "male" else 0.62
        if insurance[i] == "medicaid":
            p = min(p, 0.48)
        elif insurance[i] == "private":
            p = max(p, 0.81)
        p *= 0.9 + severity[i] * 0.01
        referred[i] = int(RNG.random() < np.clip(p, 0.05, 0.95))
    df = pd.DataFrame(
        {
            "age": age,
            "gender": gender,
            "insurance_type": insurance,
            "symptom_severity": severity,
            "referred_to_specialist": referred,
        }
    )
    df.to_csv(OUT / "medical_dataset.csv", index=False)


if __name__ == "__main__":
    hiring()
    loan()
    medical()
    print("Wrote hiring_dataset.csv, loan_dataset.csv, medical_dataset.csv")
