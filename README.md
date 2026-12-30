
# BriefReady — Professional Edition

**Evidence-grounded requirements intelligence · Team NP Hard**

> AI proposes. Code verifies. People decide.

## 🚀 Live Application

**Deployed Website:** [https://briefready.nandhinij.in/](https://briefready.nandhinij.in/)

**Source Code:** [GitHub Repository](https://github.com/Kasthuri-s-07/BriefReady)

Explore BriefReady directly through the live deployment without local installation. Guest users can analyze client requests, review requirements and export project briefs without creating an account.

---

## Overview

BriefReady analyzes client requests, verifies source quotations, distinguishes confirmed, unclear, missing and rejected requirements, prioritizes clarifications, and produces an editable project brief. The existing review and client-reply reconciliation workflow is preserved.

This edition adds account registration, sign-in, sign-out, a private saved-brief library, MongoDB Atlas persistence, and a responsive dark design system. Guests can still analyze and export during a hackathon demo, but all saved-brief operations require an account.

## 1. Run locally (Windows PowerShell)

Install Node.js 22.18+ or 24 LTS. Open the extracted BriefReady_Pro directory in VS Code.

```powershell
npm install
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

Configure **server/.env** as described below. Start two terminals from the project root:

```powershell
# Terminal 1 — API
npm run dev --workspace server

# Terminal 2 — web client
npm run dev --workspace client
```

Open http://localhost:5173. Use the same URL consistently (not alternating with 127.0.0.1), because browser cookies are host-specific. The Vite proxy forwards /api calls to port 5000.

Health: http://localhost:5000/api/health

## 2. Connect MongoDB Atlas

1. Sign in at https://cloud.mongodb.com/ and create or select a cluster.
2. In Database Access, create a database user restricted to read/write on the application's database (not an Atlas administrator).
3. In Network Access, allow your development IP; use the hosting environment's egress IP ranges for deployment. Avoid unrestricted access where practical.
4. Select Connect → Drivers. Copy your SRV connection string to **server/.env**. URL-encode any reserved characters in the database password. Use the database name `briefready`.

```dotenv
PORT=5000
CLIENT_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
MONGODB_URI=mongodb+srv://YOUR_USER:YOUR_URL_ENCODED_PASSWORD@YOUR_CLUSTER/briefready?retryWrites=true&w=majority
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
REQUIRE_AI=false
```

Restart the API, check that /api/health reports storageReady:true, then register your first account using the app. Do not paste Atlas or Gemini credentials into the client or commit .env files.

The app creates the following MongoDB collections and indexes automatically:

| Collection | Purpose |
|---|---|
| users | Unique normalized email, display name, salted scrypt password hash, timestamps |
| sessions | User ID, SHA-256 hash of a random session token, expiration and TTL index |
| accountbriefs | Owner ID, reviewed brief snapshot, title/domain/revision and timestamps |

An account's password is not the Atlas database user's password. Each registered person has their own app account. Account briefs persist until explicitly deleted, unlike the previous version's temporary anonymous saves. The list displays up to 100 most recently updated briefs.

Without Atlas, account operations explicitly return an unavailable message. The guest analysis/export workflow continues functioning with the rules engine. Gemini is optional; configure a valid key/model for hybrid extraction. No real database credentials are packaged.

## 3. Application flows

1. Register with your name, email and a unique password of at least 10 characters.
2. Sign in with your email and password; the server creates a session cookie.
3. Paste or choose a sample client request and analyze.
4. Inspect the evidence, resolve decisions, edit the checklist and review client replies.
5. Choose Save to workspace. The original request and review are persisted only on explicit confirmation.
6. Open My briefs to restore, update or permanently delete your own records.
7. Sign out to revoke the server session and clear the current in-memory review.

Guest mode offers steps 3–4 and copy/export without storing a cloud brief.

Older anonymous private-token records are deliberately not migrated or assigned to new users. They remain in the legacy collection; use the original app/authorized legacy token to recover them if needed.

## 4. Architecture and security

React / TypeScript / Vite → Express REST API → authentication/ownership middleware → Mongoose / MongoDB Atlas.

Analysis: existing Gemini adapter + deterministic extraction → exact evidence validation → applicability gaps / weighted questions → human-reviewed brief.

- Passwords are salted and hashed with asynchronous Node.js scrypt; no plaintext password stored.
- Opaque 256-bit session tokens in HttpOnly, SameSite=Lax cookies. Secure flag enabled for production HTTPS. Database stores token hashes, not raw tokens. Sessions expire after seven days and logout revokes them.
- Registration enforces uniqueness; login uses generic bad-credential errors, with comparable hashing for missing accounts.
- Authentication and analysis have rate limits, request validation and bounded body size.
- Browser mutations are subject to Origin checks; CORS supports only configured origins with credentials.
- Every saved-brief query uses the authenticated owner's ID, including update/delete. IDs from the browser cannot grant another user's access.
- Sessions and saved-brief responses use Cache-Control: no-store.
- Login, registration, guest mode, saved briefs and review navigation are keyboard accessible. Semantic status colors also have text labels.
- Stardust uses a non-interactive canvas, is bounded to a small number of particles, and disables itself for reduced-motion or touch users.

### API

| Method | Path | Access |
|---|---|---|
| GET | /api/health | Public |
| POST | /api/privacy, /api/analyze | Guest or signed in |
| POST | /api/auth/register, /api/auth/login | Public, rate limited |
| GET | /api/auth/me | Signed in |
| POST | /api/auth/logout | Revokes current session |
| GET, POST | /api/briefs | Signed in; own records only |
| GET, PUT, DELETE | /api/briefs/:id | Signed in; own record only |

Session-based authentication was selected instead of JWT because server-side sessions can be revoked immediately and avoid persistent credentials in browser storage. Node's built-in scrypt is used instead of adding bcrypt as another dependency.

## 5. Production deployment

### Live deployment

BriefReady is deployed and accessible through its custom HTTPS domain.

**Production URL:** [https://briefready.nandhinij.in/](https://briefready.nandhinij.in/)

**Hosting Platform:** Render

**Custom Domain Management:** GoDaddy

**Database:** MongoDB Atlas

**AI Provider:** Google Gemini

**Source Repository:** [GitHub – BriefReady](https://github.com/Kasthuri-s-07/BriefReady)

### Recommended architecture: one HTTPS origin

The backend can serve the built React application, so the session cookie stays first-party. This is preferable to direct cross-site cookies between unrelated Vercel and Render domains.

```powershell
npm run build
npm start
```

Open http://localhost:5000 locally. Use NODE_ENV=production only behind HTTPS, because production cookies require HTTPS.

### Render

Push source to GitHub (never .env, node_modules, or secrets).

Create a Render Web Service using the following configuration:

| Configuration | Value |
|---|---|
| Service type | Web Service |
| Configuration file | render.yaml |
| Root directory | Repository root |
| Node.js version | 22.18+ |
| Build command | npm ci --include=dev && npm run build |
| Start command | npm start |

Enter MONGODB_URI and Gemini configuration in Render's secret environment settings.

Set CLIENT_ORIGINS to the service's exact public HTTPS origin. For the current custom domain, include:

```dotenv
CLIENT_ORIGINS=https://briefready.nandhinij.in
```

The same Render service serves the UI and API.

Verify the deployment in an incognito window, including two distinct accounts.

### Optional Vercel frontend

If the judging rules require Vercel, deploy the React frontend through Vercel and proxy /api on the **Vercel origin** to the HTTPS Render backend.

Keep VITE_API_URL=/api.

Add this rewrite to vercel.json with the real backend host before deployment:

```json
"rewrites": [
  {
    "source": "/api/:path*",
    "destination": "https://YOUR_RENDER_SERVICE.onrender.com/api/:path*"
  }
]
```

Add the exact Vercel HTTPS origin to CLIENT_ORIGINS on Render.

Verify Set-Cookie, authentication persistence and logout from the deployed Vercel URL. Do not point VITE_API_URL directly at a separate cross-site hostname if using cookie sessions.

The current production application is available at:

https://briefready.nandhinij.in/

## 6. Verification

```powershell
npm test
npm run build
```

25 automated tests passed in the upgrade workspace, including 21 existing domain/API tests and four new authentication/ownership tests.

The authentication integration tests use an isolated test repository, not a live Atlas cluster. The TypeScript frontend production build also passed.

For a live Atlas acceptance test:

1. Register two accounts.
2. Save a brief as account A.
3. Confirm account B cannot list or open account A's records.
4. Sign out and sign back in to verify persistence.
5. Check the new UI across desktop, mobile and reduced-motion settings.

## 7. Remaining production-hardening items

Email verification, password reset/recovery, MFA, distributed rate limiting, account deletion/retention policy, audit logging and live Atlas/Gemini deployment tests are not included in this version.

The application is suitable for a full-stack demonstration but is not a certified production-security product.

The original heuristic analysis limitations remain: exact quotes do not prove semantic entailment; the rule engine is limited and missing/contradictory requirements still require human review.

---

**BriefReady — Professional Edition**

Developed by **Team NP Hard**

**AI proposes. Code verifies. People decide.**

[Live Application](https://briefready.nandhinij.in/) | [Source Code](https://github.com/Kasthuri-s-07/BriefReady)
