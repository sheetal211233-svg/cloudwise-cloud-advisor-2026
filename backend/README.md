# CloudWise backend

## Run locally
1. Install Node.js (LTS).
2. In this folder run `npm install`.
3. Copy `.env.example` to `.env`.
4. Run `npm start`.
5. Open `http://localhost:3000/health`.

## API
- `GET /health`
- `POST /api/estimate` — accepts `{ "users":800, "storageGB":100, "dataOutGB":200, "osControl":false, "campusData":true, "traffic":[24 values] }`
- `POST /api/scenarios` — estimates and saves a scenario.
- `GET /api/scenarios` — lists scenarios.
- `GET /scenario/:id` — retrieves one scenario by shareable path.

## Database
Without Supabase credentials, scenarios are stored in `scenarios.json` on the server (local fallback only).
For cloud persistence, create a Supabase project, run `supabase-schema.sql` in SQL Editor, and set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in the backend environment. Keep the service-role key secret.

## Important
This creates the backend API. The current frontend still needs to be connected to these endpoints, and the project still needs deployment and end-to-end testing. Local JSON storage is not a cloud database.
