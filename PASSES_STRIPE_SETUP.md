# All-Games Pass & Party Packs: Stripe setup checklist (JS47)

Built locally on 24 Dec 2026. Right now the pass page runs in **Preview / Demo Mode**: every pack can be tried end to end, and no payment is taken. Nothing here costs money until you choose to connect Stripe.

## Where things are
- Pass page: `/passes` (also `/pass`), linked from a small gold line in the Hub footer.
- Guest claim link: `/claim/<code>`.
- Routes: `passRoutes.js` (one line in `server.js` switches them in). Page files: `public/pass.html`, `public/pass.css`, `public/pass.js`.
- Saved orders and guest codes: `data/passes_store.json` (a plain file, easy to swap for a database later). It is git-ignored.
- Switch the whole pass area off: set `AOA_PASSES_ENABLED=0`.

## The settings to add when Stripe is connected
Add these in the hosting dashboard's Environment settings (or a local `.env` for testing). Never put secret keys in the code or in git.

| Setting | What it is | Where to find it in Stripe |
|---|---|---|
| `STRIPE_SECRET_KEY` | Your secret API key | Developers → API keys (use the test key `sk_test_…` first, then the live key `sk_live_…`) |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for the webhook | Developers → Webhooks → add endpoint `https://<your-hub-address>/api/passes/webhook`, event `checkout.session.completed` (and `checkout.session.async_payment_succeeded`) → Signing secret `whsec_…` |
| `STRIPE_PRICE_SOLO` | Price ID for the £2.00 Solo Pass | Products → create "Solo Pass" £2.00 one-off → Price ID `price_…` |
| `STRIPE_PRICE_MATES` | Price ID for the £9.99 Mates Pack | Products → "Mates Pack" £9.99 one-off |
| `STRIPE_PRICE_PARTY` | Price ID for the £29.99 Pub / Party Pack | Products → "Pub / Party Pack" £29.99 one-off |
| `AOA_PAY_DOOR_ENABLED` | `1` turns the pay door on. **Leave unset: the pay door stays OFF and every game stays free.** | Your choice, later |

Optional: `AOA_PUBLIC_URL` (for example `https://arcades-on-acid-hub.onrender.com`) if the claim links and QR codes should always use the public address. `AOA_PASSES_STORE` changes where the orders file is saved.

## How it switches over
- **All three price IDs and the secret key set** → `/api/passes/config` reports `mode: "stripe"`, and the buy buttons open Stripe Checkout. Apple Pay and Google Pay appear automatically on Stripe Checkout once they're turned on in Stripe's payment-method settings.
- The pass and guest codes are only created when Stripe confirms payment through the webhook. The buyer's page waits on "Confirming your payment…" until then.
- **Any of them missing** → Demo Mode, as now.

## Before real money
1. Test with Stripe **test** keys and test card 4242 4242 4242 4242.
2. The free hosting can wipe files when it sleeps or redeploys, so paid orders need permanent storage (a paid disk or a database) before going live with real payments. That's a hosting decision for later.
3. Keep the wording: chips and Bonus Bandit tokens are fun-only play tokens, with zero cash-out, zero real-world value and no real-money prizes. Guest passes are one-way gifts.
