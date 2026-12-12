
import pandas as pd


def preprocess_transactions(transactions):
    """
    Clean and prepare transaction data for ML analysis.
    Accepts a list of transaction dictionaries.
    """

    if not transactions:
        return pd.DataFrame()

    df = pd.DataFrame(transactions)

    # Ensure required columns exist
    required_columns = [
        "id", "title", "amount", "type",
        "category", "date", "description"
    ]

    for column in required_columns:
        if column not in df.columns:
            df[column] = None

    # Convert data types
    df["amount"] = pd.to_numeric(
        df["amount"], errors="coerce"
    )

    df["date"] = pd.to_datetime(
        df["date"], errors="coerce"
    )

    # Remove invalid transactions
    df = df.dropna(subset=["amount", "date", "type"])

    # Keep only valid transaction types
    df = df[df["type"].isin(["income", "expense"])]

    # Fill missing text values
    df["category"] = df["category"].fillna("Other")
    df["description"] = df["description"].fillna("")
    df["title"] = df["title"].fillna("Untitled")

    # Add useful date features
    df["month"] = df["date"].dt.month
    df["year"] = df["date"].dt.year
    df["day"] = df["date"].dt.day
    df["day_of_week"] = df["date"].dt.day_of_week

    # Separate income and expenses
    df["income"] = df.apply(
        lambda row: row["amount"]
        if row["type"] == "income" else 0,
        axis=1
    )

    df["expense"] = df.apply(
        lambda row: row["amount"]
        if row["type"] == "expense" else 0,
        axis=1
    )

    return df.reset_index(drop=True)
