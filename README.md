# rfi-irfos.com

Public website of RFI-IRFOS: React/Vite frontend (`frontend/`), Rust/axum backend (`backend/`) that
serves the built site and the public API (contact, Quick Check requests, domain check, checkout,
cookie-free visit counter), with SQLite for storage.

## Local development

```bash
cp .env.example backend/.env
cd backend && cargo run          # port 3000
cd frontend && npm run dev       # port 5173, proxies /api and /auth
```

The public site has no user accounts. `DEV_MODE=true` enables a local operator login that the Quick
Check pipeline uses to approve requests; the server then listens on 127.0.0.1 only.

## Texts

Page copy lives in `frontend/src/content/en.ts` and `de.ts`; change both together.

## Tests and deploy

`cargo test` in `backend/`, `npx tsc --noEmit` in `frontend/`, deploy with `scripts/ship.sh`.
