# Bubu Dudu Shopping List

A shared shopping list built with Next.js and Upstash Redis.

## Features

- Shared list stored in Redis set (`shoppingList`)
- Optimistic add/remove interactions in the client
- Automatic revalidation to keep all sessions in sync
- Mobile-friendly UI with a native haptic tick on supported devices

## Tech Stack

- Next.js
- Component Library https://github.com/ekmas/neobrutalism-components
- Upstash Redis (`@upstash/redis`)

## Prerequisites

- Upstash Redis database

## Local Development

Install dependencies:

```bash
npm install
```

Set up environment variables:

If your project is deployed on Vercel, you can pull the env vars with `vercel-cli` instead of copying them manually:

```bash
vercel login
vercel link
vercel env pull .env.local --environment=development
```

Otherwise, create a `.env.local` file in the project root:

```bash
UPSTASH_REDIS_REST_URL=your_upstash_redis_rest_url
UPSTASH_REDIS_REST_TOKEN=your_upstash_redis_rest_token
```

Run the development server:

```bash
npm run dev
```

## Architecture Notes

- `app/page.tsx`: server component that loads and sorts items from Redis
- `app/items.tsx`: client component with optimistic updates and item actions
- `app/actions.ts`: server actions for add/remove/revalidate
- `app/Polling.tsx`: periodic revalidation (5s)
- `lib/redis.ts`: Redis client and list key selection
- `app/foodEmojis.ts`: static emoji data for placeholder rotation

## Data Model

The production shopping list is stored as a Redis set under key `shoppingList`:

- Duplicates are prevented by set semantics
- Items are sorted alphabetically in the UI before render

## Vercel PR Previews

PR previews share the `shoppingList:preview` set in the same Upstash database. An absent set is an empty list in Redis. Redis creates the set on the first add and deletes it when the last item is removed.

1. In the Upstash console CLI, create a Redis user and a token restricted to the preview key. Replace `GENERATED_TOKEN` with the value returned by `ACL GENTOKEN`:

   ```text
   ACL GENTOKEN vercel-preview
   ACL SETUSER vercel-preview reset on >GENERATED_TOKEN ~shoppingList:preview +smembers +sadd +srem
   ```

   In the second command, keep the leading `>` before the token. Use the generated token as the preview REST token. With that token, confirm a read from `shoppingList:preview` succeeds and a read from `shoppingList` returns a permission error. See [Upstash's ACL documentation](https://upstash.com/docs/redis/commands/server/acl-setuser).

2. In Vercel, scope the existing `KV_REST_API_URL` to **Production** and **Preview**. Keep `KV_REST_API_TOKEN` scoped to **Production** and any existing **Development** scope. Keep `KV_REST_API_READ_ONLY_TOKEN` and `KV_URL` out of **Preview**. Set `PREVIEW_UPSTASH_REDIS_REST_TOKEN` to the restricted token as a sensitive variable scoped to **Preview** only. Enable Vercel's system environment variables so the app receives `VERCEL_ENV`.

   If a Marketplace integration manages the variables together, remove the **Preview** scope from the storage resource's project connection. Add `KV_REST_API_URL` manually as a **Preview**-only variable with the same REST URL. See [Vercel's connection scope settings](https://vercel.com/docs/marketplace-storage#change-or-disconnect-the-scope).

   Projects that already use `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` can apply the same URL and production token scopes to those names.

3. Redeploy a PR preview after saving the variables. Add two uniquely named items and reload the preview to verify they persisted. Check one off and remove the other, reloading after each operation. Checking off an item is the app's remove action. Verify after each operation that the production list is unchanged. With no preview token, a new preview deployment should show “Preview shopping list unavailable.”

Production-mode builds require `VERCEL_ENV` to be `production` or `preview` before the app will use Redis. For a local `next build` / `next start` run, set it for both commands and use test credentials for that environment.
