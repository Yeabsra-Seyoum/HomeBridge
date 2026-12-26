# HomeBridge

HomeBridge is a website for verified property listings. It has two parts:

- [`frontend/`](frontend/README.md): the website (Next.js)
- [`backend/`](backend/README.md): the API (NestJS, Prisma, PostgreSQL)

## Run it on your computer

You need:

- Node.js 24, or 22.18 or newer
- Docker, for the database and the private file storage. You can also use your own PostgreSQL 16; company sign-up then stays unavailable unless you run MinIO too.

### 1. Backend

```bash
cd backend
npm ci
cp .env.example .env
```

Open `backend/.env` and set `SEED_PASSWORD` to a password of at least 8 characters. All demo accounts will use it. Then run:

```bash
docker compose up -d postgres minio   # start the database and file storage
npx prisma migrate deploy             # create the tables
npm run seed                          # add the demo data
npm run start:dev                     # start the API
```

The API runs on <http://localhost:4000/api/v1>, and its documentation is on <http://localhost:4000/docs>.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm ci
cp .env.example .env.local
```

Set this in `frontend/.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
```

Then run `npm run dev` and open <http://localhost:3000>.

## Demo accounts

`npm run seed` creates these accounts. They all use the `SEED_PASSWORD` that was set when the seed first ran.

| Role | Email | State |
|---|---|---|
| Admin | `admin@homebridge.example` | |
| Company | `abay@homebridge.example`, `entoto@…`, `tana@…` | Approved |
| Company | `awash@homebridge.example`, `simien@…` | Pending |
| Company | `omo@homebridge.example` | Rejected |
| Agent | `agent1@homebridge.example` to `agent6@…` | Approved |
| Agent | `agent.pending@homebridge.example`, `agent.pending2@…` | Pending |
| Agent | `agent.rejected@homebridge.example` | Rejected |
| Buyer | `buyer1@homebridge.example` to `buyer12@…` | |

There are also 48 published listings in 8 areas, 8 listings that are not published, and 4 conversations (buyers 1, 3, 4 and 5). All people, companies and homes are made up, and the photos are stock photos from Unsplash. The demo companies have no proof document to open.

Running the seed again only adds demo rows that are missing. It never changes or deletes anything.

## Checks

GitHub runs the lint, type checks, tests and builds in [`.github/workflows/ci.yml`](.github/workflows/ci.yml) on every pull request. The API tests there use a temporary database, never the shared one.
