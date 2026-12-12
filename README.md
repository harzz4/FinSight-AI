# FinSight AI

<p align="center">
  <strong>Smarter finances. Clearer decisions.</strong><br/>
  A personal finance dashboard for tracking transactions, managing monthly budgets, and turning financial activity into useful insights.
</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" />
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI- Python-009688?logo=fastapi&logoColor=white" />
  <img alt="Python" src="https://img.shields.io/badge/Python-3.12%2B-3776AB?logo=python&logoColor=white" />
  <img alt="Database" src="https://img.shields.io/badge/Database-PostgreSQL%20%7C%20SQLite-4169E1?logo=postgresql&logoColor=white" />
</p>

FinSight AI is a full-stack personal finance management application built with **React, FastAPI, and SQLAlchemy**. It helps users record income and expenses, monitor their monthly budget, explore spending patterns, and view machine-learning-generated financial insights.

---

## Table of contents

- [Features](#features)
- [How the insights work](#how-the-insights-work)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Environment configuration](#environment-configuration)
- [API overview](#api-overview)
- [Build and test](#build-and-test)
- [Docker deployment](#docker-deployment)
- [Deployment notes](#deployment-notes)
- [Important limitations](#important-limitations)
- [Future improvements](#future-improvements)

## Features

### Personal finance dashboard
- View recorded income, expenses, and calculated balance.
- Review current-month income and spending.
- Track budget usage and remaining monthly budget.

### Transaction management
- Add income and expense transactions.
- Assign transactions to categories and add descriptions.
- Browse, search, and filter recorded transactions.
- Delete transactions when needed.
- Request an automatic category suggestion from a transaction title and description.

### Budget tracking
- Set and update a monthly spending budget.
- See how much of the budget has been used.
- Monitor the remaining budget based on current-month expenses.

### Analytics and machine-learning insights
- Generate financial summaries from transaction history.
- Estimate next month's expenses.
- Identify unusual spending patterns.
- View insights using the configured monthly budget.

### Finance assistant
- Ask questions about recorded spending, income, balance, budget, and savings.
- Receive responses based on the financial information available in the application.

## How the insights work

The backend analytics endpoint runs a processing pipeline over the transactions stored in the database:

1. **Preprocessing** – prepares transaction records for analysis.
2. **Financial insights** – derives summaries using the transaction data and monthly budget.
3. **Expense prediction** – estimates expenses for the next month.
4. **Anomaly detection** – identifies potentially unusual expenses.

Category suggestions are currently produced by a keyword-based categorization module. The in-app finance assistant currently uses rule-based responses based on recorded financial data; it is not a live LLM-powered chatbot.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript, Axios |
| Backend | Python, FastAPI, Uvicorn |
| Data access | SQLAlchemy, Pydantic |
| Database | PostgreSQL or SQLite |
| Data and ML | Pandas, NumPy, SciPy, scikit-learn |
| Deployment | Docker |

## Architecture

The application is organized into three main parts:

- **Frontend** – React interface for the dashboard, transactions, budget, analytics, and assistant views.
- **Backend** – FastAPI application exposing transaction and analytics endpoints.
- **ML modules** – preprocessing, category suggestions, expense prediction, anomaly detection, and financial insight generation.

In production, the FastAPI service can serve the built React application and API from the same origin. The backend uses PostgreSQL when `DATABASE_URL` is configured; otherwise, it falls back to SQLite.

## Getting started

### Prerequisites

Install the following:

- Python 3.12 or later
- Node.js 20.19+ or 22.12+
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/harzz4/FinSight-AI.git
cd FinSight-AI
```

### 2. Create and activate a Python virtual environment

**Windows PowerShell:**

```powershell
py -3.12 -m venv backend\venv
.\backend\venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

**macOS / Linux:**

```bash
python3.12 -m venv backend/venv
source backend/venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### 3. Install frontend dependencies

```bash
cd frontend
npm ci
cd ..
```

### 4. Configure the backend (optional)

Copy the example environment file:

**Windows PowerShell:**

```powershell
Copy-Item backend/.env.example backend/.env
```

**macOS / Linux:**

```bash
cp backend/.env.example backend/.env
```

You can leave the values blank to use the default local SQLite database. To use PostgreSQL, set `DATABASE_URL` to your SQLAlchemy database connection URL.

### 5. Start the backend

Open a terminal at the project root.

**Windows PowerShell:**

```powershell
cd backend
$env:PORT = "8000"
.\venv\Scripts\python.exe -m uvicorn main:app --reload --host 127.0.0.1 --port $env:PORT
```

**macOS / Linux:**

```bash
cd backend
PORT=8000 ../backend/venv/bin/python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

### 6. Start the frontend

Open a second terminal at the project root:

```bash
cd frontend
npm run dev
```

For local development, configure the Vite proxy target if your setup requires it:

**Windows PowerShell:**

```powershell
$env:VITE_API_PROXY_TARGET = "http://127.0.0.1:8000"
npm run dev -- --host 127.0.0.1
```

Open the local URL printed by Vite in your terminal.

## Environment configuration

The optional `backend/.env` file supports the following settings:

| Variable | Description |
|---|---|
| `DATABASE_URL` | SQLAlchemy database URL. Leave blank to use SQLite. |
| `DATA_DIR` | Directory used for the default SQLite database file. |
| `CORS_ORIGINS` | Comma-separated frontend origins when frontend and backend are hosted separately. |
| `PORT` | Port used by the backend. Hosting platforms may provide this automatically. |
| `VITE_API_URL` | Frontend API base URL; defaults to the relative `/api` path. |
| `VITE_API_PROXY_TARGET` | Optional backend origin used by the Vite development proxy. |

Do not commit real credentials, database URLs, or other secrets. The repository's `backend/.env.example` is intended as a safe configuration template.

## API overview

The API is served under the `/api` prefix.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/transactions/` | List transactions |
| `POST` | `/api/transactions/` | Create a transaction |
| `GET` | `/api/transactions/summary` | Get income, expenses, and balance |
| `DELETE` | `/api/transactions/{transaction_id}` | Delete a transaction |
| `POST` | `/api/analytics/suggest-category` | Suggest a transaction category |
| `GET` | `/api/analytics/ml-insights` | Generate financial and ML insights |

Useful service endpoints:

- Interactive API documentation: `/docs`
- Health check: `/health`

## Build and test

Run the frontend checks:

```bash
cd frontend
npm ci
npm run lint
npm run build
cd ..
```

Run the backend unit tests from the project root:

**Windows PowerShell:**

```powershell
.\backend\venv\Scripts\python.exe -m unittest discover -s backend -p "test_*.py" -v
```

The frontend production build is generated in `frontend/dist/`.

## Docker deployment

Build the application image from the repository root:

```bash
docker build -t finsight-ai .
```

Create a persistent volume and run the container:

```bash
docker volume create finsight-data
docker run --rm -p 8000:8000 -e PORT=8000 -v finsight-data:/data finsight-ai
```

The container uses `/data` for its default SQLite database. A named volume keeps the database file across container restarts. For a hosted deployment, PostgreSQL or a persistent disk is recommended.

## Deployment notes

The repository includes a root Dockerfile suitable for deployment platforms that support Docker-based services.

For a production deployment:

1. Connect the GitHub repository to your hosting provider.
2. Select the Docker runtime and use the repository root as the build context.
3. Configure a PostgreSQL database and set `DATABASE_URL`, or attach persistent storage if using SQLite.
4. Configure the service to use the platform-provided `PORT`.
5. Set the health-check path to `/health`.
6. After deployment, verify the dashboard, `/docs`, and `/health` endpoints.

For a unified frontend/backend deployment, the frontend and API share the same origin. If they are hosted separately, configure `CORS_ORIGINS` and `VITE_API_URL` appropriately.

## Important limitations

- The current welcome screen and logout flow use browser-local session state. They do not provide server-side user accounts, password verification, or token-based authentication.
- The finance assistant uses rule-based responses rather than a connected generative-AI service.
- Category suggestions are keyword-based.
- This project is intended for learning and demonstration. It is not a substitute for professional financial advice or a production banking system.

## Future improvements

Potential next steps for the project include:

- Secure user registration and authentication.
- Multi-user data isolation and account management.
- More detailed financial visualizations and downloadable reports.
- Expanded model evaluation and explainability for predictions and anomaly detection.
- Integration with a hosted generative-AI assistant, with appropriate privacy and security controls.

---

<p align="center">
  Built to make everyday financial activity easier to understand.
</p>
