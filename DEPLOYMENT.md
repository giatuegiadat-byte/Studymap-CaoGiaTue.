# StudyMap deployment

StudyMap is a static HTML/CSS/JavaScript application served by Vercel. There is
no front-end bundler or compile step. Vercel also deploys the Node.js handlers
under `api/`; the browser uses Firebase Authentication for sign-in and sends
cloud data requests through the Admin API. Existing public shared-data flows
use Supabase first where configured, with Firebase server-side fallback; some
account snapshots are mirrored to PocketBase.

## Firebase setup

The browser Firebase configuration is in `firebase-config.js`. Firebase Web
configuration (including `apiKey`) is public by design; do not put a Firebase
service-account private key in that file or in any other browser asset.

1. In Firebase Console, enable **Authentication → Sign-in method → Google** and
   **Email/Password → Email link (passwordless sign-in)**. StudyMap offers email
   link sign-in as a fallback when a Google sign-in flow is unavailable. Email
   users must open the verification link. If Google requires parental
   verification for a child, a parent/guardian must still complete that process;
   email sign-in is not a way to bypass age requirements or consent.
2. Under **Authentication → Settings → Authorized domains**, add the Vercel
   production hostname and every custom domain used by the app. Add preview
   hostnames only if Google Sign-In is needed on preview deployments. Keep the
   project's `*.firebaseapp.com` auth domain configured in `firebase-config.js`.
3. Make sure the production hostname is in **Authentication → Settings →
   Authorized domains** for email-link redirects. Keep Firebase Authentication
   and Firestore authorized domains aligned with Vercel production and any
   custom domains. No reCAPTCHA App Check site key is required for the current
   poll flow.
4. Create a Firebase service account with access to the Firestore database in
   project `studymap-caogiatue-160413`. Set these Vercel Production variables:
   - `FIREBASE_SERVICE_ACCOUNT`: the complete service-account JSON; or
   - `FIREBASE_SERVICE_ACCOUNT_BASE64`: the UTF-8 JSON encoded as Base64.
   Configure exactly one of these service-account variables. The API also
   accepts `FIREBASE_PROJECT_ID`, which is optional but, when set, must equal
   `studymap-caogiatue-160413`. If the service-account JSON contains escaped
   `\n` sequences in `private_key`, the API converts them to PEM newlines.
   Never commit the service-account JSON or its private key.
5. Keep `firestore.rules` deployed for the server-side Firebase fallback and
   authenticated transactions. Browser clients no longer load the Firestore
   Web SDK or read Firestore directly. Publish rules after every change with
   `firebase deploy --only firestore:rules`.
   Deploy the Firestore composite index for weekly rankings with
   `firebase deploy --only firestore:rules,firestore:indexes`. Weekly rankings
   sort by points descending; when points are equal, the earlier verified
   correct-answer timestamp (`updatedAt`) ranks first.

Firebase Authentication remains required for sign-in and server-side token
verification. When the Vercel Admin variables are missing, the
site still serves and keeps local learning data; cross-account rankings,
shared polls, server-checked store transactions, and farm synchronization
report that the server is unavailable instead of treating a failed request as
a successful cloud write.

## PocketBase VPS and Vercel

The intended topology is: the StudyMap site and API run on Vercel, while the
VPS runs only PocketBase. The PocketBase hostname must route to PocketBase on
`127.0.0.1:8090`; it must not serve the StudyMap website. Deploy
`nginx-pocketbase.conf` as the active Nginx site for
`222.255.180.168.sslip.io`, and disable any competing Nginx site for that same
hostname. The certificate files referenced by the config must exist before
reloading Nginx. Keep PocketBase bound to loopback with `pocketbase.service`;
do not expose port 8090 directly to the internet.

On the VPS, verify both the local PocketBase service and the public reverse
proxy:

```sh
sudo systemctl status pocketbase --no-pager
curl -i http://127.0.0.1:8090/api/health
curl -i https://222.255.180.168.sslip.io/api/health
```

Both health requests must return HTTP 200. The public `/_/` path should show
the PocketBase admin UI. If the public hostname serves the StudyMap page or
returns 404 for `/api/health`, fix the Nginx virtual-host conflict before
configuring Vercel.

Import `pb_schema.json` from PocketBase Admin UI → Settings → Import
collections. Keep collection API rules locked; the Vercel server uses the
PocketBase superuser credentials and the browser must never receive them.

**Important migration status:** `api/study.js` still performs account,
rewards, farm, and poll transactions through Firebase/Firestore. Existing
PocketBase functions mirror selected data and do not implement all these
transactions in PocketBase. The health check only determines whether
PocketBase is reachable; it does not migrate or make it authoritative. Do not
expect changing Vercel variables alone to move all app data, and do not run
production writes to both databases as if they were synchronized. A complete
PocketBase-primary rollout requires migrating every transaction and its
idempotency/rate-limit logic before switching the source of truth.

For the current Firestore-backed deployment, keep exactly one of
`FIREBASE_SERVICE_ACCOUNT` or `FIREBASE_SERVICE_ACCOUNT_BASE64` configured on
Vercel. The app/API continues to need this credential for authentication
verification and current data transactions.

After the PocketBase transaction migration is deployed, configure these
Vercel Production variables:

| Variable | Value |
| --- | --- |
| `POCKETBASE_URL` | `https://222.255.180.168.sslip.io` |
| `POCKETBASE_ADMIN_EMAIL` | Email of a dedicated PocketBase superuser |
| `POCKETBASE_ADMIN_PASSWORD` | Strong password for that superuser |

These are server-only secrets. Do not put credentials in `VITE_` variables.
This project has no Vite build, so Vite-prefixed variables are not injected
into the static browser code; the API-side default URL is already the VPS URL.
`VITE_POCKETBASE_URL` is accepted as a server-side URL compatibility fallback,
but prefer `POCKETBASE_URL`.

To keep PocketBase as the only shared-data source after that migration, remove
`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` from
Vercel and remove `window.studyMapSupabaseConfig` from `firebase-config.js`.
Do not remove the Firebase browser config or Firebase service-account variable:
Firebase Authentication remains the sign-in mechanism unless authentication
is migrated separately.

Public leaderboard, feedback, and poll reads use Supabase realtime and the
StudyMap API; the browser no longer creates Firestore listeners. The Vercel API
remains required for authenticated score/reward and leaderboard writes. When
the requested weekly leaderboard already has Supabase entries, the API serves
them directly without reading Firestore. The browser refreshes the leaderboard
every two minutes as a realtime recovery check. If `/api/study` returns a Vercel
`FUNCTION_INVOCATION_FAILED` page, check the Vercel Function Logs, verify the
project uses Node.js 22, and confirm the Firebase Admin environment variables
above are set for the Production environment before redeploying.

The public StudyMap feedback poll appears on the home page; optional lesson
polls appear after a curriculum lesson or practice test. Votes and feedback
are written to Supabase first, with Firebase fallback for definitive
pre-commit failures. Public lists and poll totals use Supabase first; the API
can read and import legacy Firestore rows when needed. Each submitted ballot is a vote,
and a ballot may include multiple choices. Retries reuse an idempotency ID so a
network timeout cannot count the same submission twice. Anonymous users cannot
submit polls; users must sign in with Google or a verified email link to
contribute. Each account is limited to 50 poll submissions per rolling 24-hour
window to protect the service from rapid automated activity. If the API is
unavailable, pending votes and feedback are kept on that browser and retried
periodically after sign-in; pending poll votes are not shared until the API
accepts them. Pending local votes are shown separately and never added to the
shared totals or percentages, so one device's unsynced ballots cannot make its
statistics differ from the server-confirmed results shown to other devices.
When Firestore is over quota, purchases are not queued or reported as successful:
the server rejects the transaction and the user must retry after service
recovers. Purchase transactions avoid unrelated leaderboard writes, and API
actions that read their own profile inside a transaction skip a redundant
pre-transaction profile read. On wider screens, the ballot and feedback form sit
side by side above the poll statistics; narrow screens stack them for easier
touch use. Feedback text and display names are checked in the browser and
again by the Admin API; direct browser writes to `studyFeedback` are denied by
Security Rules, and public lists filter inappropriate legacy entries.
The leaderboard keeps the top-three podium visible and places remaining ranks
in a scrollable, collapsible list.

Farm actions, including egg incubation, collecting pets, and selling farm
assets, are server-managed. Each incubation batch can use one to three eggs,
including a mix of egg types; the batch hatches at the longest selected egg
type's hatch time. The server stores each egg type and its corresponding hatch
result with the shared deadline in the farm document, so the batch continues
while the player is away. Farm pets, standing crops, and harvested produce show
fixed appraisal prices; the API determines the sale value and updates the farm
and gem balance in one Firestore transaction. The sale counter is closed until
the player opens it; it lists pets, growing crops, and harvested produce. Newly
hatched pets roam the pasture alongside the farm animals. Farm animals
reproduce automatically after a matching pair reaches the age, care, and
breeding-cycle requirements; players only need to feed animals and collect
products. The server checks and records automatic breeding in a Firestore
transaction, and the farm page refreshes periodically while open. Publish the
updated Firestore rules so browser clients cannot forge farm, incubation,
breeding, or sale state.

The browser Firebase config currently targets project
`studymap-caogiatue-160413` (matching its auth domain and the deployed app).
The checked-in `firebase.json` and `.firebaserc` target the configured Firebase
project and rules file for the deployment command above.
Do not change only `projectId` to `studymap-caogiatue`: if migrating projects,
update the full Firebase Web config, Google authorized domains, Firestore
database/rules, and Vercel Admin service-account environment variables together.

## Supabase migration foundation

The Supabase schema migration is in `supabase-schema.sql`. Run the current full
file in the Supabase SQL Editor before enabling API traffic to Supabase. It is
idempotent and can be safely re-run after schema changes. It creates the
shared poll totals/vote ledger, public feedback, leaderboard mirror, profile
and farm state tables, and an idempotency ledger for future commerce migration.
The SQL functions reject unauthenticated direct execution; all Supabase access
must remain on the server.

For Vercel, keep Firebase Admin configured for authentication and fallback, and
add these server-only Production environment variables:

- `SUPABASE_URL`: the project's HTTPS URL.
- `SUPABASE_SECRET_KEY`: the project's secret key (or legacy `service_role`
  key). Never use a secret/service-role key in browser assets, chat, source
  control, or build-time public variables.

Set `SUPABASE_URL` to the exact Project URL shown in Supabase settings, with no
`/rest/v1` suffix or other path. The API validates this format and includes the
underlying network error code in server logs when a connection cannot be made.
After changing Vercel environment variables, redeploy so the Production
function receives the updated values. `/api/study` allows up to 60 seconds for
requests; this helps slow upstream calls but does not bypass Firestore quotas.

Friends and private chat are stored only in Supabase tables created by the
current `supabase-schema.sql`. Run the full schema again before deploying this
feature. User search matches the exact moderated display name and returns only
the public profile ID, display name, and grade; it never exposes Firebase UIDs
or email addresses. Friend requests must be accepted before messaging, and
blocking disables the relationship. Chat messages are checked by the server's
AI moderation providers before storage; if moderation is unavailable or rejects
a message, it is not saved. Rate limits and membership checks are enforced in
the database RPC. Reports are stored in the private `study_message_reports`
table for administrator review; no chat table is readable by browser clients.

The public feedback list is loaded through `/api/study`, which merges the latest
100 moderated entries from Supabase and legacy Firestore by stable ID. This is
important after enabling Supabase: existing Firestore feedback must remain
visible while the API imports it into Supabase. The browser does not read only
the Supabase table directly.

The Supabase publishable key in `firebase-config.js` is public by design and is
used only for read-only realtime subscriptions; it is not a secret. The API
adapter itself uses the server-only secret key. Do not remove Firebase
credentials: Firebase Authentication is still used to verify Google sign-in.
Poll totals/votes, public feedback, and
leaderboard reads/mirrors use Supabase as the primary store. The browser
supplements partial public feedback and leaderboard results with legacy
Firestore rows that are not yet in Supabase; Supabase wins when the same
feedback or leaderboard member exists in both. The browser listens to both
stores while legacy rows are needed. Poll totals use Firestore only when the
requested Supabase stats row is absent. The server API also falls back to
Firebase if a Supabase read fails.
The Supabase schema does not automatically migrate historical Firestore data,
so import legacy entries before expecting Supabase-only results.
Profile, gem, shop, reward, and farm transactions are still Firebase-backed.
After successful account operations, the API best-effort mirrors the latest
profile and farm snapshots to Supabase. It orders those snapshots by Firestore
document update time so a delayed older mirror cannot overwrite a newer one.
If Firestore is over quota, profile and farm reads may return the latest
available Supabase snapshot with an explicit read-only marker; the browser
warns the user and blocks account mutations while in this mode. This is a
stale-capable recovery view, not transaction failover. The Supabase schema
alone does not migrate historical Firestore data. The backfill includes the
Firestore document update-time revision, and the mirror RPC rejects snapshots
older than the latest mirrored revision. Purchases, rewards, and farm
actions remain Firebase-backed until their idempotency, claim, rate-limit, and
limited-stock ledgers are migrated together and reconciled.

The schema includes `studymap_commit_account_state`, an atomic compare-and-set
RPC with a per-user lock, revision checks, and an idempotency ledger. The API
also uses the server-only `studymap_mirror_account_snapshot` RPC to apply
versioned read-recovery snapshots. Re-run the full schema before deploying
these snapshot changes. Until all mutation handlers and their related ledgers
are migrated and reconciled, Firebase remains authoritative for profiles,
gems, rewards, and farm state. An ambiguous Supabase write must not be retried
as a Firebase transaction because the first write may already have committed.

### Preparing account-state backfill

Before any economic transaction is moved to Supabase, run the current
`supabase-schema.sql`, then use `npm run backfill:supabase:accounts` from a
trusted machine with `FIREBASE_SERVICE_ACCOUNT` (or its Base64 variant) and
the server-only Supabase variables configured. The command defaults to a
read-only dry run; add `-- --apply` to write the profile and farm snapshots.
It preserves any existing Supabase rows and prints counts only, not account
identifiers. The snapshot mirror and read-only recovery path are enabled only
after the schema is applied and Supabase server credentials are configured.
The backfill does not migrate reward-claim, weekly-claim, rate-limit, or
limited-stock ledgers. Keep economic actions
Firebase-backed until those ledgers and all related mutations are migrated
together and the imported state has been verified. Run it while Firestore is
available and account mutations are paused; otherwise a transaction during
the export can make the imported profile and farm snapshots inconsistent.

## Weekly leaderboard rewards

The weekly board counts only points earned from server-validated learning
rewards during the current UTC week (Monday through Sunday). After that week
ends, each grade's Top 1 can claim one rare seed; ranks 2 and 3 can claim one
common seed. Top 1 also receives the exclusive Long Van companion when claiming
the weekly reward, while seasonal issuance is capped at 30 accounts. It cannot
be purchased or claimed through the regular shop. Holding Top 1 in the same
grade for three consecutive completed weeks unlocks the profile's animated
rainbow frame. Claims, pet limits, and frame unlocks are verified and recorded
by the Firebase Admin API, and seed rewards are credited to the player's farm
inventory.

## Vercel and local checks

Use the repository root as the Vercel project root and configure Node.js 22.x
for the project. `firebase-admin` 14 requires Node.js 22 or newer. Vercel
serves `index.html` and the existing asset files directly, and discovers the
handlers in `api/`.
Install dependencies and run the syntax check with:

```sh
npm install
npm run check
npm run check:deploy
```

The project currently uses Firebase Admin 13.x and Node.js 22.x. For a manual
Vercel deployment, select the project folder that contains
`index.html`, `farm-catalog.js`, `package.json`, `vercel.json`, and the `api/`
directory. Do not upload only `index.html` or use a nested folder as the project
root. `npm run check:deploy` verifies the required files and local scripts
before deployment. After deployment, `/farm-catalog.js` should return
JavaScript (HTTP 200), not a Vercel 404 page.

### Self-hosting on Ubuntu with Express

The Express adapter serves the static site and maps `/api/study` and
`/api/score-pronunciation` to their existing handlers. Use Node.js 22 and
exclude `node_modules`, `.git`, and all `.env*` files when copying the project.
On the server, install dependencies with `npm ci`; start manually with
`npm start`, or install the included `studymap.service` as a systemd unit:

```sh
sudo cp studymap.service /etc/systemd/system/studymap.service
sudo install -d -m 0750 /etc/studymap
sudo systemctl daemon-reload
sudo systemctl enable --now studymap
sudo systemctl status studymap
```

The service runs as `www-data`, reads the deployment tree through a read-only
bind mount, and listens on port 3000. Put it behind a TLS-enabled reverse proxy
for public production use; do not expose the Node process directly where a
proxy is available. If backend credentials are needed, create
`/etc/studymap/studymap.env` as `root:root` with mode `0600` and add server-only
variables such as `FIREBASE_SERVICE_ACCOUNT` (or
`FIREBASE_SERVICE_ACCOUNT_BASE64`), `GROQ_API_KEY_1`, and the optional provider
credentials described below. Then restart with
`sudo systemctl restart studymap`. Never copy secrets from a developer machine
or commit them to the repository. Without the Firebase Admin service account,
the site can serve static learning content, but Firebase-backed API actions will
not work.

For the free IP-derived hostname used for the current VPS,
`studymapcaogiatue.222.255.180.168.sslip.io`, install Nginx and Certbot, install
`nginx-studymap.conf` in `/etc/nginx/sites-available/studymap`, enable the site,
and issue a Let's Encrypt certificate:

```sh
sudo apt-get install nginx certbot python3-certbot-nginx
sudo install -m 0644 /root/web-luyen-de/nginx-studymap.conf /etc/nginx/sites-available/studymap
sudo ln -s /etc/nginx/sites-available/studymap /etc/nginx/sites-enabled/studymap
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d studymapcaogiatue.222.255.180.168.sslip.io
```

Allow inbound TCP ports 80 and 443 in the VPS provider firewall. Keep the
Express service bound to localhost; serve the public site through Nginx only.
Add `studymapcaogiatue.222.255.180.168.sslip.io` in Firebase Console under
Authentication → Settings → Authorized domains, and add it as an authorized
JavaScript origin for the Firebase Google OAuth web client if that client
requires explicit origins. The IP-derived hostname is suitable for testing;
use a registered domain for a stable production hostname.

Configure these Vercel Production environment variables for the AI providers:

1. `GROQ_API_KEY_1` and `GROQ_API_KEY_2` are separate server-side Groq keys.
   Create keys at <https://console.groq.com/keys>. Text moderation uses exactly
   one Groq key per request, randomly choosing the initial key with equal
   probability on each serverless instance and alternating on warm instances.
   On provider failure it tries the other key, then Cloudflare. It never fans
   out to multiple AI providers and does not use Gemini for comment moderation.
   The old `GROQ_API_KEY` remains a compatibility fallback when neither
   numbered key is configured.
2. `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` enable Cloudflare Workers
   AI. Moderation and transcript scoring use `@cf/qwen/qwen3.8-27b`, while
   speech transcription uses `@cf/openai/whisper-large-v3-turbo`. Create an API
   token with permission to run Workers AI models. Keep the token server-side
   in Vercel; never add it to browser JavaScript or commit it to the repository.
   See the [Workers AI model documentation](https://developers.cloudflare.com/workers-ai/models/qwen3.8-27b/).
3. Configure `GEMINI_API_KEY` for direct audio assessment. Optional numbered
   Gemini keys can be added for server-side key fallback. Add only keys created
   in Google AI Studio. Speaking must first authenticate a Firebase ID token;
   the audio is limited to 2.8 MiB of valid WAV data and each user is limited to five
   scoring requests per minute. Gemini is always tried first for audio. Only
   if it fails or reaches quota does the API call Groq Whisper (choosing the
   first of `GROQ_API_KEY_1` and `GROQ_API_KEY_2` evenly, then trying the other
   key on failure), and then Cloudflare Whisper.

When a transcript is available, Groq text scoring is attempted with balanced
starting-key selection, followed by Cloudflare Qwen. Transcript-only responses
keep the same JSON fields as audio responses, but set `pronunciation`,
`clarity`, and `rhythm` to `null`; `assessmentMode: "transcript"` and
`grammarScore` identify that the score is based on transcript accuracy/grammar,
not the audio. The UI explicitly labels this distinction. Gemini audio results
use `assessmentMode: "audio"` and retain numeric audio scores. If transcript
transcription or scoring also fails, the API reports an error instead of
inventing pronunciation scores.

Text moderation applies a backend profanity/teencode/obfuscation filter before
calling AI, uses a strict Vietnamese/English prompt, and fails closed if
Groq/Cloudflare are unavailable. Feedback is limited to 500 characters and
requires a signed-in user; moderation and Speaking requests are limited to five
calls per user per minute and 20 AI calls per client IP per minute using
Firestore-backed counters. IP extraction uses the Vercel `x-real-ip` header,
then the rightmost valid `x-forwarded-for` address, then the socket address.
Signed-in answer rewards require the submitted answer to match the server-owned
question bank; the client cannot claim a reward by choosing an event ID or
setting a `correct` flag. The regular and generated quiz banks are shared with
the server, and curriculum answers are checked by canonical exercise ID.
Answers are limited to 35 submissions per user per minute and 60 per client IP
per minute as anti-spam protection. There is no daily reward cap: every
server-verified correct answer submission earns 1 gem and 2 points, including
repeated answers to the same canonical question. A unique attempt ID makes
network retries idempotent without blocking new attempts; Firestore transactions
enforce deduplication and balance updates. The first verified correct answer of
the day also triggers the existing daily study/streak reward and farm seed,
replacing the former client-supplied lesson event ID. Answer milestones
(5/10/20/30 verified answers) and consecutive-day streak bonuses are calculated
by the server.
User-edited questions that are stored only in one browser are not eligible for
account rewards because the server cannot verify their answer key. This verifies
that a submitted response is correct, not that a human selected it: the current
static learning client still has answer keys for immediate local grading.
Preventing answer-scraping automation completely requires moving answer keys out
of all browser assets and serving per-user quiz attempts from the server.
Provider responses
are normalized to the same `{ allowed: boolean }` moderation result or the same
Speaking `result` JSON shape. Secret keys are read only by serverless functions
and never included in browser code, requests, or responses. Firebase Web
configuration is public by design; it is not an AI provider secret.

Publish Firestore Rules after deploying with `firebase deploy --only firestore:rules`.
Client writes to profiles, farms, scores, reward ledgers, feedback and rate-limit
records are denied; privileged updates use the Admin API. Learning streak/game
state and practice history are saved locally. Server reward balances and scores
change only after the API verifies an answer against its canonical question bank.
Existing private attempt records remain owner-readable but are no longer writable
from clients. Public
leaderboards, feedback and poll totals remain readable.

Vercel applies `nosniff`, frame denial, strict referrer policy, and a
Permissions-Policy allowing microphone access only to the same origin while
disabling camera and geolocation. After changing environment variables or
Firestore Rules, redeploy the Vercel app and publish the Rules respectively.
Run `npm run test:moderation`, `node --test tests/score-pronunciation.test.js`,
and `npm run check` to verify the API fallback, limits, and syntax locally.
