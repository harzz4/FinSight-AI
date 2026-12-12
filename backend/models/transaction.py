
from sqlalchemy import Column, Integer, String, Float, DateTime
from sqlalchemy.sql import func
from database.database import Base


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(100), nullable=False)
    amount = Column(Float, nullable=False)
    type = Column(String(20), nullable=False)
    category = Column(String(50), nullable=False)
    date = Column(DateTime, server_default=func.now())
    description = Column(String(255), nullable=True)
