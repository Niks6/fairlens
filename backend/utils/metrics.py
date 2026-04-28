"""Shared fairness metric helpers (thin layer over BiasEngine where needed)."""


def clip_fairness_score(score: float) -> float:
    return max(0.0, min(100.0, float(score)))
