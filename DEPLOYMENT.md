# StudyMap deployment

StudyMap is a static HTML/CSS/JavaScript application served by Vercel. There is
no front-end bundler or compile step. Vercel also deploys the Node.js handlers
under `api/`; `api/study.js` uses Firebase Admin for authenticated rewards,
leaderboard writes, public lesson polls, limited items, and farm transactions.
The browser sends authenticated feedback through the Admin API and listens
for public feedback, leaderboard, and signed-in profile changes in real time.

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
5. Deploy `firestore.rules` to the same Firebase project. Public clients may
   read leaderboard and feedback entries; feedback creation and all profile,
   score, reward, and leaderboard writes go through the Admin API. Profile
   reads are limited to the owner. Publish rules after every change with
   `firebase deploy --only firestore:rules`.
   The leaderboard and feedback use Firestore `onSnapshot` listeners, so the
   deployed rules must allow public reads of `studyWeeklyLeaderboards` entries
   and `studyFeedback` documents for live updates to reach signed-out visitors.
   Poll totals also use public read-only listeners on
   `studyPolls/{lessonId}/shards/{shardId}`; the rules above include this path.

The existing Firebase browser configuration and existing user/attempt
permissions remain in place. When the Vercel Admin variables are missing, the
site still serves and keeps local learning data; cross-account rankings,
shared polls, server-checked store transactions, and farm synchronization
report that the server is unavailable instead of treating a failed request as
a successful cloud write.

Public leaderboard reads and feedback-list reads use the Firebase Web SDK
directly so they can subscribe to Firestore changes without depending on the
Vercel API. The Vercel API remains required for authenticated score/reward and
leaderboard writes. If `/api/study` returns a Vercel
`FUNCTION_INVOCATION_FAILED` page, check the Vercel Function Logs, verify the
project uses Node.js 22, and confirm the Firebase Admin environment variables
above are set for the Production environment before redeploying.

The public StudyMap feedback poll appears on the home page; optional lesson
polls appear after a curriculum lesson or practice test. Signed-in learning
rewards, votes, and learning feedback are recorded in Firestore; leaderboard,
feedback lists, and poll totals update from Firestore changes without periodic
API polling. Each
poll vote is protected by a transaction and written to one of 32 counter
shards, avoiding a single shared-counter write bottleneck. Votes are
deduplicated by Firebase UID. Anonymous users cannot submit polls; users must
sign in with Google or a verified email link to contribute. Each account is
limited to 50 poll submissions per rolling 24-hour window to protect the service
from rapid automated activity. If the API is unavailable, a pending vote is
kept on that browser and retried after sign-in or when the poll loads again; it
is not shown as a shared vote until the API accepts it. On
wider screens, the ballot and feedback form sit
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

Configure these Vercel Production environment variables for the AI providers:

1. `GROQ_API_KEY_1` and `GROQ_API_KEY_2` are separate server-side Groq keys.
   Create keys at <https://console.groq.com/keys>. Moderation starts with one
   key and alternates the starting key between requests; if it fails or is
   rate-limited, it tries the other key before Cloudflare. The old
   `GROQ_API_KEY` remains a compatibility fallback when neither numbered key
   is configured. Use a separate Groq account for independent account quota;
   adding a character to an existing key makes it invalid.
2. `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` enable Cloudflare Workers
   AI. Moderation and transcript scoring use `@cf/qwen/qwen3.8-27b`, while
   speech transcription uses `@cf/openai/whisper-large-v3-turbo`. Create an API
   token with permission to run Workers AI models. Keep the token server-side
   in Vercel; never add it to browser JavaScript or commit it to the repository.
   See the [Workers AI model documentation](https://developers.cloudflare.com/workers-ai/models/qwen3.8-27b/).
3. If both Groq moderation keys and Cloudflare are unavailable, Gemini remains
   the final moderation fallback. It tries `GEMINI_MODERATION_API_KEY` first,
   then `GEMINI_API_KEY` followed by `GEMINI_API_KEY_2` through
   `GEMINI_API_KEY_5`. Only `GEMINI_API_KEY` is required for speech scoring;
   the other keys are optional fallbacks. Add only keys configured in Google
   AI Studio. Speech-scoring requests rotate their starting Gemini key on each
   warm serverless instance and try other keys/models after quota or service
   errors.
   Providers are a failover chain, not a voting system: the first valid
   moderation decision is used, and later providers are called only if earlier
   providers fail or return unusable data. Unauthenticated local profile saves
   use the browser's local filter and do not call AI. The server applies a
   fast profanity/obfuscation filter before contacting any AI provider.

Gemini remains the primary provider for assessing speaking audio directly.
If it cannot return a valid audio assessment, the server tries Groq Whisper
with `GROQ_API_KEY_1`, then `GROQ_API_KEY_2`, and then Cloudflare Whisper.
When a transcript is available, Groq text scoring is attempted with balanced
starting-key selection, followed by Cloudflare Qwen. Transcript-only responses
keep the same JSON fields as audio responses, but set `pronunciation`,
`clarity`, and `rhythm` to `null`; `assessmentMode: "transcript"` and
`grammarScore` identify that the score is based on transcript accuracy/grammar,
not the audio. The UI explicitly labels this distinction. Gemini audio results
use `assessmentMode: "audio"` and retain numeric audio scores. If transcript
transcription or scoring also fails, the API reports an error instead of
inventing pronunciation scores.

The profile-name and public-feedback moderation prompt supports Vietnamese
and English (including mixed-language content) at every provider tier. API
tokens are read only from server environment variables and are never included
in browser requests or JSON responses.

The Cloudflare tier is optional until both Cloudflare variables are configured.
The moderation chain fails closed with a retry message if every configured
provider is unavailable; new profiles use a generic public name until their
name can be checked.
After a moderation key receives HTTP 429, that key is skipped for up to one minute
on the same warm serverless instance to avoid repeating requests that cannot
succeed. This cooldown is best-effort and is not shared across instances.
After changing Vercel environment variables, create a new deployment so the
serverless functions receive the updated values; pushing a commit to the
connected production branch also triggers a deployment. Multiple
keys from the same Google Cloud project may share quota and will not necessarily
increase throughput. Run `npm run test:gemini` to test the Gemini key fallback
logic without making real API calls.
