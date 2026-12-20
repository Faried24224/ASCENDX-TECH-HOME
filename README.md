# AscendX+ Tech Home

Neon-themed flagship gadget storefront featuring 70 devices across Smartphones, Laptops, Gaming, Audio, Wearables, and Creator Gear with real-time USD-to-Naira (₦) pricing, interactive 3D models, side-by-side comparison, Firebase Auth + Firestore cloud sync, and a grounded **Gemini AI Shopping Assistant** (`POST /api/chat`).

## Showroom Details
- **Address:** 1B Medina Plaza Farm Centre, Kano, Nigeria
- **Phone:** +2348161893982
- **Email:** support@ascendxtech.ng
- **Hours:** Mon–Sat, 9:00 AM – 7:00 PM WAT

## Environment Variables
Create a local `.env` file (never commit it to GitHub) or set this in your host's Secrets / Environment Variables panel:

```env
GEMINI_API_KEY1="your_server_side_gemini_api_key"
# Optional fallback if GEMINI_API_KEY1 is not set:
# GEMINI_API_KEY="your_server_side_gemini_api_key"
```

> **Security rule:** Never prefix the API key with `VITE_` or `NEXT_PUBLIC_`. The key is only read on the server inside `lib/chatCore.ts` (used by both `server.ts` and `api/chat.ts`) and never sent to the browser.

## Local Development
```bash
npm install
npm run dev
```
This runs `tsx server.ts` on `http://localhost:3000`, serving both the Express `/api/chat` streaming route and the Vite React frontend.

## Production Build & Node Start
```bash
npm run build
npm start
```

## Deploying to Vercel
This repository includes a Vercel Serverless Function at `api/chat.ts` that shares the exact same validation, rate limiting, and grounded Gemini logic (`lib/chatCore.ts`):
1. Push the project to GitHub.
2. Import the repository in **Vercel Dashboard**.
3. Go to **Settings → Environment Variables**.
4. Add **`GEMINI_API_KEY1`** (or **`GEMINI_API_KEY`** as fallback; choose **Secret** if offered) and enable **Production** and **Preview**.
5. Save and **Redeploy** so `/api/chat` can read the variable.

## Optional Firebase Setup Notes
Google Sign-In works immediately. To also enable Email & Password signup:
1. Open your Firebase Console → **Authentication → Sign-in method**.
2. Enable **Email/Password** and save.
3. Review and harden `firestore.rules` before launching broadly.

## AI Chatbot Quality Checklist
- [x] Answers normal product/spec/delivery questions using real catalog data and live Naira pricing.
- [x] Refuses to guess unlisted prices, trade-in quotes, promo codes, or Sunday hours.
- [x] Uses approved store facts from `lib/chatCore.ts`.
- [x] Mobile-friendly responsive chat UI with loading, empty-input, character-limit, and error states.
- [x] Input validation (max 20 turns, 1,200 chars/message) and per-IP rate limiting (20 req/min).
- [x] API key stays strictly server-side in `process.env.GEMINI_API_KEY1` (falling back to `process.env.GEMINI_API_KEY`).
