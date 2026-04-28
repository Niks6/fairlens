# FairLens

Web app for auditing datasets (and models) for bias, plain-language reports (Gemini), fix previews, and monitoring hooks.

## Layout

- `frontend/` — React 18, Vite, Tailwind, Radix tabs/tooltips, Recharts
- `backend/` — FastAPI, Fairlearn bias engine, optional Gemini, Firestore/GCS helpers
- `demo/` — Biased CSVs + `generate_demo_data.py`
- `infra/` — Cloud Build sketch, BigQuery JSON schemas

## Local quick start (API without Firebase)

**Backend**

```powershell
cd fairlens\backend
copy .env.example .env
# Set DISABLE_AUTH=true, FAIRLENS_MOCK_FIRESTORE=true, FAIRLENS_MOCK_GCS=true for local demos
python -m uvicorn main:app --reload --port 8000
```

**Frontend**

```powershell
cd fairlens\frontend
copy .env.example .env
# Set VITE_API_URL=http://localhost:8000
npm install
npm run dev
```

Open `http://localhost:5173`, run **New audit** with a CSV from `demo/`.

With `GEMINI_API_KEY` unset, the API returns a structured fallback narrative so the UI still works.

## Production notes

- Set `FRONTEND_URL` on Cloud Run to your hosting origin (no wildcard in prod).
- Configure Firebase in the frontend `.env` and remove `DISABLE_AUTH` on the API.
- Install `aif360` only if you need its algorithms (`pip install aif360`); core metrics use Fairlearn.

## Demo data

Regenerate CSVs: `python demo/generate_demo_data.py`
