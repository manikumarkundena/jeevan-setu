# JeevanSetu — Cloud Deployment Guide (Vercel + Render + Neon)

> **Prototype Notice:** This deployment blueprint is intended for the **synthetic hackathon demonstration**. Do not deploy with real patient records without formal HIPAA/DISHA/DPDP compliance, clinical review, and security hardening.

---

## 1. Database — Neon PostgreSQL 16 (Free Tier)
1. Create a new project in [Neon](https://neon.tech) and copy the pooled or direct PostgreSQL connection URI.
2. Convert the scheme to SQLAlchemy psycopg3 format:
   ```
   postgresql+psycopg://<user>:<password>@<host>/<db>?sslmode=require
   ```

## 2. Backend — Render (`render.yaml` Blueprint)
1. Push this repository to GitHub (see [README.md](../README.md)).
2. In Render, click **New → Blueprint** and select `manikumarkundena/jeevan-setu`.
3. Render automatically reads `render.yaml`, generates strong secrets for `JWT_SECRET_KEY`, `KIPPS_WEBHOOK_SECRET`, and `KIPPS_TOOL_CALLBACK_KEY`, and runs:
   ```bash
   alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT
   ```
4. Set required secret environment variables:
   - `DATABASE_URL` → your Neon `postgresql+psycopg://...` string
   - `CORS_ORIGINS` → your deployed Vercel URL (`https://<your-app>.vercel.app`)
   - *(Optional for live WhatsApp)* `KIPPS_API_KEY`, `KIPPS_WEBHOOK_TRIGGER_URL`
5. Verify readiness at: `https://<render-service>.onrender.com/api/v1/health/ready`

## 3. Frontend — Vercel (`frontend/vercel.json`)
1. Import the repository into [Vercel](https://vercel.com) and set **Root Directory** to `frontend`.
2. Add Environment Variables:
   - `NEXT_PUBLIC_API_URL` → `https://<render-service>.onrender.com` (no trailing slash)
   - `NEXT_PUBLIC_DEMO_MODE` → `true` (set `false` to hide demo personas in non-demo deployments)
3. Deploy and copy the production URL back into Render's `CORS_ORIGINS`.

## 4. Security Checklist Before Sharing Public URL
- `APP_ENV=production` refuses to boot with default dev secrets (enforced by `Settings.validate_production_secrets()`).
- Zero `.env` files or real patient data are committed to Git.
- Without `KIPPS_*` keys, backend honestly runs in `local_simulator` mode (`is_simulated: true`).
