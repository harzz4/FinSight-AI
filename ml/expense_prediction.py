
import pandas as pd
from sklearn.linear_model import LinearRegression


def predict_next_month_expenses(transactions):
    """
    Predict next month's expenses using Linear Regression.

    transactions: Preprocessed transaction DataFrame.
    """

    if transactions.empty:
        return {
            "predicted_expenses": 0,
            "message": "No transaction data available."
        }

    expenses = transactions[
        transactions["type"] == "expense"
    ].copy()

    if expenses.empty:
        return {
            "predicted_expenses": 0,
            "message": "No expense records available."
        }

    # Group expenses by month
    expenses["month_period"] = (
        expenses["date"].dt.to_period("M")
    )

    monthly_expenses = (
        expenses.groupby("month_period")["amount"]
        .sum()
        .reset_index()
    )

    if len(monthly_expenses) < 2:
        average = monthly_expenses["amount"].mean()

        return {
            "predicted_expenses": round(float(average), 2),
            "message": "Not enough history. Using average expenses."
        }

    # Create sequential month numbers
    monthly_expenses["month_number"] = range(
        len(monthly_expenses)
    )

    X = monthly_expenses[["month_number"]]
    y = monthly_expenses["amount"]

    # Train prediction model
    model = LinearRegression()
    model.fit(X, y)

    next_month = [[len(monthly_expenses)]]

    prediction = model.predict(next_month)[0]

    # Expenses cannot be negative
    prediction = max(0, prediction)

    return {
        "predicted_expenses": round(float(prediction), 2),
        "message": "Next month's expense prediction generated successfully."
    }
