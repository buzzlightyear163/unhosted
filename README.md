# UNHOSTED

A Solana launchpad (Raydium LaunchLab) where every coin gets its own site on Freenet. Built on Freenet, not affiliated with Freenet Project Inc.

- `shared/brand.ts`: name, fees, **the CA (`BRAND.ca`, the one place to fill in)**, gateway address, `BLOCKED` coins.
- `src/pages`, `src/unhosted.css`, `src/ring/ring.ts`: the site and the ring. `src/brand/copy.tsx`: texts on the inner pages.
- `freenet/*.html`: the pages that go onto Freenet. `npm run peer` builds them into `public/peer/`.
- `public/peer/publisher.mjs`: runs on the server next to a Freenet node. Publishes each coin's site, keeps it there, and is the gateway. It reads `/api/coins` and shows what it has at `/registry.json`, so the site and the server share no secret. It updates itself when this repo is deployed.
- `/peer/server.txt` on the live site: the text to paste under "Cloud config" when creating the server.

The signing keys of the Freenet sites live only on the server (docker volume `publisher`). Lose them and the sites stay up but can't be updated.

## Vercel
Framework Vite, a public Blob store, and: `RPC_URL` (Helius), `SITE_URL`, `GATEWAY_URL`, then `PLATFORM_ADMIN` after `/setup`, and `TOKEN_CA` (or `BRAND.ca`) after launch.
Checks: `/api/selftest`, `python3 scripts/qa.py`.
