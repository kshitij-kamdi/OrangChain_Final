# OrangeChain v4 — Changes & Fixes

## 🐛 Bug Fixes

### Critical: Auth endpoint mismatch
- **Problem**: Frontend called `/api/auth/signup` but backend only had `/api/auth/register`
- **Fix**: `backend/routes/auth.js` now registers **both** `/register` AND `/signup` as aliases

### Critical: Trader role not supported
- **Problem**: `User.js` model only allowed `['farmer', 'buyer', 'admin']`; auth route rejected `trader` role; `Auth.tsx` only showed farmer/buyer options; `App.tsx` didn't route traders; Sidebar had no trader nav
- **Fix**: 
  - `backend/models/User.js` — added `trader` to enum
  - `backend/routes/auth.js` — added `trader` to `validRoles`
  - `src/pages/Auth.tsx` — added Trader as a role option with description hint
  - `src/context/AuthContext.tsx` — added `trader` to User role type
  - `src/App.tsx` — routes trader → `TraderDashboard`; added `case 'trader'`
  - `src/components/layout/Sidebar.tsx` — added `traderNav` with 5 nav items

### FarmerDashboard: Price Prediction tab was hidden
- **Problem**: `prediction` state existed and `fetchPrediction` was coded, but no tab button was rendered so users could never access it
- **Fix**: `src/pages/FarmerDashboard.tsx` — added **Price Prediction** tab button (4th tab); renders full forecast chart + controls panel + recommendation card

## ✨ New Features

### TraderDashboard — 4 functional tabs
| Tab | What it does |
|-----|-------------|
| **Price Analysis** | 7-day ML forecast chart + per-market prediction + recommendation |
| **Historical Data** | Price history with period selector (7d / 1M / 3M / 6M), stats bar, volume chart |
| **Compare Markets** | Calls `/compare-markets` endpoint — all APMCs ranked by net price after transport |
| **Trade Listings** | Live browse of all available farmer produce — quantity, price, farmer info |

### Backend seed script
- `backend/seed.js` — `npm run seed` creates demo accounts for all 3 roles
- Demo credentials: `farmer@demo.com` / `buyer@demo.com` / `trader@demo.com` (password: `demo123`)

### Backend `.env` file included
- `backend/.env` pre-filled with safe development defaults so the server starts without manual setup

## 📁 Files Changed
```
src/pages/Auth.tsx              — trader role + description hints
src/pages/FarmerDashboard.tsx   — visible Price Prediction tab
src/pages/TraderDashboard.tsx   — complete rewrite with 4 tabs
src/App.tsx                     — trader routing
src/context/AuthContext.tsx     — trader in User type
src/components/layout/Sidebar.tsx — trader nav items
backend/models/User.js          — trader in enum
backend/routes/auth.js          — trader in validRoles, /signup alias
backend/seed.js                 — NEW demo seed script
backend/.env                    — NEW default env file
backend/package.json            — added "seed" npm script
```
