# Health Buddy

A working personalized food and health assistant prototype for a hackathon. [Try Health Buddy without signing in](https://health-buddy-guest-vkk.relaxedcoil32.chatgpt.site/) · [Open Health Buddy with an account](https://health-buddy-track-8f3.vk-kompella.chatgpt.site/).

Guest profiles and logs stay in the current browser tab. Use **Clear guest data** in the profile menu before leaving a shared device. Cloud sync and Plus features require the account version.

## Sprout on web and Android

The dashboard includes Sprout meal cards with portion review, protein swaps, shopping lists and activity planning. The Android project, local website, build instructions and photo credits are in [sprout](sprout/README.md). Run the web build at the repository root and the companion build inside sprout.

## What it does

- Checks a packaged food by barcode, ingredient text, or label photo. It looks up barcodes through Open Food Facts and highlights possible ingredient and nutrition conflicts with the user's profile.
- Supports English, Hindi, and German label recognition. Missing product facts are shown as unknown instead of being guessed.
- Starts each signed-in user with a blank profile for their own food habits, goals, conditions, measurements, and health notes.
- Projects each signed-in user's profile into a Neo4j knowledge graph with explicit relationships between the person, conditions, goals, foods, ingredients, measurements, health records, and verified payments.
- Lets users log meals, inspect their graph, and edit their own profile.

Food checks are informational. Users can enter their own health notes and limits manually. The Site is designed for consumer use and excludes HIPAA-covered records.

## Razorpay Plus

Create a monthly Razorpay plan in INR for ₹30. Set the following Site secrets using the matching Razorpay account and environment.

- `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`
- `RAZORPAY_PLAN_ID`
- `RAZORPAY_WEBHOOK_SECRET`

Configure Razorpay to send `subscription.charged` events to `/api/billing/webhook` on the published Site. Each checkout links to a signed-in profile. The handler checks the webhook signature, plan, currency, amount, and captured status before recording the payment. Neo4j stores `subscriptionPaid`, `subscriptionPaidAt`, and `subscriptionPaidThrough` on the person and connects the verified payment with `MADE_PAYMENT`. Plus access covers the provider's verified billing period.

The subscription runs for 12 monthly cycles. Apply pending D1 migrations through `0003_sprout_activation.sql` and deploy the web build before testing the app. The published host must allow unsigned-in POST requests to the signature-verified webhook and cross-origin OPTIONS and POST requests to /api/billing/activate. Keep checkout and code creation behind authenticated identity. If the host changes, update sprout/src/plus.js and the Android WebView allowlist together.

Use Razorpay test mode first. Sign in at /plus, complete checkout, return and refresh status. Verify payment history and redeem a new activation code on the device. The app never receives Razorpay credentials or health profile data through activation. Refunds and early revocation are not reconciled automatically.

## Stack

TypeScript, React, Vinext, Cloudflare Workers, D1, Neo4j Aura, Open Food Facts, ZXing, Tesseract.js, and MediaPipe.

## Run locally

Requires Node.js 22.13 or newer. From this directory:

```bash
npm ci
npm run dev
```

Open `http://127.0.0.1:5173/signin-with-chatgpt?return_to=/` to use the local mock sign-in. The production Site uses ChatGPT sign-in. The local preview can demonstrate the UI without Neo4j; graph sync needs server-side credentials configured in the hosting environment.

The Cloudflare D1 binding is declared in `.openai/hosting.json`. Apply the migrations in `drizzle/` in order. Secrets are deliberately absent from this repository and must be supplied through the hosting platform's secret manager:

```text
NEO4J_URI
NEO4J_USERNAME
NEO4J_PASSWORD
NEO4J_DATABASE
```

Never put these values in client code, `.env` files committed to Git, issues, or screenshots. If using an Aura instance whose credentials were previously shared, rotate its password before inviting customers.

## Try the app

1. Sign in with ChatGPT and save your profile.
2. Add a measurement or health note.
3. Scan a package or enter its label manually.
4. Open **My knowledge graph** in the profile menu.

## Project notes

- `app/` contains the UI and API routes.
- `lib/` contains the assessment rules, profile model, Neo4j projection, and server persistence.
- `drizzle/` contains the D1 schema migration.
- `drizzle/0001_tense_sphinx.sql` adds verified payment history.
- `public/` contains local OCR and food recognition assets and photo credits.

