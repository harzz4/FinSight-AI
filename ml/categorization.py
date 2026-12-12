
def categorize_transaction(title, description="", transaction_type="expense"):
    """
    Suggest a category based on transaction title and description.
    """

    text = f"{title} {description}".lower()

    # Income categories
    if transaction_type == "income":
        income_categories = {
            "Salary": ["salary", "payroll", "monthly pay"],
            "Freelance": ["freelance", "client payment", "project payment"],
            "Business": ["business income", "sales revenue"],
            "Investment": ["dividend", "interest", "mutual fund"]
        }

        for category, keywords in income_categories.items():
            if any(word in text for word in keywords):
                return category

        return "Other"

    # Expense categories
    expense_categories = {
        "Food & Groceries": [
            "grocery", "groceries", "vegetables", "supermarket"
        ],
        "Dining & Takeaway": [
            "swiggy", "zomato", "restaurant", "food order", "cafe"
        ],
        "Bills & Utilities": [
            "electricity", "water bill", "internet bill", "mobile recharge"
        ],
        "Shopping": [
            "amazon", "flipkart", "clothes", "shopping"
        ],
        "Transport": [
            "bus", "train", "metro", "uber", "ola", "cab"
        ],
        "Fuel": [
            "petrol", "diesel", "fuel"
        ],
        "Healthcare": [
            "hospital", "doctor", "medicine", "pharmacy"
        ],
        "Personal Care": [
            "salon", "skincare", "cosmetics"
        ],
        "Subscriptions": [
            "netflix", "spotify", "prime", "subscription"
        ],
        "Rent": [
            "rent", "house rent"
        ],
        "Entertainment": [
            "movie", "cinema", "concert", "gaming"
        ],
        "Travel": [
            "hotel", "flight", "booking", "vacation"
        ]
    }

    for category, keywords in expense_categories.items():
        if any(word in text for word in keywords):
            return category

    return "Other"
