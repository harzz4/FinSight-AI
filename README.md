# FinSight AI

FinSight AI is a React/Vite dashboard backed by FastAPI. In production, FastAPI serves the compiled React app and the API from one service and port. Transactions use PostgreSQL when `DATABASE_URL` is set; otherwise the app uses SQLite.

The welcome screen and Log out button manage a browser-local workspace session. The current backend does not provide user accounts, password verification, or server-side token authentication; the local session screen is not an account security boundary.

## Run locally for development

1. Extract the project archive and open PowerShell in the `FinSight-AI` project folder.
2. Install Python 3.12+ and Node.js 20.19+ or 22.12+.
3. Create a virtual environment and install Python dependencies:

   ```powershell
   py -3.12 -m venv backend\venv
   .\backend\venv\Scripts\Activate.ps1
   python -m pip install --upgrade pip
   pip install -r requirements.txt
   ```

4. Install the locked frontend dependencies:

   ```powershell
   cd frontend
   npm ci
   cd ..
   ```

5. (Optional) Copy `backend/.env.example` to `backend/.env` and set a database URL. With no `DATABASE_URL` or `DATA_DIR`, local SQLite stays at `backend/finsight.db`.

Start FastAPI in one PowerShell window:

```powershell
cd backend
$env:PORT = "8000"
.\venv\Scripts\python.exe -m uvicorn main:app --reload --host 127.0.0.1 --port $env:PORT
```

Start Vite in another window:

```powershell
cd frontend
$env:VITE_API_PROXY_TARGET = "http://127.0.0.1:8000"
npm run dev -- --host 127.0.0.1
```

Open the Vite URL printed in the terminal. The dev proxy preserves `/api` and sends it to FastAPI. For a standalone frontend, set `VITE_API_URL` to the API base URL ending in `/api`, and set `CORS_ORIGINS` on the backend to the frontend origin.

## Build and verify locally

From the project folder:

```powershell
cd frontend
npm ci
npm run lint
npm run build
cd ..
.\backend\venv\Scripts\python.exe -m unittest discover -s backend -p "test_*.py" -v
```

The Vite build writes `frontend/dist/`. To run the production-style server locally after building, launch Uvicorn from `backend/`:

```powershell
cd backend
$env:PORT = "8000"
$env:DATA_DIR = (Resolve-Path .).Path
.\venv\Scripts\python.exe -m uvicorn main:app --host 0.0.0.0 --port $env:PORT
```

The app is at `http://127.0.0.1:8000/`, API routes start at `/api/`, Swagger is at `/docs`, and the database health check is at `/health`.

## Deploy with Docker

The root `Dockerfile` installs frontend dependencies, builds Vite, installs Python dependencies, and copies `frontend/dist/` into the FastAPI image. The container binds to `0.0.0.0` and reads the hosting platform's `PORT` variable.

Build and run locally:

```powershell
docker build -t finsight-ai .
docker volume create finsight-data
docker run --rm -p 8000:8000 -e PORT=8000 -v finsight-data:/data finsight-ai
```

The container uses `/data` for its default SQLite database. A named Docker volume keeps that file across container restarts. In hosted environments, use managed PostgreSQL or attach a persistent disk and set `DATA_DIR` to its mount path.

## Deploy on Render

1. Push this repository to GitHub and create a Render **Web Service** connected to it.
2. Choose the Docker runtime and use the repository root as the build context. Render will use the root `Dockerfile`.
3. Create a PostgreSQL database in Render. In the web service environment, set `DATABASE_URL` to the database's **internal** connection string. Keep `CORS_ORIGINS` empty for the unified service; the frontend and API share the same origin. Do not commit database credentials.
4. Set the health check path to `/health`. Render provides `PORT`; the container command binds FastAPI to `0.0.0.0:$PORT`.
5. Deploy. Open the service URL to load the dashboard, `/docs` for Swagger, and `/health` to confirm the database connection.

To use SQLite instead of PostgreSQL, attach a persistent disk to the web service, set `DATA_DIR` to the disk mount path (for example `/var/data`), and leave `DATABASE_URL` blank. SQLite on the container's default ephemeral filesystem will be lost when the instance is replaced.

## Deploy on Railway

1. Create a Railway project from this GitHub repository; select the root Dockerfile for the service.
2. Add a PostgreSQL service and set the app service's `DATABASE_URL` to Railway's PostgreSQL connection reference.
3. Leave `CORS_ORIGINS` empty for the single-origin app. Railway provides `PORT`; the Dockerfile binds to it.
4. Deploy and verify `/`, `/docs`, and `/health` on the generated domain.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port supplied by the host; defaults to `8000` for local/container runs. |
| `DATABASE_URL` | SQLAlchemy connection URL. Blank uses SQLite in `DATA_DIR/finsight.db`. |
| `DATA_DIR` | Directory for the default SQLite file. Defaults to `backend/` locally and `/data` in Docker. |
| `CORS_ORIGINS` | Optional comma-separated frontend origins when the UI is hosted separately. Same-origin production needs none. |
| `VITE_API_URL` | Frontend build-time API base URL. Defaults to relative `/api` for unified hosting. |
| `VITE_API_PROXY_TARGET` | Optional Vite development proxy target, e.g. the local FastAPI origin. |

`backend/.env.example` contains only blank, safe configuration values. The API smoke tests use a temporary SQLite database and do not alter the normal transaction database.
