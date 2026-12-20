# StudyMap deployment

StudyMap is a static HTML/CSS/JavaScript application served by Vercel. There is
no front-end bundler or compile step. Vercel also deploys the Node.js handlers
under `api/`; the browser uses Firebase Authentication for sign-in and sends
cloud data requests through the Admin API. API reads try PocketBase first, then
Firestore and Supabase. Writes and transactions are never replayed to another
database after a PocketBase failure, preventing a successful write in one store
from being hidden by reads from another. Firebase remains the authentication
provider; Supabase realtime is used only for notifications.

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
`127.0.0.1:8090`; it must not serve the StudyMap website. Use exactly one
reverse proxy for this hostname: `Caddyfile` with Caddy or
`nginx-pocketbase.conf` with Nginx. Keep PocketBase bound to loopback with
`pocketbase.service`; do not expose port 8090 directly.

If an older VPS deployment still runs the StudyMap website, first confirm the
Vercel site is serving the app, then stop only its app service:

```sh
sudo systemctl disable --now studymap
```

The legacy `studymap.service` runs the Node app on port 3000, and
`nginx-studymap.conf` proxies the old VPS hostname to that port. Inspect the
active Nginx configuration before removing only the enabled site entry for
that old hostname; do not remove `nginx-pocketbase.conf`, the PocketBase
service, or anything under `/var/lib/pocketbase/pb_data`.

Check disk usage before cleaning up old app files:

```sh
sudo du -sh /opt/studymap /root/web-luyen-de /var/lib/pocketbase/pb_data 2>/dev/null
```

Only remove an old app checkout after confirming its exact path and that it
does not contain PocketBase data or files needed by another service. The
PocketBase database and uploads are stored under `/var/lib/pocketbase/pb_data`
and must be retained.

On the VPS, verify both the local PocketBase service and the public reverse
proxy:

```sh
sudo systemctl status pocketbase --no-pager
curl -i http://127.0.0.1:8090/api/health
curl -i https://222.255.180.168.sslip.io/api/health
```

Both health requests must return HTTP 200. The public `/_/` path should show
the PocketBase admin UI. If the public hostname serves the StudyMap page or
returns 404 for `/api/health`, check the Caddy route and remove or disable any
other proxy route for this hostname before configuring Vercel.

Import `pb_schema.json` from PocketBase Admin UI → Settings → Import
collections. PocketBase runs outside Vercel, so pushing a hook change does not
update the running server. After each hook change, pull the repository and
install the hook from the deployed checkout:

```sh
cd /opt/studymap
git pull --ff-only origin main
sudo bash scripts/install-pocketbase-hook.sh
```

The script only copies `pb_hooks/studymap.pb.js` to
`/var/lib/pocketbase/pb_hooks/`, restarts the `pocketbase` service, and checks
that `/api/studymap/store` returns HTTP 401 without authentication. A 401 is
expected because the route requires superuser authentication; a 404 means
PocketBase did not load the hook. This script does not stop the old StudyMap
web service or modify PocketBase data.

Keep collection API rules locked; the Vercel server uses the PocketBase
superuser credentials and the browser must never receive them.

**Storage flow:** StudyMap API database operations use PocketBase first,
Firestore second, and Supabase third. Connection, quota, timeout, authorization,
and server failures advance to the next backend; validation errors and
transaction conflicts do not. Firebase Authentication remains the sign-in and
token-verification service. Firestore fallback requires the Firebase Admin
service account; Supabase fallback requires its server secret.

PocketBase's document adapter stores app records in the `study_documents`
collection and uses `pb_hooks/studymap.pb.js` for atomic transactions. Import
`pb_schema.json`, install the hook on the VPS, then restart PocketBase before
deploying the API. A healthy `/api/health` response alone does not verify that
the collection and hook are installed. Existing Firestore data is not
automatically copied to PocketBase; migrate and verify existing records before
using PocketBase as the primary source, because a successful read of a missing
PocketBase document does not trigger the outage fallback.

The StudyMap `pocketbase-status` API check also verifies superuser
authentication, the required `study_documents` fields, and the
`/api/studymap/store` hook. It reports `healthy: true` when the PocketBase
service responds, but `storeReady: false` and `enabled: false` until the
collection and hook are available. The custom store route must return
`401 Unauthorized` to an unauthenticated POST; a `404` means the hook is not
registered or the request is reaching a different PocketBase instance.

### Migrating existing Firestore documents to PocketBase

The production API uses PocketBase first, but a successful PocketBase read of a
missing document does not fall back to Firestore. Existing Firestore documents
therefore need an explicit migration before they appear in public feedback,
the current leaderboard, or account history.

Run the migration from a trusted machine with Node.js 22 and project
dependencies installed. Set `FIREBASE_SERVICE_ACCOUNT` or
`FIREBASE_SERVICE_ACCOUNT_BASE64`, plus `POCKETBASE_ADMIN_EMAIL` and
`POCKETBASE_ADMIN_PASSWORD`, in that machine's environment; never put these
credentials in source control or send them in chat. `POCKETBASE_URL` is
optional and defaults to the production PocketBase URL.

Start with a read-only dry run:

```sh
npm run migrate:firestore:pocketbase
```

Review the counts, then run with `--apply` to import documents:

```sh
npm run migrate:firestore:pocketbase -- --apply
```

The migration walks top-level Firestore collections and nested subcollections,
validates serialized document paths and values, and verifies each newly written
document. It creates only documents missing in PocketBase; existing PocketBase
documents are never overwritten, so newer PocketBase data wins. The operation
is idempotent and can be re-run to catch writes made to Firestore while it was
acting as an outage fallback. Stop account mutations during the migration when
possible, keep the Firestore backup intact, and review any unsupported value
or path errors reported by dry-run before applying. This does not migrate
Firebase Authentication users or Supabase-only relational tables.

Configure these Vercel Production variables:

| Variable | Value |
| --- | --- |
| `POCKETBASE_URL` | `https://222.255.180.168.sslip.io` |
| `POCKETBASE_ADMIN_EMAIL` | Email of a dedicated PocketBase superuser |
| `POCKETBASE_ADMIN_PASSWORD` | Strong password for that superuser |

`POCKETBASE_URL` may be omitted when using the checked-in default. Keep exactly
one of `FIREBASE_SERVICE_ACCOUNT` or `FIREBASE_SERVICE_ACCOUNT_BASE64` set for
Firebase token verification and the Firestore fallback. Also set
`SUPABASE_URL` to the HTTPS project URL and `SUPABASE_SECRET_KEY` to a
server-only secret (or legacy service-role key). Run the current
`supabase-schema.sql` in the SQL Editor for the locked `study_documents` table
and atomic commit RPC used by tier three. `POCKETBASE_PRIMARY_READY` is no
longer required.

These are server-only secrets. Do not put credentials in `VITE_` variables.
This project has no Vite build, so Vite-prefixed variables are not injected
into the static browser code; the API-side default URL is already the VPS URL.
Do not add `VITE_POCKETBASE_URL`.

Keep the Supabase server variables for tier-three failover. The existing
Supabase browser config is used only for realtime change notifications; browser
reads and writes still go through the API and follow the backend order above.
Do not remove the Firebase browser config or service-account variable: Firebase
Authentication remains the sign-in mechanism.

Public leaderboard, feedback, and poll data are read through the server API.
Supabase realtime channels only trigger refreshes and are not an alternate data
read path. The browser refreshes the leaderboard every two minutes as a
recovery check. If `/api/study` returns a Vercel
`FUNCTION_INVOCATION_FAILED` page, check the Vercel Function Logs, verify the
project uses Node.js 22, and confirm the PocketBase, Firebase Admin, and
Supabase Production variables above are set before redeploying.

The public StudyMap feedback poll appears on the home page; optional lesson
polls appear after a curriculum lesson or practice test. Votes and feedback
are submitted through the server API and use the PB, Firestore, then Supabase
failover order. Each submitted ballot is a vote,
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
When all three backends are unavailable, purchases are not queued or reported
as successful: the server rejects the transaction and the user must retry after service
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
and gem balance in one server transaction. The sale counter is closed until
the player opens it; it lists pets, growing crops, and harvested produce. Newly
hatched pets roam the pasture alongside the farm animals. Farm animals
reproduce automatically after a matching pair reaches the age, care, and
breeding-cycle requirements; players only need to feed animals and collect
products. The server checks and records automatic breeding in a database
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

The third-tier document adapter uses the private `study_documents` table, not
the domain-specific Supabase tables below. It does not automatically copy
documents from PocketBase or Firestore. Seed and verify historical documents
before relying on Supabase to recover them after both earlier stores fail.

The Supabase publishable key in `firebase-config.js` is public by design and is
used only for read-only realtime notifications. The generic document adapter
uses the server-only secret key. Firebase credentials remain required for
Authentication and Firestore fallback. Domain-specific Supabase tables and
their existing RPCs are separate from `study_documents`; they do not populate
the generic third-tier store automatically.

### Preparing account-state backfill

For the separate Supabase account-snapshot tables, use
`npm run backfill:supabase:accounts` from a
trusted machine with `FIREBASE_SERVICE_ACCOUNT` (or its Base64 variant) and
the server-only Supabase variables configured. The command defaults to a
read-only dry run; add `-- --apply` to write the profile and farm snapshots.
It preserves any existing Supabase rows and prints counts only, not account
identifiers. This account-snapshot backfill does not seed the generic
`study_documents` table or migrate reward-claim, weekly-claim, rate-limit, or
limited-stock ledgers. Run it while Firestore is
available and account mutations are paused; otherwise a transaction during
the export can make the imported profile and farm snapshots inconsistent.

## Weekly leaderboard rewards

The weekly board counts only points earned from server-validated learning
rewards during the current UTC week (Monday through Sunday, closing at 07:00
Monday Vietnam time). After that week ends, each grade's Top 1 can claim one
Transcendent seed and special egg; rank 2 can claim one Prismatic seed and a
high-tier egg, while rank 3 can claim one Divine seed. Top 1 may also receive
the rotating mystery pet, depending on collection space and remaining seasonal availability. The
exclusive Long Van companion is part of that rotation and seasonal issuance is
capped at 30 accounts; it cannot be purchased or claimed through the regular
shop. Holding Top 1 in the same grade for three consecutive completed weeks
unlocks the profile's animated rainbow frame. Awards are not sent automatically:
eligible students sign in and use the weekly "Nhận quà" button, which displays
the awarded items and a brief celebration after the server records the claim.
Claims, pet limits, and frame unlocks are verified and recorded by the server
API, and seed/egg rewards are credited to the player's farm inventory. A full
seed or egg inventory must be cleared before the claim can complete.

Multi-harvest crops continue producing after each two-fruit cycle. Regrowth
takes four minutes and still requires watering; crop sale values remain low
while seed purchase prices scale up by rarity. One-time crops still disappear
after their single harvest.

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
`FIREBASE_SERVICE_ACCOUNT_BASE64`), `POCKETBASE_ADMIN_EMAIL`,
`POCKETBASE_ADMIN_PASSWORD`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`,
`GROQ_API_KEY_1`, and the optional provider credentials described below. Then restart with
`sudo systemctl restart studymap`. Never copy secrets from a developer machine
or commit them to the repository. Without the Firebase Admin service account,
the site can serve static learning content, but authenticated API actions and
Firestore failover will not work.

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
