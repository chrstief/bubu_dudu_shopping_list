# Bubu Dudu Shopping List

A shared iPhone shopping list built with React, Vite, and Convex. Open the site in Safari and use **Add to Home Screen** to install it.

Both phones subscribe to the same Convex query. Tapping an item removes it immediately on that phone. Convex sends the committed list to connected clients and catches them up after a reconnect. The input draft stays local while the list changes. Each deployment starts with an empty list.

## Development

Use Node.js 22.12 or newer and run:

```sh
npm ci
npm run dev
```

On first run, choose a local Convex deployment or sign in to a development project. Convex writes the public backend URL to `.env.local` as `VITE_CONVEX_URL` and starts Vite. Open the Vite URL in two windows to try live updates.

```sh
npm run lint
npm run build
npm run preview
```

The build produces static files in `dist/`. Keep the selected Convex deployment running when testing the production build locally.

## Vercel deployment

Create a Convex project. In Vercel, configure two sensitive values for `CONVEX_DEPLOY_KEY`, each scoped to its own environment:

| Vercel environment | Key to use |
| --- | --- |
| Production | Production deploy key from the Convex production deployment |
| Preview | Preview deploy key from the Convex project settings |

Enable Vercel's system environment variables so the build receives `VERCEL_ENV`. The checked-in build command deploys the Convex functions and gives Vite the public URL for that deployment. PR previews reuse a separate Convex deployment named `shopping-list-preview`. A preview without a key builds without a Convex URL and shows a blank page. See the [Convex Vercel deployment guide](https://docs.convex.dev/production/hosting/vercel).

The app keeps the existing shared-list access model. Anyone who can reach the public Convex functions can read or edit that deployment's list.
