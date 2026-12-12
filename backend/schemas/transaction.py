
from pydantic import BaseModel, Field, field_validator
from datetime import datetime
from typing import Literal, Optional


class TransactionCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=100)
    amount: float = Field(..., gt=0, allow_inf_nan=False)
    type: Literal["income", "expense"]
    category: str = Field(..., min_length=1, max_length=50)
    description: Optional[str] = None

    @field_validator("title", "category")
    @classmethod
    def strip_required_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be blank")
        return value

    @field_validator("description")
    @classmethod
    def validate_description(cls, value: Optional[str]) -> Optional[str]:
        if value is not None and len(value) > 255:
            raise ValueError("Description must be at most 255 characters")
        return value.strip() or None if value is not None else None


class TransactionResponse(BaseModel):
    id: int
    title: str
    amount: float
    type: str
    category: str
    date: datetime
    description: Optional[str]

    model_config = {"from_attributes": True}
