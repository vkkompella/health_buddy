# Health Buddy

A working personalized food and health assistant prototype for a hackathon. [Open the live demo](https://health-buddy-track-8f3.vk-kompella.chatgpt.site/).

## What it does

- Checks a packaged food by barcode, ingredient text, or label photo. It looks up barcodes through Open Food Facts and highlights possible ingredient and nutrition conflicts with the user's profile.
- Supports English, Hindi, and German label recognition. Missing product facts are shown as unknown instead of being guessed.
- Stores a fictional demo profile with health goals, dated measurements, food preferences, allergies, meal history, and sample report details.
- Projects each signed-in user's profile into a Neo4j knowledge graph with explicit relationships between the person, conditions, goals, foods, ingredients, measurements, and reports.
- Lets users log meals, inspect their graph, and reset their own demo data.

This is a prototype with fictional health data. Food checks are informational and cannot establish medical or allergy safety. Medical report import is simulated with included samples. AI photo recognition requires separate configuration and consent; it is not needed for the core demo. Subscription billing and AQI are future work.

## Plus checkout status

The Upgrade screen links to the owner's [Razorpay payment page](https://razorpay.me/@vamsikiran) and displays the intended ₹30/month price. That generic page requires the buyer to enter ₹30 manually. It is not a recurring subscription checkout and does not confirm payment to this application. The app therefore does not grant Plus entitlement after payment. A working paid tier requires a Razorpay subscription plan, server-side API credentials, signed webhook verification, and account-linked entitlement storage. Do not describe the current link as automatic subscription activation.

The database includes a separate verified payment table, and the graph projection preserves payment nodes and their `MADE_PAYMENT` links during profile updates. The app displays payment history only from that trusted table. No payment is inserted based on a browser claim or redirect. Until Razorpay verification is configured, the history is empty. Accounts continue to use ChatGPT sign-in; mobile OTP and password login are not part of this release.

## Stack

TypeScript, React, Vinext, Cloudflare Workers, D1, Neo4j Aura, Open Food Facts, ZXing, Tesseract.js, and MediaPipe.

## Run locally

Requires Node.js 22.13 or newer. From this directory:

```bash
npm ci
npm run dev
```

Open `http://127.0.0.1:5173/signin-with-chatgpt?return_to=/` to use the local mock sign-in. The production Site uses ChatGPT sign-in. The local preview can demonstrate the UI without Neo4j; graph sync needs server-side credentials configured in the hosting environment.

The Cloudflare D1 binding is declared in `.openai/hosting.json`. The migration is in `drizzle/0000_nappy_legion.sql`. Secrets are deliberately absent from this repository and must be supplied through the hosting platform's secret manager:

```text
NEO4J_URI
NEO4J_USERNAME
NEO4J_PASSWORD
NEO4J_DATABASE
```

Never put these values in client code, `.env` files committed to Git, issues, or screenshots. If using an Aura instance whose credentials were previously shared, rotate its password before inviting customers.

## Demo flow

1. Sign in and review the fictional health profile.
2. Open **Scan product**, choose a sample label, and run **Check product**.
3. Review the result and which profile facts contributed to it.
4. Open **My knowledge graph** from the profile menu to inspect the relationships.
5. Log a meal and open **Food diary** to see the saved entry.

## Project notes

- `app/` contains the UI and API routes.
- `lib/` contains the assessment rules, profile model, Neo4j projection, and server persistence.
- `drizzle/` contains the D1 schema migration.
- `drizzle/0001_tense_sphinx.sql` adds verified payment history.
- `public/` contains local OCR and food recognition assets and photo credits.

The Site is currently owner-private. Its source is here for development and review; publishing a public customer-facing product requires separate privacy, authentication, and billing work.
