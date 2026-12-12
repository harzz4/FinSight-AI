
import sys
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

# Add the project root so Python can find the ml package
PROJECT_ROOT = Path(__file__).resolve().parents[2]

if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from database.database import get_db
from models.transaction import Transaction
from schemas.analytics import CategorySuggestionRequest
from ml.categorization import categorize_transaction
from ml.train import run_ml_pipeline

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.post("/suggest-category")
def suggest_category(request: CategorySuggestionRequest):
    title = request.title.strip()
    if not title:
        raise HTTPException(status_code=422, detail="Transaction title cannot be blank")

    category = categorize_transaction(
        title,
        request.description,
        request.type,
    )
    return {"category": category}


@router.get("/ml-insights")
def get_ml_insights(
    monthly_budget: float = Query(default=25000, gt=0),
    db: Session = Depends(get_db),
):

    # Fetch actual transactions from the configured database.
    transactions = db.query(Transaction).all()

    # Convert database records into dictionaries
    transaction_data = [
        {
            "id": item.id,
            "title": item.title,
            "amount": item.amount,
            "type": item.type,
            "category": item.category,
            "date": item.date,
            "description": item.description
        }
        for item in transactions
    ]

    # Run the ML pipeline
    results = run_ml_pipeline(transaction_data, monthly_budget=monthly_budget)

    return results
