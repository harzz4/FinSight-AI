
from sqlalchemy import text
from database.database import engine

def check_database_connection():
    with engine.connect() as connection:
        return connection.execute(text("SELECT 1")).scalar_one()


if __name__ == "__main__":
    try:
        check_database_connection()
        print("Database connected successfully!")
    except Exception as error:
        print("Database connection failed:", error)
