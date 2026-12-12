
import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

load_dotenv()

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DATA_DIR = Path(__file__).resolve().parents[1]
configured_data_dir = os.getenv("DATA_DIR")
if configured_data_dir:
    DATA_DIR = Path(configured_data_dir).expanduser()
    if not DATA_DIR.is_absolute():
        DATA_DIR = PROJECT_ROOT / DATA_DIR
else:
    # Keep the existing local database location when no cloud data directory is set.
    DATA_DIR = DEFAULT_DATA_DIR
DATA_DIR.mkdir(parents=True, exist_ok=True)

DEFAULT_DATABASE_PATH = DATA_DIR / "finsight.db"
DATABASE_URL = os.getenv("DATABASE_URL") or f"sqlite:///{DEFAULT_DATABASE_PATH.as_posix()}"
if DATABASE_URL.startswith("postgres://"):
    # Normalize the legacy scheme returned by some hosted PostgreSQL dashboards.
    DATABASE_URL = "postgresql://" + DATABASE_URL.removeprefix("postgres://")

engine_options = {"pool_pre_ping": True}
if DATABASE_URL.startswith("sqlite"):
    engine_options["connect_args"] = {"check_same_thread": False}
    from sqlalchemy.engine import make_url

    sqlite_database = make_url(DATABASE_URL).database
    if sqlite_database and sqlite_database != ":memory:":
        sqlite_path = Path(sqlite_database).expanduser()
        if not sqlite_path.is_absolute():
            sqlite_path = Path.cwd() / sqlite_path
        sqlite_path.parent.mkdir(parents=True, exist_ok=True)

engine = create_engine(DATABASE_URL, **engine_options)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
