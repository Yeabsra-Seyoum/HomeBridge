# HomeBridge Frontend

The HomeBridge website: Next.js (App Router), TypeScript, Tailwind CSS and daisyUI.

To set up the whole project, follow the [main README](../README.md). The website needs the backend to be running.

## Settings

Copy `.env.example` to `.env.local`.

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_URL` | Address of the API, for example `http://localhost:4000/api/v1`. Always set it: when it is empty, the admin pages and the home quiz show mock data. |
| `BACKEND_API_URL` | Only needed when the website's server reaches the API at a different address than the browser does. |

`NEXT_PUBLIC_API_URL` is built into the website, so run `npm run build` again after you change it.

## Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start the website for development on <http://localhost:3000> |
| `npm run build` | Create the production build |
| `npm start` | Run the production build |
| `npm run lint` | Check the code with ESLint |
| `npm test` | Run the unit tests (Node.js 22.18 or newer) |

## Structure

- `src/app`: pages and routes
- `src/features`: the code of each feature (listings, messages, recommendations, ...)
- `src/components`: shared interface parts
- `src/lib`, `src/providers`: shared helpers and app-wide state

## Signing in

The backend creates the access and refresh tokens. The website keeps them in httpOnly cookies and renews them when needed.
