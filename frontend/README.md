# HomeBridge Frontend

Next.js, TypeScript, Tailwind CSS, and the App Router frontend for HomeBridge.

## Getting started

1. Install dependencies with `npm install`.
2. Start the NestJS API from `backend/` and make sure its database is configured.
3. Copy `frontend/.env.example` to `frontend/.env.local`. Set `BACKEND_API_URL` to the API base URL if it is not `http://localhost:4000/api/v1`.
4. Set `NEXT_PUBLIC_API_URL` to the same base URL when you want other frontend API calls to use the real backend. Leave it empty to use the local mock API for those calls; authentication always uses the NestJS backend.
5. Start the frontend with `npm run dev` from `frontend/`.

Buyer sign-up and login call `POST /auth/register/buyer` and `POST /auth/login`. The backend issues access and refresh tokens, which the frontend stores in secure, httpOnly cookies and rotates through `POST /auth/refresh` as needed. The session profile comes from `GET /auth/me`.

The application uses `src/app` for routes, `src/features` for feature-owned code, and `src/components` for shared UI. Route pages are intentionally empty placeholders until feature work begins.
