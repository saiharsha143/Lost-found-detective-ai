# Lost & Found Detective

An AI-assisted lost-and-found workspace built with Next.js App Router, TypeScript, Prisma, SQLite, and Google Gemini. Includes a public evidence feed, report wizard with an OpenStreetMap location picker, similarity scoring, private ownership challenges, notifications, and a recovery handover checklist.

## Local setup

Requirements: Node.js 20.9 or later and npm.

```powershell
npm install
Copy-Item .env.example .env
npx prisma db push
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The demo network is seeded with seven sample reports and two high-confidence pairs.

Set `GEMINI_API_KEY` in `.env` to enable Gemini vision-based attribute extraction, semantic embeddings, and generated verification questions. Image-derived attributes and report text are combined for semantic matching. With an empty key, the app uses local feature-hash embeddings, attribute heuristics, and deterministic private-detail questions so the main workflow remains available.

```env
GEMINI_API_KEY=""
DATABASE_URL="file:./dev.db"
```

The configured Gemini model is `gemini-3.8-flash`. Ensure the Google AI project associated with the API key has access to that model.

## Case workflow

1. Submit a lost or found report with item details, a photo, and map location.
2. The matching route scores the report against opposite-status cases using item attributes, description overlap, geographic distance, and report times.
3. A potential match appears in the investigation dashboard. The claimant answers private questions generated from the finder’s hidden details.
4. Finder contact information is returned only after the verification challenge passes. Both parties can then use the QR recovery pass, follow its case timeline, complete the checklist, and close the case as recovered.

Use **Ctrl+K** (or **Cmd+K**) or the header search button to search open cases by title, category, or case ID. `GET /api/match` and `GET /api/items` return only public case fields; private clues and contact details are excluded from public pages and search results.

## Scripts

- `npm run dev` — local development server
- `npm run build` — production build
- `npm run start` — production server
- `npm run lint` — ESLint
- `npm run db:push` — sync Prisma schema to the configured database
- `npm run db:seed` — load demo reports and potential matches

## Deployment

### Docker

```powershell
docker build -t lost-found-detective .
docker run --rm -p 3000:3000 -e GEMINI_API_KEY="your-key" -v lost-found-data:/app/data lost-found-detective
```

The container syncs the SQLite schema on startup. Mount `/app/data` to preserve the SQLite database across container restarts. Add `GEMINI_API_KEY` as a secret in the hosting environment; do not commit `.env`.

### Netlify

The GitHub Actions workflow at `.github/workflows/netlify-deploy.yml` deploys to Netlify on pushes to `main` and can also be run manually from the Actions tab. It uses the Netlify CLI and the build command in `netlify.toml`, which generates the PostgreSQL Prisma client, syncs the database schema, and builds the app.

Add these repository **Actions secrets** in GitHub under Settings → Secrets and variables → Actions:

- `NETLIFY_AUTH_TOKEN` — a Netlify personal access token.
- `NETLIFY_SITE_ID` — the Netlify site ID.
- `DATABASE_URL` — connection URL for your hosted PostgreSQL database (include `?sslmode=require` if required by your provider).
- `GEMINI_API_KEY` — optional; omit or leave empty to use the local AI fallbacks.

Also set `DATABASE_URL` and, if used, `GEMINI_API_KEY` in the Netlify site environment so deployed server functions can access them. If Netlify's Git-based production builds are enabled too, disable them to avoid duplicate deployments.

The workflow updates the database schema with `prisma db push`. Keep `prisma/schema.postgres.prisma` in sync with `prisma/schema.prisma`; the latter remains the SQLite schema for local development and Docker.

### Vercel

`vercel.json` configures the Next.js build. Set `GEMINI_API_KEY` and `DATABASE_URL` in the Vercel project settings. A local SQLite file is suitable for development and single-instance deployments, not Vercel’s ephemeral serverless filesystem. For persistent serverless deployment, migrate the Prisma datasource to PostgreSQL (for example, managed Postgres), set the corresponding connection URL, and run migrations during deployment.

## Architecture notes

- Prisma is the persistence boundary; SQLite is the local zero-configuration datasource.
- Gemini image analysis and embeddings are isolated in `src/lib/ai.ts`; a deterministic local embedding fallback powers matching without an API key.
- The matching scorer combines semantic similarity, item attributes, and geographic/time proximity in `src/lib/matching.ts`.
- Gemini calls are server-only. Public data transfer objects explicitly omit hidden details and contact data.
- For a multi-user public production launch, add authentication, report ownership/authorization, abuse prevention, and a durable hosted database before exposing report management to the internet.
