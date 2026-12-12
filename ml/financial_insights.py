
def generate_financial_insights(transactions, monthly_budget=25000):
    """
    Generate financial insights from preprocessed transactions.
    """

    if transactions.empty:
        return {
            "message": "Add transactions to receive financial insights.",
            "total_income": 0,
            "total_expenses": 0,
            "balance": 0,
            "savings_rate": 0,
            "top_spending_category": None,
            "budget_used_percentage": 0,
            "recommendations": []
        }

    # Calculate income and expenses
    total_income = float(transactions["income"].sum())
    total_expenses = float(transactions["expense"].sum())

    balance = total_income - total_expenses

    # Calculate savings rate
    savings_rate = (
        (balance / total_income) * 100
        if total_income > 0 else 0
    )

    # Find highest spending category
    expense_data = transactions[
        transactions["type"] == "expense"
    ]

    category_totals = (
        expense_data.groupby("category")["amount"].sum()
    )

    top_category = (
        category_totals.idxmax()
        if not category_totals.empty else None
    )

    # Calculate budget usage
    budget_used = (
        (total_expenses / monthly_budget) * 100
        if monthly_budget > 0 else 0
    )

    # Generate recommendations
    recommendations = []

    if balance < 0:
        recommendations.append(
            "Your expenses exceed your income. Review your spending."
        )

    if savings_rate < 20 and total_income > 0:
        recommendations.append(
            "Try increasing your savings rate to at least 20%."
        )

    if budget_used > 100:
        recommendations.append(
            "You have exceeded your monthly budget."
        )
    elif budget_used >= 80:
        recommendations.append(
            "You are approaching your monthly budget limit."
        )

    if top_category:
        recommendations.append(
            f"Your highest spending category is {top_category}."
        )

    if not recommendations:
        recommendations.append(
            "Your finances look healthy. Keep tracking your spending!"
        )

    return {
        "message": "Financial insights generated successfully.",
        "total_income": round(total_income, 2),
        "total_expenses": round(total_expenses, 2),
        "balance": round(balance, 2),
        "savings_rate": round(savings_rate, 2),
        "top_spending_category": top_category,
        "budget_used_percentage": round(budget_used, 2),
        "recommendations": recommendations
    }
