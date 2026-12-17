# Verification — 29 November 2026

- `npm run typecheck`: passed.
- `npm test`: 22 tests passed; 3 MySQL integration tests skipped because a working database was unavailable.
- `npm run build`: final production build passed after copy and reservation-state adjustments.
- Browser: homepage and registration rendered; requesting the dashboard while logged out redirected to login; paid plan buttons were disabled and labelled “Coming soon”.
- HTTP smoke checks: homepage, registration and pricing returned 200; unauthenticated `/api/events` returned 401; `/api/health` and the public registry API returned 503 while MySQL was offline.
- Database-backed registration, host CRUD, guest reservation, RSVP and admin mutations could not be exercised end to end on this machine. The integration test fixtures and manual acceptance sequence are included in the repository.
- Docker CLI exists, but its daemon was unavailable and the installed Docker application could not start because its executable was missing. No MySQL service was available.
- No production deployment or external payment/notification was attempted. The temporary preview server was stopped after inspection.

## Database verification after Docker was started

- Local MySQL container started successfully and became healthy.
- `npm run db:deploy`: initial migration applied successfully.
- `npm run db:seed`: development demo accounts and registry loaded.
- `npm run test:integration`: all 3 MySQL tests passed (last-unit concurrency, duplicate purchase confirmation, expired reservation release).
- `/api/health`: HTTP 200, database connected.
- The local database blocker described above is resolved. Full browser acceptance of all host and guest flows remains separate from these database tests.

## Product image picker update

- Native dialog with 12 bundled product illustrations, Google Images results tab, device upload sidebar, selected-image preview and explicit confirmation/cancel.
- Removed external product search controls from the gift form.
- `npm test`: 38 passed; 3 opt-in database tests skipped.
- `npm run build`: passed.
- Google results are fetched server-side through SerpApi. No provider key is configured, so the live search remains blocked pending `SERPAPI_API_KEY`; provider response/error handling was tested using mocks.
- Browser verification was attempted, but local browser access was unavailable in this chat.

## Direct host UPI addition

- Local migration `0002_direct_upi` applied; Prisma generated.
- Production build passed with the new payment routes and UI.
- MySQL integration checks passed: all six reservation/payment scenarios, including pending expiry protection, concurrent confirmation, amount/payee snapshots, duplicate UTR rejection and correction after rejection.
- No real UPI transfer or bank verification was performed. Receipt requires the host's manual bank check; app launch depends on the guest's installed UPI application.
- Final ordinary suite: 45 passed; six database tests skipped there and passed separately with `npm run test:integration`.
- Local dev server restarted after migration. Health and homepage returned HTTP 200; malformed payment requests return HTTP 400.
