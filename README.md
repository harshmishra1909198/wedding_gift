# GiftSetu AI

Indian wedding and celebration gift registry built with Next.js 15, React 19, TypeScript, Tailwind, Auth.js and Prisma/MySQL.

## Implemented MVP

- Registration and email/password login; protected couple/planner workspaces.
- Event creation, editing and deletion, public/private invitations and signed access-code cookies.
- Wishlist add/edit/delete, categories, priorities, quantities and purchased/received status.
- Public registry with budget/category/availability filters, external store links, anonymous reservations, private management codes, cancellation and purchase confirmation.
- MySQL row locks for reservation, confirmation, cancellation and expiry; 128-bit random management codes.
- Invitation editor, three visual themes, venue/map links, one-function schedule, countdown and guest RSVP.
- Guest wishes, public thank-you replies, QR download and WhatsApp share links.
- Gift-idea generator and bilingual guest assistant, using curated recommendations when OpenAI is disabled. Real product prices and purchase URLs must be entered by the host.
- Account preferences, a planner event overview, basic admin account/category/plan management and payment overview.
- Input validation, access checks, rate limits, loading/empty/error states and tests.

## Local setup

Requirements: Node.js 20.19+ or 22 LTS, npm, and MySQL 8 (or a functioning Docker installation).

```sh
npm ci
npm run setup:local
npm run db:up
npm run db:deploy
npm run db:seed
npm run dev
```

Open http://localhost:3000. `setup:local` creates an ignored `.env` with random secrets, preserves existing configuration, and uses the local Compose database on port 3307. If you already have MySQL, set `DATABASE_URL` in `.env` and skip `db:up`. Do not reuse Compose development passwords on a public server.

The seed creates categories, plans, themes and `/wedding/aman-priya`. Development-only accounts:

| Role | Email | Password |
| --- | --- | --- |
| Couple | aman.priya@giftsetu.com | Couple@123456 |
| Planner | planner@giftsetu.com | Planner@123456 |
| Admin | admin@giftsetu.com | Admin@123456 |

Demo seeding refuses to run with `NODE_ENV=production`. Never seed these known passwords into a public deployment. Stop local MySQL without deleting data with `npm run db:down`.

## Verification

```sh
npm test
npm run typecheck
npm run build
npm run test:integration
```

The ordinary test suite covers validation, URL safety, private event access cookies, quantity/status calculations, rate limiting and payment signatures. MySQL integration tests are opt-in and create/delete isolated fixtures; they check concurrent last-unit reservations, duplicate purchase confirmations and expiry. Run them only against a development database, with `DATABASE_URL` configured. They are skipped by `npm test` unless `RUN_DB_TESTS=1`.

Manual acceptance flow after seeding:

1. Register a new account, create a public event and add two gifts.
2. Open the shared link in a logged-out browser; filter gifts and reserve one.
3. Save the returned reservation code, purchase externally, then mark purchased using the code. Verify the host dashboard updates.
4. Submit an RSVP, an anonymous wish and a host thank-you reply.
5. Make the event private, confirm unauthorized API requests are blocked, then unlock using the code. Rotate the code and verify old cookies no longer work.
6. Use the seeded admin account to add a category and change plan limits. Confirm a normal user cannot access admin APIs.

## Optional integrations and scope

All external integrations are disabled by default. See `.env.example`. WhatsApp share links and QR codes do not require API credentials; automated WhatsApp delivery does. OpenAI falls back to curated recommendations and labels its provider. Cloudinary signing and Razorpay integration modules are present from the initial project.

**Paid subscriptions and live group-gifting checkout are not released in this MVP.** Paid plan buttons show “Coming soon”; the subscription API rejects unpaid activation. Existing payment modules require a separate provider sandbox, settlement, webhook, refund and concurrency review before enabling collection. Keep `FEATURE_RAZORPAY` and `FEATURE_GROUP_GIFTING` false. No live money was processed during development.

Remaining advanced scope: full multi-function invitation editing, full white-label planner branding, paid-plan entitlement enforcement and checkout, support tickets, automated thank-you generation, advanced analytics, notification scheduling, vendor marketplace and mobile app. The planner currently reuses the event dashboard. Product URLs are entered manually; the parser suggests a title from URL text and does not scrape or verify live store prices.

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for VPS/Nginx/PM2 setup, scheduled expiry, backup and restore instructions. The current implementation uses an in-process rate limiter; run one app instance until a shared limiter is configured. This repository is an MVP implementation, not a claim that the complete commercial roadmap has been production certified.

## Photo uploads

Event covers and wishlist gifts accept JPG, PNG and WebP files up to 5 MB. Authenticated uploads are decoded, resized and re-encoded as WebP without source metadata, then stored under `uploads/images/`. Keep this directory persistent and include it in backups; do not use ephemeral serverless disk for this configuration. Files are served using unguessable public URLs, so anyone with an image URL can view it, including images attached to private events. Removing a photo from a form detaches it; it does not delete the stored file. The image picker opens a modal with 12 bundled generic product illustrations, Google Images results, and device upload. Google search uses SerpApi and requires `SERPAPI_API_KEY` in `.env`; restart the server after configuring it. The key stays server-side. Search results remain in the modal, with a source link and selectable preview. Selecting a search result saves its original HTTPS image URL; remote hosts may remove images or block hotlinking, so upload a local copy when durability is needed. No live Google search was verified without a provider key. Library and uploads work without a search key.

### Direct guest-to-host UPI payments

In the event's **Wishlist → Guest payments**, the event owner can enable UPI and save their own UPI ID and account holder name. After reserving, guests can open **Pay with UPI**, scan the QR or launch their UPI app, and submit the 12-digit UTR. The amount is the reserved gift price multiplied by quantity; opening payment locks in the displayed recipient. No store order is placed.

Receipt is **manually verified**: the owner checks their bank/UPI app, then uses **Confirm received** or **Not received**. A guest-submitted reference never proves payment. Pending reports keep the gift reserved and block guest cancellation until reviewed. Confirmed payments fulfill that quantity using the existing purchased counter, preventing another guest from buying it. Rejected reports can be corrected within 24 hours. Duplicate references within an event are rejected. These direct transfers are separate from Razorpay/group contributions and subscription billing; automatic bank verification and refunds are not implemented. No live payment was tested.

Migration `0002_direct_upi` adds recipient settings and reservation payment tracking. Apply with `npm run db:deploy`, regenerate Prisma, and restart the app. Existing reservations remain valid. Integration tests cover stable amount/payee, pending holds, duplicate UTRs, review retries and disabled payments.

### Cashfree contributions to the platform merchant

Migration `0003_cashfree_contributions` adds event contribution orders. Guests can enter any amount and proceed to Cashfree hosted checkout, which offers UPI QR where supported. Successful payments are recorded only after a signed Cashfree webhook or a server-side order status check. These contributions settle to the single Cashfree merchant account configured by the platform; they do not purchase a wishlist item or transfer funds to the event host.

To enable sandbox: add `CASHFREE_APP_ID` and `CASHFREE_SECRET_KEY` to `.env`, keep `CASHFREE_ENVIRONMENT=sandbox`, set `FEATURE_CASHFREE=true`, and run `npm run db:deploy` and `npm run db:generate`. Configure Cashfree's webhook URL as `<public HTTPS origin>/api/cashfree/webhook` and whitelist the public domain for checkout. Use sandbox credentials for sandbox and production credentials only after merchant approval and settlement review. Confirm your Cashfree plan's charges before production use; a free static QR offering does not imply free dynamic checkout.
