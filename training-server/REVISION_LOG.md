# Goldbet9 Training Sandbox — Revision & Deployment Log

## 1. Current Verified State
- **Environment:** Android Termux (`~/Gold-training-build/training-server`), Node.js Express (`server.js` on `0.0.0.0`, `PORT = process.env.PORT || 3000`).
- **Frontend (`public/app.js`):** Shuffled 52-card shoe per round, Teen Patti hand evaluator (`Trio > Straight Flush > Straight > Flush > Pair > High Card`), 13 game table layouts, automated round cycle (`BETS OPEN` -> `DEALING` -> `SETTLED` -> `NEXT ROUND`).
- **Backend (`server.js`):** Endpoints `/api/state`, `/api/bet`, `/api/bet/undo`, `/api/settle`.

## 2. Next Integration Steps
1. Supabase PostgreSQL tables (`training_accounts`, `training_rounds`, `training_bets`) + env vars (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`).
2. Push `training-server` to `nataliecarter0710-hash/Gold` (`goldbet9-training-recovery`).
3. Deploy on Render (`Build: npm install`, `Start: node server.js`) + attach custom domain.
