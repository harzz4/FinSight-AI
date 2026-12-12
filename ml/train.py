
import pandas as pd

from .data_preprocessing import preprocess_transactions
from .categorization import categorize_transaction
from .expense_prediction import predict_next_month_expenses
from .anomaly_detection import detect_anomalies
from .financial_insights import generate_financial_insights


def run_ml_pipeline(transactions, monthly_budget=25000):
    """
    Run the FinSight AI machine learning pipeline.
    """

    # Step 1: Preprocess transaction data
    processed_data = preprocess_transactions(transactions)

    if processed_data.empty:
        return {
            "message": "No valid transaction data available."
        }

    # Step 2: Generate financial insights
    insights = generate_financial_insights(processed_data, monthly_budget=monthly_budget)

    # Step 3: Predict next month's expenses
    prediction = predict_next_month_expenses(processed_data)

    # Step 4: Detect unusual expenses
    anomalies = detect_anomalies(processed_data)

    return {
        "insights": insights,
        "expense_prediction": prediction,
        "anomalies": anomalies
    }


if __name__ == "__main__":

    # Temporary sample data for testing
    sample_transactions = [
        {
            "id": 1,
            "title": "Monthly Salary",
            "amount": 50000,
            "type": "income",
            "category": "Salary",
            "date": "2026-09-01",
            "description": "September salary"
        },
        {
            "id": 2,
            "title": "Grocery Shopping",
            "amount": 2500,
            "type": "expense",
            "category": "Food & Groceries",
            "date": "2026-09-05",
            "description": "Monthly groceries"
        },
        {
            "id": 3,
            "title": "Netflix",
            "amount": 649,
            "type": "expense",
            "category": "Subscriptions",
            "date": "2026-09-08",
            "description": "Monthly subscription"
        },
        {
            "id": 4,
            "title": "Electricity Bill",
            "amount": 1800,
            "type": "expense",
            "category": "Bills & Utilities",
            "date": "2026-10-05",
            "description": "Electricity payment"
        },
        {
            "id": 5,
            "title": "Shopping",
            "amount": 12000,
            "type": "expense",
            "category": "Shopping",
            "date": "2026-10-10",
            "description": "Clothing purchase"
        }
    ]

    result = run_ml_pipeline(sample_transactions)

    print("\n===== FINSIGHT AI ML RESULTS =====")
    print(result)
