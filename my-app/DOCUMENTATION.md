# CodeBattle — 45-Day DSA Mastery Challenge Documentation

This document details the architecture, engineering decisions, user flows, API contracts, and every database table powering the **CodeBattle 45-Day DSA Mastery Challenge**.

---

## 1. System Architecture & User Flow

```mermaid
flowchart LR
    Hero["/ (Hero Arena)"] -->|"Click Log In"| Gate["/login (Extension Install Gate)"]
    Gate -->|"Click Proceed"| Login["/login (Auth Form)"]
    Login -->|"Better Auth Session"| Dash["/dashboard (Hub + Today's 3 DSA)"]
    Dash -->|"Open Workspace"| Arena["/dashboard/arena (Theory + DSA | Anti-Paste Q&A)"]
    Dash -->|"Open Standings"| Board["/dashboard/leaderboard (Ranked Points & Streak)"]
    Arena -->|"Submit Core Answer"| Bedrock["POST /api/submissions/core -> Amazon Bedrock"]
    Arena -->|"Solve on LeetCode"| Ext["Chrome Extension -> POST /api/submissions/dsa"]
    Bedrock --> Scoring["syncUserPointsAndStreak() -> user table"]
    Ext --> Scoring
```

### Core Routes Built
| Route | Access | Purpose |
|---|---|---|
| `/` | Public | Redesigned hero page with interactive multi-language live duel preview (`TypeScript`, `Rust`, `Python`, `Go`) |
| `/login` | Public (redirects if signed in) | Mandatory Chrome Extension installation instructions gate shown on every visit before revealing login form |
| `/signup` | Public (redirects if signed in) | User registration (email/password, username, OAuth) |
| `/dashboard` | Authenticated | Central hub: streak & points summary, links to Arena & Leaderboard, today's 3 DSA problems, and the 45-day lock grid |
| `/dashboard/arena` | Authenticated + Present-Day Locked | Split workspace: left side has today's theory + scrollable 3 DSA problems; right side has 3 copy/paste-blocked Core Q&A blocks |
| `/dashboard/leaderboard` | Authenticated | Live standings sorted by `totalPoints`, `currentStreak`, and `dsaPoints` |

---

## 2. Approaches Used & Why

### A. Excel-to-JSON-to-Prisma Seeding Pipeline
- **Files:** `prisma/data/curriculum.json`, `prisma/seed.ts`, `prisma7.config.ts`
- **How it works:** All 45 days (45 topics, 135 core questions × 7 keywords = 945 keywords, and 135 LeetCode DSA problems) were extracted from `45-Day DSA Mastery Challenge — Community Master Sheet.xlsx` into a version-controlled JSON artifact (`curriculum.json`). The idempotent Prisma seed script (`prisma/seed.ts`) upserts every `ChallengeDay`, `CoreQuestion`, and `DsaProblem` plus seeded test competitors for the pre-launch leaderboard.
- **Why this approach:**
  - **Zero runtime dependency on local Downloads:** Production deployments (Vercel, Docker, CI) do not have access to `/Users/.../Downloads/*.xlsx`. Bundling `curriculum.json` inside `prisma/data/` makes `npm run db:seed` portable and deterministic everywhere.
  - **Parenthesis-aware keyword parsing:** Keywords like `O(min(m, n)) space` contain commas inside parentheses. Splitting only on commas outside parentheses preserved the exact 7 keywords per question.
  - **Upsert idempotency:** Re-running `npm run db:seed` updates curriculum text or problem metadata without duplicating rows or wiping existing user submissions.

### B. Strict Present-Day Locking (`challenge-schedule.ts`)
- **File:** `src/lib/challenge-schedule.ts`
- **How it works:**
  - Computes the active challenge day (`1..45`) against `CHALLENGE_START_DATE` (default `2027-01-05`) anchored to **00:00 IST (`UTC+05:30`)**.
  - Before `2027-01-05`, **Test Mode** locks the platform strictly to **Day 1** (`activeDay = 1`) so flows can be tested without exposing future days.
  - `checkDayAccess(requestedDay)` allows access **only** when `requestedDay === activeDay`.
- **Why this approach:**
  - **Server-enforced, not UI-only:** Relying on disabled buttons in React is easily bypassed. Both `GET /api/daily?day=...`, `/dashboard/arena?day=...`, `POST /api/submissions/core`, and `POST /api/submissions/dsa` validate the day on the server and reject past or future days with `403 Forbidden`.
  - **Timezone consistency:** Anchoring day boundaries to IST midnight ensures all participants roll over simultaneously instead of shifting by browser timezone.

### C. Amazon Bedrock Core Evaluation + Keyword Fallback (`bedrock-evaluator.ts`)
- **File:** `src/lib/bedrock-evaluator.ts`
- **How it works:**
  - Uses `@aws-sdk/client-bedrock-runtime` (`BedrockRuntimeClient` + `ConverseCommand`) configured via `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, and `BEDROCK_MODEL_ID`.
  - Sends the question prompt, the student's answer, and the **7 hidden target keywords** with a structured JSON prompt (`scoreOutOf10`, `matchedKeywords`, `missingKeywords`, `feedback`).
  - Maps `scoreOutOf10` to `0..40` points (`maxPoints`).
  - When AWS credential placeholders are empty (or a Bedrock call fails), it falls back gracefully to a deterministic keyword-matching rubric mirroring the Excel sheet (`6-7` keywords → `9.5/10`, `4-5` → `7.8/10`, `2-3` → `5.8/10`, etc.).
- **Why this approach:**
  - **Keyword secrecy:** The 7 evaluation keywords are **never sent to the client before submission** (`GET /api/daily` strips them), preventing users from reading target keywords in DevTools.
  - **Bedrock `ConverseCommand`:** Using Bedrock's unified Converse API lets you swap models (e.g., Claude 3.5 Sonnet, Amazon Nova, Llama) simply by changing `BEDROCK_MODEL_ID` in `.env` with zero code changes.
  - **Zero-downtime local testing:** Placeholder keys don't crash the app; the fallback clearly labels responses as `FALLBACK_KEYWORD` until real AWS credentials are added.

### D. Anti-Copy/Paste Core Q&A Protection (`core-questions-panel.tsx`)
- **File:** `src/components/arena/core-questions-panel.tsx`
- **How it works:**
  - Question prompts apply `select-none` and intercept `onCopy`, `onCut`, and `onContextMenu`.
  - Answer `<textarea>` elements intercept `onPaste`, `onCopy`, `onCut`, `onDrop`, `onContextMenu`, and keyboard shortcuts (`Cmd/Ctrl + C/V/X`), displaying an immediate inline alert banner whenever triggered.
- **Why this approach:**
  - Blocking both **prompt copying** (prevents pasting the question directly into external AI tools) and **answer pasting** (prevents pasting generated paragraphs) keeps Bedrock evaluations authentic while giving immediate visual feedback instead of silent failure.

### E. Chrome Extension Gate & Webhook Readiness (`extension-gate.tsx` + `/api/submissions/dsa`)
- **Files:** `src/components/auth/extension-gate.tsx`, `src/app/api/submissions/dsa/route.ts`
- **How it works:**
  - Every visit to `/login` or `/signup` renders `ExtensionGate` first (React state resets on mount, so it always displays the extension install steps before revealing `LoginForm`/`SignupForm` upon clicking **Continue**).
  - `POST /api/submissions/dsa` accepts `{ problemId?, leetcodeSlug?, status, leetcodeSubmissionId?, language?, runtimeMs?, source }` authenticated via the user's Better Auth session cookie.
  - While `isTestMode === true` (before Jan 5), a **Test Sync** button (`source: "TEST_SIMULATED"`) lets you test DSA point awards and streaks without the Chrome extension; once the challenge goes live, `TEST_SIMULATED` is rejected with `403` and only `"EXTENSION"` submissions are accepted.
- **Why this approach:**
  - Decouples the web platform from the Chrome extension build: when the extension is ready, it only needs to `POST` to `/api/submissions/dsa` with `leetcodeSlug` and `status: "ACCEPTED"` using the browser's authenticated session cookie.

### F. Fair Hybrid Scoring, AI Question Ranking & Redis Leaderboard (`scoring-constants.ts`, `scoring.ts`, `redis.ts`, `leaderboard-redis.ts`)
- **Files:** `src/lib/scoring-constants.ts`, `src/lib/scoring.ts`, `src/lib/redis.ts`, `src/lib/leaderboard-redis.ts`, `src/app/api/leaderboard/route.ts`, `src/app/api/leaderboard/me/route.ts`
- **Total Score Formula:**
  - `totalPoints = dsaPoints + corePoints + aiRankBonus + streakBonusPoints`
  - **DSA Difficulty (`dsaPoints`):** `Easy +10`, `Medium +50`, `Hard +100` (unique `ACCEPTED` problems only; non-accepted attempts never advance streaks).
  - **AI Theory Quality (`corePoints`):** `0..40` points per question from Amazon Bedrock (or keyword rubric fallback), computed from `llmScore / 10 * 40`. Re-evaluations preserve the best score *and* matching metadata.
  - **Per-Question AI Ranking (`aiRankBonus`):** Each Core Theory question stores respondent `llmScore` values in a Redis Sorted Set (`cb:q:{questionId}:ranks`). Standard competition ranks (`1, 2, 2, 4`) are mapped to a **quality-weighted percentile rank bonus**: `Math.round(percentile * (llmScore / 10) * 10)` (`0..10` pts/question). This rewards ranking high without letting weak answers farm bonus points on quiet questions.
  - **Streak Bonus (`streakBonusPoints`):** `effectiveCurrentStreak * 5` (e.g., 10-day streak = `+50` pts). If a user misses a full day (`lastActiveDay < activeDay - 1`), their active streak resets to **`0`** on read (`streakBonusPoints = 0`).
- **Redis (`ioredis`) Architecture:**
  - Scope-ready keyspace (`cb:lb:{scope}:total|dsa|ai|streak` + `cb:lb:{scope}:meta:{userId}`) supports both `"global"` and future multi-challenge slugs.
  - Packs primary score + deterministic tie-breakers (`streak`, `dsaPoints`) into exact safe integers inside Redis Sorted Sets.
  - Gracefully falls back to **PostgreSQL** and then **Preview Mode** if `REDIS_URL` is not configured or temporarily unreachable.
- **API Endpoints:**
  - `GET /api/leaderboard?sort=total|dsa|ai|streak&scope=global&search=...&includeBots=true&page=1&pageSize=20`
  - `POST /api/leaderboard` (authenticated resync / recompute into Redis)
  - `GET /api/leaderboard/me` (authenticated user's per-question AI rank breakdown & live streak decay state)

### G. Security Hardening & Graceful Offline Fallback
- **Open-redirect guard (`login-form.tsx`):** `callbackUrl` is validated with `rawCallback.startsWith("/") && !rawCallback.startsWith("//")` so crafted links like `/login?callbackUrl=https://evil.com` cannot redirect off-site.
- **Route protection (`proxy.ts` + Server Components):** `proxy.ts` redirects unauthenticated requests on `/dashboard/:path*`, `/api/daily/:path*`, and `/api/submissions/:path*`, and every Server Component and API route double-checks `getServerSession()`.
- **Local curriculum fallback (`challenge-data.ts`):** If PostgreSQL isn't pushed/seeded yet, `/dashboard`, `/dashboard/arena`, and `/dashboard/leaderboard` fall back to `prisma/data/curriculum.json` and preview leaderboard data with a visible setup banner instead of throwing a 500 error.

---

## 3. Database Schema & Table Reference (`prisma/schema.prisma`)

Database: **PostgreSQL** (via Prisma 7 + `@prisma/adapter-pg`).

### 3.1 Authentication & User Progression Tables

#### 1. `user` (Model: `User`)
Stores every registered participant (and seeded test leaderboard competitors) along with their materialized challenge points and streak state.

| Column | Type | Content / Example | Usage |
|---|---|---|---|
| `id` | `String` (CUID, PK) | `"cm5..."` / `"seed-user-1"` | Primary key referenced by sessions, accounts, and submissions |
| `name` | `String` | `"Aarav Sharma"` | Display name on Dashboard and Leaderboard |
| `email` | `String` (Unique) | `"aarav@example.com"` | Login identifier and Better Auth account key |
| `emailVerified` | `Boolean` | `false` / `true` | Better Auth email verification status |
| `image` | `String?` | `https://...` | Avatar URL (e.g., from GitHub/Google OAuth) |
| `username` | `String?` (Unique) | `"aarav_opt"` | Normalized lowercase handle for username login & leaderboard |
| `displayUsername` | `String?` | `"aarav_opt"` | Display-cased handle |
| `totalPoints` | `Int` (Indexed DESC) | `842` | `dsaPoints + corePoints + aiRankBonus + streakBonusPoints`; primary leaderboard sort key |
| `dsaPoints` | `Int` | `650` | Sum of accepted `DsaSubmission` difficulty points (`Easy +10`, `Medium +50`, `Hard +100`) |
| `corePoints` | `Int` | `114` | Sum of best `CoreSubmission.score` (`0..40` each) |
| `aiRankBonus` | `Int` | `28` | Sum of quality-weighted per-question AI rank bonuses (`0..10` each) |
| `aiAvgScore` | `Float` | `9.5` | Average `llmScore` across answered Core Theory questions (`0..10`) |
| `aiAvgRank` | `Float?` | `1.3` | Average competition rank across answered Core Theory questions |
| `aiQuestionsAnswered` | `Int` | `3` | Total graded Core Theory questions |
| `easySolved` / `mediumSolved` / `hardSolved` | `Int` | `10 / 7 / 3` | Accepted DSA problem counts by difficulty |
| `streakBonusPoints` | `Int` | `50` | Active streak bonus (`effectiveCurrentStreak * 5`; `0` if missed a day) |
| `currentStreak` | `Int` | `10` | Active consecutive days completed (decays to `0` on read if a day was missed) |
| `longestStreak` | `Int` | `10` | Highest consecutive day streak achieved |
| `lastActiveDay` | `Int?` | `1` (`1..45`) | Last challenge `dayNumber` where user earned a submission |
| `isSeededBot` | `Boolean` | `false` / `true` | Flags pre-launch test leaderboard accounts so they can be purged cleanly before Jan 5 |
| `createdAt`, `updatedAt` | `DateTime` | Timestamps | Account audit timestamps |

---

#### 2. `session` (Model: `Session`)
Managed by Better Auth to track active browser login sessions.

| Column | Type | Usage |
|---|---|---|
| `id` | `String` (PK) | Session record identifier |
| `token` | `String` (Unique) | Signed session token stored in HTTP-only cookie |
| `expiresAt` | `DateTime` | Session expiration timestamp |
| `ipAddress`, `userAgent` | `String?` | Client metadata for session security |
| `userId` | `String` (FK → `user.id`, Cascade) | Owning user |

---

#### 3. `account` (Model: `Account`)
Managed by Better Auth to store credential password hashes and OAuth provider links (GitHub, Google).

| Column | Type | Usage |
|---|---|---|
| `id` | `String` (PK) | Account link ID |
| `providerId` | `String` | `"credential"`, `"github"`, or `"google"` |
| `accountId` | `String` | Provider-specific user ID |
| `password` | `String?` | Hashed password (for email/username login) |
| `accessToken`, `refreshToken`, `idToken` | `String?` | OAuth tokens & expiration timestamps |
| `userId` | `String` (FK → `user.id`, Cascade) | Owning user |

---

#### 4. `verification` (Model: `Verification`)
Managed by Better Auth for temporary verification/OAuth state tokens.

| Column | Type | Usage |
|---|---|---|
| `id` | `String` (PK) | Token record ID |
| `identifier`, `value` | `String` | Verification target (email/state key) and token value |
| `expiresAt` | `DateTime` | Expiration timestamp |

---

### 3.2 45-Day DSA Challenge Curriculum & Submission Tables

#### 5. `challenge_day` (Model: `ChallengeDay`)
Holds the 45 daily curriculum topics imported from the Excel Master Sheet (`Day 01` through `Day 45`).

| Column | Type | Content / Example | Usage |
|---|---|---|---|
| `id` | `String` (PK) | CUID | Parent ID for `core_question` and `dsa_problem` |
| `dayNumber` | `Int` (Unique, Indexed) | `1` .. `45` | Maps directly to `activeDay` computed by `getChallengeWindow()` |
| `phase` | `String` | `"Phase 1: Arrays, Hashing & Two Pointers"` | Phase badge displayed in Arena header |
| `title` | `String` | `"Time/Space Complexity & Dynamic Arrays"` | Daily topic headline on Dashboard & Arena |
| `theoryContent` | `String` | Full technical concept explanation | Rendered in the left-hand reading pane of `/dashboard/arena` |
| `createdAt`, `updatedAt` | `DateTime` | Timestamps | Curriculum audit timestamps |

---

#### 6. `core_question` (Model: `CoreQuestion`)
Stores the 3 theory/interview questions per day (`45 × 3 = 135` rows) and their 7 hidden evaluation keywords.

| Column | Type | Content / Example | Usage |
|---|---|---|---|
| `id` | `String` (PK) | CUID | Referenced by `CoreSubmission` |
| `dayId` | `String` (FK → `challenge_day.id`, Cascade) | Parent day ID | Links question to its day (unique per `(dayId, order)`) |
| `order` | `Int` | `1`, `2`, or `3` | Display order (`Question 01..03`) |
| `prompt` | `String` | `"Why is appending to a dynamic array O(1) amortized..."` | Displayed in the right-hand copy-protected Q&A block |
| `keywords` | `String[]` | `["doubling", "geometric growth", ...]` (7 items) | Sent **server-side only** to Amazon Bedrock / keyword evaluator; never exposed to client prior to grading |
| `maxPoints` | `Int` | `40` | Maximum points awarded for a 10/10 evaluation |

---

#### 7. `dsa_problem` (Model: `DsaProblem`)
Stores the 3 LeetCode coding problems per day (`45 × 3 = 135` rows).

| Column | Type | Content / Example | Usage |
|---|---|---|---|
| `id` | `String` (PK) | CUID | Referenced by `DsaSubmission` |
| `dayId` | `String` (FK → `challenge_day.id`, Cascade) | Parent day ID | Links problem to its day (unique per `(dayId, order)`) |
| `order` | `Int` | `1`, `2`, or `3` | Display order (`01..03`) |
| `title` | `String` | `"Contains Duplicate"` | Problem title on Dashboard & Arena |
| `difficulty` | `Difficulty` Enum | `EASY` \| `MEDIUM` \| `HARD` | Badge styling and difficulty tier |
| `leetcodeSlug` | `String` (Indexed) | `"contains-duplicate"` | Lookup key used by the Chrome extension webhook (`POST /api/submissions/dsa`) |
| `leetcodeUrl` | `String` | `"https://leetcode.com/problems/contains-duplicate/"` | External redirect target for "Solve on LeetCode" |
| `points` | `Int` | `10` (Easy) / `50` (Medium) / `100` (Hard) | Points awarded upon `ACCEPTED` status |

---

#### 8. `core_submission` (Model: `CoreSubmission`)
Stores a user's written answer and Amazon Bedrock evaluation for a `CoreQuestion`. Enforces `@@unique([userId, questionId])` so each user has one active record per question (re-evaluating updates feedback and keeps the highest achieved `score`).

| Column | Type | Content / Example | Usage |
|---|---|---|---|
| `id` | `String` (PK) | CUID | Submission ID |
| `userId` | `String` (FK → `user.id`, Cascade) | User ID | Links to participant |
| `questionId` | `String` (FK → `core_question.id`, Cascade) | Question ID | Links to `CoreQuestion` |
| `answer` | `String` | User's typed explanation | Pre-fills textarea on reload & sent to Bedrock |
| `score` | `Int` | `0..40` | Points counted toward `User.corePoints` |
| `llmScore` | `Float` | `0.0..10.0` | Raw 10-point score returned by Bedrock/rubric |
| `aiRank` | `Int?` | `1` | User's competition rank (`1, 2, 2, 4`) on this question |
| `aiRankPoints` | `Int` | `0..10` | Quality-weighted percentile rank bonus (`percentile * (llmScore/10) * 10`) |
| `matchedKeywords` | `String[]` | `["doubling", "amortized analysis"]` | Rendered as emerald chips under feedback |
| `missingKeywords` | `String[]` | `["geometric growth", ...]` | Rendered as muted hints under feedback |
| `feedback` | `String` | 2-sentence critique | Displayed below the answer box |
| `evaluationSource` | `String` | `"BEDROCK"` \| `"FALLBACK_KEYWORD"` | Tracks whether AWS Bedrock or local keyword rubric graded it |
| `evaluatedAt`, `updatedAt` | `DateTime` | Timestamps | Grading timestamps |

---

#### 9. `dsa_submission` (Model: `DsaSubmission`)
Stores LeetCode submission status captured by the Chrome extension (or Test Mode simulator) for a `DsaProblem`. Enforces `@@unique([userId, problemId])` so solving a problem multiple times cannot double-award points.

| Column | Type | Content / Example | Usage |
|---|---|---|---|
| `id` | `String` (PK) | CUID | Submission ID |
| `userId` | `String` (FK → `user.id`, Cascade) | User ID | Links to participant |
| `problemId` | `String` (FK → `dsa_problem.id`, Cascade) | Problem ID | Links to `DsaProblem` |
| `status` | `SubmissionStatus` Enum | `PENDING` \| `ACCEPTED` \| `WRONG_ANSWER` \| `TIME_LIMIT_EXCEEDED` | Controls solved badge & point eligibility |
| `pointsAwarded` | `Int` | `10`, `50`, `100`, or `0` | Summed into `User.dsaPoints` when `ACCEPTED` |
| `leetcodeSubmissionId` | `String?` | `"149283741"` | Optional LeetCode submission ID from Chrome extension |
| `language` | `String?` | `"TypeScript"` / `"C++"` | Language reported by extension |
| `runtimeMs` | `Int?` | `42` | Runtime in milliseconds reported by extension |
| `source` | `String` | `"EXTENSION"` \| `"TEST_SIMULATED"` | Audit field distinguishing live Chrome extension captures from pre-launch tests |
| `submittedAt`, `updatedAt` | `DateTime` | Timestamps | Submission timestamps |

---

### 3.3 Preserved Starter Tables (`challenge`, `submission`)
- **`challenge` (`Challenge`) & `submission` (`Submission`)** were kept from the initial boilerplate so existing starter endpoints (`/api/challenges`, `src/actions/challenge-actions.ts`) continue to compile without breaking. They are separate from the 45-day curriculum tables and can be removed later if unused.

### 3.4 Shared Enums
- **`Difficulty`:** `EASY | MEDIUM | HARD`
- **`SubmissionStatus`:** `PENDING | ACCEPTED | WRONG_ANSWER | TIME_LIMIT_EXCEEDED`
- **`ChallengeType`:** `DSA | CONCEPT | SYSTEM_DESIGN` (used by starter `Challenge` model)

---

## 4. Environment Variables & Setup

Add your AWS Bedrock credentials to `my-app/.env` (placeholders are already present; see `.env.example`):

```env
UPSTASH_REDIS_REST_URL="https://your-db.upstash.io"
UPSTASH_REDIS_REST_TOKEN="your-upstash-token"
# Optional alternative if not using Upstash:
# REDIS_URL="redis://127.0.0.1:6379"
CHALLENGE_START_DATE="2027-01-05"

AWS_REGION="us-east-1"
AWS_ACCESS_KEY_ID="your-aws-access-key"
AWS_SECRET_ACCESS_KEY="your-aws-secret-key"
BEDROCK_MODEL_ID="anthropic.claude-3-5-sonnet-20241022-v2:0"
```

When connected to your Neon PostgreSQL database, push the schema and seed all 45 days + test leaderboard entries:

```bash
cd my-app
npm run db:push
npm run db:seed
```

To remove seeded test leaderboard users right before the official kickoff on Jan 5:

```sql
DELETE FROM "user" WHERE "isSeededBot" = true;
```

---

## 5. Chrome Extension Integration Contract (For Later Setup)

When building the Chrome extension, send an authenticated `POST` request from the user's browser session (with cookies included) whenever LeetCode records an `Accepted` submission:

```json
POST /api/submissions/dsa
Content-Type: application/json

{
  "leetcodeSlug": "contains-duplicate",
  "status": "ACCEPTED",
  "leetcodeSubmissionId": "149283741",
  "language": "TypeScript",
  "runtimeMs": 18,
  "source": "EXTENSION"
}
```

The backend automatically verifies that `leetcodeSlug` belongs to **today's unlocked day**, prevents duplicate point farming, updates `User.dsaPoints` + `currentStreak` + `streakBonusPoints`, and returns the updated `{ submission, stats }`.
