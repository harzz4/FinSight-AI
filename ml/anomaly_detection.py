
import pandas as pd
from sklearn.ensemble import IsolationForest


def detect_anomalies(transactions):
    """
    Detect unusually high expenses using Isolation Forest.
    Returns transactions flagged for review.
    """

    if transactions.empty:
        return []

    expenses = transactions[
        transactions["type"] == "expense"
    ].copy()

    if len(expenses) < 5:
        return []

    # Train anomaly detection model
    model = IsolationForest(
        contamination=0.1,
        random_state=42
    )

    expenses["anomaly"] = model.fit_predict(
        expenses[["amount"]]
    )

    # -1 indicates an unusual transaction
    unusual_expenses = expenses[
        expenses["anomaly"] == -1
    ]

    results = []

    for _, row in unusual_expenses.iterrows():
        results.append({
            "id": int(row["id"]),
            "title": row["title"],
            "amount": float(row["amount"]),
            "category": row["category"],
            "date": str(row["date"]),
            "message": "This expense is unusually high compared with other recorded expenses."
        })

    return results
