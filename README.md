# Kitty

Split trip expenses with friends. Start a trip, send the link, and everyone can
add what they paid. Works in any phone browser and can be added to the home
screen on iPhone and Android.

## Put it on Vercel

Run these from this folder:

```bash
vercel link
vercel integration add neon
vercel deploy --prod
```

The second command creates a Postgres database and sets `DATABASE_URL` on the
project. The app creates its own tables the first time someone opens a trip.

Share the production address. Preview addresses ask for a Vercel login.

## Run it locally

```bash
pnpm install
vercel env pull .env.local
pnpm run dev
```

`.env.example` lists every key.

## Good to know

- There are no accounts. Anyone with a trip's link can see and change that trip.
- Amounts are stored in whole paise or cents. When an equal split doesn't divide
  evenly, the extra goes to the first people listed.
- Open trips refresh every 5 seconds.
- Adding or editing an expense needs a connection.

## Scripts

- `pnpm run dev`
- `pnpm run build`
- `pnpm run start`
- `pnpm run typecheck`
- `pnpm run lint`
- `pnpm run format`
# splitwise
