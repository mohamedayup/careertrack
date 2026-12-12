# CareerTrack — Code0 Development Activities

**Project:** CareerTrack (Job Application Management System, MERN stack)
**Document purpose:** Record of the backend development activities completed with
Code0 assistance, written for a Software Developer Intern assessment.
**Scope of this document:** Three completed backend activities from Phase 2 of
the approved CareerTrack development plan — (1) MongoDB connection
configuration, (2) User and Application Mongoose models, and (3) Express
application setup, server startup, and centralized error handling — plus two
Phase 3 activities: (4) the authentication foundation (registration, login,
bcrypt password hashing, HttpOnly-cookie JWT, CSRF double-submit protection,
Origin validation, input validation, and authentication rate limiting), and
(5) authenticated sessions and the user profile endpoint (`authenticate`
middleware, cookie-only JWT verification, logout, and `GET /api/users/me`).

## How to read this document

- **Code0's role.** In each activity, Code0 (an AI coding assistant) helped
  implement the code within the approved plan. The code was reviewed and
  verified as described under "How the implementation was independently
  verified" below; this document does not claim the code was written
  independently of Code0.
- **Verbatim snippets.** All code blocks below are copied directly from the
  actual project files at the time of writing. Nothing has been rewritten,
  shortened in a way that changes meaning, or invented. Ellipses (`…`) are
  used only where a long block is shown in part, and are marked as such.
- **Verification honesty.** A live MongoDB connection has **not** been tested
  and is not claimed anywhere in this document. Where verification did not
  involve a database, that is stated explicitly.

---

## Activity 1 — MongoDB Connection Configuration

**File:** `server/src/config/db.js`

### Objective

Provide a single, reusable MongoDB connection helper for the Express server
that:

- reads the connection string from the `MONGODB_URI` environment variable
  (never hardcoded credentials in source code);
- fails fast with a clear, actionable message when `MONGODB_URI` is missing;
- logs connection problems server-side without exposing internal details to
  clients;
- exports one `connectDB()` function that the server entry point awaits
  before it starts listening.

### What Code0 helped implement

Code0 implemented `server/src/config/db.js` exactly to the above objective:

1. A module-level header comment documenting that the connection string comes
   from the environment (loaded via dotenv by the entry point) and must never
   be hardcoded.
2. Two named message constants — `FATAL_MESSAGE` for connection failures and
   `MISSING_URI_MESSAGE` for the missing-variable case — so callers and error
   handling deal with stable, meaningful messages.
3. An async `connectDB()` that:
   - throws `MISSING_URI_MESSAGE` immediately if `MONGODB_URI` is unset;
   - registers `disconnected` and `error` listeners on `mongoose.connection`
     so later disruptions are visible in server logs;
   - awaits `mongoose.connect(uri)`, logs the connected host on success, and
     on failure logs the underlying message and rethrows a generic
     `Could not connect to MongoDB.` with the original error attached as
     `cause` (so debugging detail is preserved server-side without leaking
     internals into the top-level message).
4. `module.exports = connectDB;` as the single public entry point, consumed by
   `server/src/server.js` (Activity 3).

### Important code snippets

Copied directly from `server/src/config/db.js`:

```js
// MongoDB connection configuration.
// Reads the connection string from the MONGODB_URI environment variable
// (loaded via dotenv by the server entry point) — never hardcode credentials.

const mongoose = require('mongoose');

const FATAL_MESSAGE = 'Could not connect to MongoDB.';
const MISSING_URI_MESSAGE =
  'MONGODB_URI is not set. Copy server/.env.example to server/.env and provide a valid MongoDB connection string.';

async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error(MISSING_URI_MESSAGE);
  }

  // Log connection disruptions after the initial connect succeeds.
  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected');
  });
  mongoose.connection.on('error', (err) => {
    console.error('MongoDB connection error:', err.message);
  });

  try {
    await mongoose.connect(uri);
    console.log(`MongoDB connected: ${mongoose.connection.host}`);
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    throw new Error(FATAL_MESSAGE, { cause: err });
  }
}

module.exports = connectDB;
```

The expected environment variable is documented in `server/.env.example`
(verbatim):

```
# Server .env.example
# Server environment variables (replace with real values locally; never commit)
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://localhost:27017/careertrack
```

### How the implementation was independently verified

Verification was deliberately scoped to what can be checked without a live
database:

1. **Syntax check.** `node --check server/src/config/db.js` passed (the file
   parses as valid CommonJS).
2. **Missing-variable path.** Running the server entry point with
   `MONGODB_URI` unset exercised this module's fail-fast branch. The process
   printed the `MISSING_URI_MESSAGE` text verbatim and exited with status 1
   (see Activity 3 for the entry-point side of that check).
3. **Connect-before-listen ordering.** A temporary verification script
   substituted a stub `connectDB` (injected via the require cache) into the
   server entry point and asserted the call order was `connectDB` → `listen`.
   The stub resolved immediately, so the check proved ordering and startup
   wiring only — no real connection was made.
4. **Source review.** The file was re-read after implementation to confirm:
   the URI comes only from `process.env.MONGODB_URI`; no credentials appear in
   source; failure is rethrown (not swallowed), so the entry point can exit
   non-zero; and post-connect listeners only log.

> **Explicitly not verified:** a live MongoDB connection has not been tested.
> No MongoDB server was started, no `mongoose.connect()` against a real
> instance has succeeded yet in this project, and the success log line
> (`MongoDB connected: …`) has not been observed against a real database.
> That end-to-end check remains pending a configured `server/.env` and a
> running MongoDB instance.

### Verification results

| Check | Result |
| --- | --- |
| `node --check` syntax validation | Pass |
| Missing `MONGODB_URI` → clear error message, non-zero exit | Pass (via entry point, Activity 3) |
| `connectDB` is awaited before the HTTP server listens | Pass (stubbed-connection ordering check) |
| No hardcoded credentials / URI in source | Pass (source review) |
| Live MongoDB connection | **Not tested — pending** |

### Final outcome

`server/src/config/db.js` provides the project's single MongoDB connection
helper: environment-driven, fail-fast on missing configuration, descriptive
in server logs, and safe in what it exposes. The missing-configuration and
startup-ordering behaviour is verified; a live connection against a real
MongoDB instance is still outstanding and is recorded as such rather than
claimed.

---

## Activity 2 — User and Application Mongoose Models

**Files:** `server/src/models/User.js`, `server/src/models/Application.js`

### Objective

Define exactly two MongoDB collections for CareerTrack — `users` and
`applications` — with Mongoose schemas that encode the data-integrity rules
from the approved plan at the database layer:

- **`User`:** display name, a login email that is stored lowercased, trimmed,
  format-checked, and uniquely indexed (case-insensitively), and a
  `passwordHash` that holds a bcrypt hash and must never be returned in an API
  response.
- **`Application`:** one record per job the owner applied to (there is
  deliberately no separate Jobs collection), including company and job title,
  optional location / job type / URL / salary / notes / interview date, an
  `appliedDate` defaulting to submission time, a lifecycle `status`
  (`Applied`, `Interview`, `Assessment`, `Offer`, `Rejected`, `Withdrawn`)
  defaulting to `Applied`, and an immutable owner reference `userId`
  (ObjectId → `User`) that is always set by the server from the verified JWT,
  never trusted from the client.
- Indexes supporting the planned owner-scoped listing, sorting, filtering,
  and stats queries, plus `timestamps` on both schemas.

### What Code0 helped implement

Code0 implemented both models to the objective above:

**User (`server/src/models/User.js`)**

- Required, trimmed `name` with min/max length and user-facing messages.
- `email`: required, lowercased and trimmed, matched against a simple
  email-format regular expression with a clear validation message.
- `passwordHash`: required string (the file header records the rule that it
  must never be returned in an API response).
- A unique index on `email` with an English, case-insensitive collation
  (`strength: 2`), complementing the lowercased storage so uniqueness and
  lookups do not depend on caller casing.
- Hot-reload-safe model registration
  (`mongoose.models.User || mongoose.model('User', userSchema)`), a pattern
  also used by the Application model.

**Application (`server/src/models/Application.js`)**

- `STATUSES` and `JOB_TYPES` constant arrays, exported on the model
  (`Application.STATUSES`, `Application.JOB_TYPES`) for reuse by later
  validation/API layers.
- Required, trimmed `companyName` and `jobTitle` with length limits.
- Optional fields (`location`, `jobType`, `jobUrl`, `salary`, `notes`,
  `interviewDate`) use `default: undefined` so unset optionals are omitted
  rather than stored as `null`.
- `jobType` constrained to the `JOB_TYPES` enum; `status` constrained to
  `STATUSES` with default `'Applied'`.
- `jobUrl` validated by a custom validator that accepts empty values but
  otherwise requires a parseable `http:`/`https:` URL.
- `appliedDate`: required `Date` defaulting to `Date.now`.
- `userId`: required ObjectId referencing `User`, marked `immutable: true`
  so ownership cannot be reassigned after creation.
- Three owner-scoped indexes: `{ userId: 1 }`,
  `{ userId: 1, appliedDate: -1 }` (listing/sorting), and
  `{ userId: 1, status: 1 }` (filtering/stats).

### Important code snippets

Copied directly from `server/src/models/User.js`:

```js
// User model — one of exactly two CareerTrack collections.
// passwordHash holds a bcrypt hash; it must never be returned in an API response.

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [1, 'Name cannot be empty'],
      maxlength: [100, 'Name must be at most 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required'],
    },
  },
  { timestamps: true }
);

// Case-insensitive email: stored lowercased, with a collation-safe unique
// index so lookups never depend on caller casing.
userSchema.index({ email: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

const User = mongoose.models.User || mongoose.model('User', userSchema);

module.exports = User;
```

Copied directly from `server/src/models/Application.js` (key excerpts; the
full schema follows the same pattern for the remaining optional fields):

```js
// Application model — one of exactly two CareerTrack collections.
// An application records a job the owner applied to; there is no Jobs
// collection. userId is always set by the server from the verified JWT
// and is immutable after creation.

const mongoose = require('mongoose');

const STATUSES = ['Applied', 'Interview', 'Assessment', 'Offer', 'Rejected', 'Withdrawn'];
const JOB_TYPES = ['Full-time', 'Part-time', 'Internship', 'Contract', 'Freelance'];
```

```js
    jobUrl: {
      type: String,
      trim: true,
      validate: {
        validator(value) {
          if (value === undefined || value === null || value === '') return true;
          try {
            const url = new URL(value);
            return url.protocol === 'http:' || url.protocol === 'https:';
          } catch {
            return false;
          }
        },
        message: 'jobUrl must be a valid http(s) URL',
      },
      default: undefined,
    },
```

```js
    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: '`{VALUE}` is not a valid status',
      },
      default: 'Applied',
    },
```

```js
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
      immutable: true,
    },
  },
  { timestamps: true }
);

// Owner-scoped listing, sorting, filtering, and stats.
applicationSchema.index({ userId: 1 });
applicationSchema.index({ userId: 1, appliedDate: -1 });
applicationSchema.index({ userId: 1, status: 1 });

const Application = mongoose.models.Application || mongoose.model('Application', applicationSchema);

Application.STATUSES = STATUSES;
Application.JOB_TYPES = JOB_TYPES;

module.exports = Application;
```

### How the implementation was independently verified

1. **Syntax and load checks.** Both files pass `node --check`, and requiring
   them in Node confirms the schemas compile and are accessible
   (`User.schema.path('email')`, `User.schema.path('passwordHash')`,
   `Application.schema.path('companyName')`,
   `Application.schema.path('userId')` all present).
2. **Schema-rule review.** The loaded schemas were inspected against the
   approved design: required fields and their messages, the email regex and
   lowercasing, the `STATUSES`/`JOB_TYPES` enums and the `'Applied'` default,
   the http(s) URL validator, `userId` immutability and `ref: 'User'`, the
   unique collated email index, the three owner-scoped indexes, and
   `timestamps: true` on both schemas.
3. **Error-handler compatibility.** The centralized error handler
   (Activity 3) was exercised directly with Mongoose-shaped
   `ValidationError` and `CastError` objects, confirming the messages these
   schemas produce surface as clean 400 responses.

> **Explicitly not verified:** no documents have been written to or read from
> a live MongoDB instance, so index creation, unique-constraint enforcement,
> and validation against a running database have not been observed end to
> end. All checks above are load-time/schema-level and require no database
> connection.

### Verification results

| Check | Result |
| --- | --- |
| `node --check` syntax validation (both models) | Pass |
| Models load; expected schema paths present | Pass |
| Required fields, messages, email rule, enums, defaults, `userId` immutability | Pass (schema review) |
| Indexes (unique collated email; three owner-scoped) | Pass (schema review) |
| Live database writes/reads and index enforcement | **Not tested — no live MongoDB yet** |

### Final outcome

CareerTrack's data layer is defined as exactly two Mongoose models —
`User` and `Application` — encoding the plan's integrity rules (required
fields with clear messages, case-insensitive unique email, lifecycle/job-type
enums, URL validation, immutable server-set ownership, owner-scoped indexes,
timestamps) in schema rather than relying on later application checks alone.
Schema-level verification passes; live-database behaviour remains to be
confirmed once MongoDB is running.

---

## Activity 3 — Express Application Setup, Server Startup, and Centralized Error Handling

**Files:** `server/src/app.js`, `server/src/server.js`,
`server/src/middleware/errorHandler.js` (plus `server/package.json` and the
legacy `server/server.js` shim)

### Objective

Restructure the Phase 1 single-file server into the planned separation of
concerns, without changing any existing behaviour:

- **`server/src/app.js`** — configure and export the Express app only:
  `express.json()` body parsing, CORS restricted to the configured frontend
  origin (`CLIENT_URL`) with credentials enabled, the existing
  `GET /api/health` endpoint preserved byte-for-byte in behaviour, and the
  centralized error-handling middleware registered last. Exporting the app
  without listening makes it importable by tests with no side effects.
- **`server/src/server.js`** — the real entry point: load environment
  variables with dotenv, import the app and the MongoDB connection helper,
  connect to MongoDB **before** starting the HTTP server, listen on
  `PORT` (default 5000), and on startup failure log clearly and exit
  non-zero. Importing the module must not start a server.
- **`server/src/middleware/errorHandler.js`** — one centralized handler
  returning a consistent JSON shape, `{ error: { code, message } }`, for
  unexpected errors as well as common validation and duplicate-key errors,
  never exposing stack traces or internal details to clients.
- **`server/package.json`** — point `main` at the new entry point and add a
  `start` script, preserving existing dependencies and scripts.
- **Legacy `server/server.js`** — keep backward compatibility without two
  competing entry points (a re-export shim).
- Explicitly out of scope for this activity: authentication, CSRF
  middleware, and any additional API routes.

### What Code0 helped implement

Code0 implemented the restructuring as specified:

1. **`server/src/app.js`** — CORS configured exactly as
   `cors({ origin: process.env.CLIENT_URL, credentials: true })` (exact
   origin, never a wildcard, credentials enabled for the planned cookie-based
   auth); `express.json()`; the Phase 1 health route with its original
   response; a fallthrough middleware that converts unmatched routes into a
   404 error so they return the consistent JSON shape instead of Express's
   default HTML 404; and `app.use(errorHandler)` registered last. The file
   only configures and exports the app.
2. **`server/src/server.js`** — `require('dotenv').config()` runs before the
   app/config modules are required, so `CLIENT_URL` and `MONGODB_URI` are set
   when they are read. `startServer()` awaits `connectDB()` before
   `app.listen(PORT, …)` and returns the HTTP server. A
   `require.main === module` guard runs startup only when executed directly,
   so importing the module (e.g. from tests) never binds a port; failures are
   caught, logged as `Failed to start CareerTrack backend: …`, and exit with
   status 1. The module exports `startServer` (also as `.startServer`) and
   the app as `.app`.
3. **`server/src/middleware/errorHandler.js`** — a four-argument Express
   error-handling middleware built around a single `sendError` helper that
   always emits `{ error: { code, message } }`:
   - `res.headersSent` → delegate to Express via `next(err)`;
   - Mongoose `ValidationError` → 400 `VALIDATION_ERROR`, joining the
     per-field messages produced by the Activity 2 schemas;
   - Mongoose `CastError` → 400 `VALIDATION_ERROR` naming the field;
   - MongoDB duplicate key (`code === 11000`, e.g. the unique email index) →
     409 `DUPLICATE_KEY`, reporting only the field name(s), never the
     conflicting value;
   - malformed JSON from `express.json()` → 400 `INVALID_JSON`; oversized
     body → 413 `PAYLOAD_TOO_LARGE`;
   - errors carrying an explicit HTTP status: 4xx pass through their
     code/message (falling back to per-status defaults), while 5xx details
     are logged server-side and replaced with a generic message;
   - anything unexpected → logged in full (including stack) on the server
     only, and answered with a generic 500 `INTERNAL_ERROR`.
4. **`server/package.json`** — `"main": "src/server.js"` and
   `"start": "node src/server.js"` added; `cors`, `dotenv`, `express`, and
   `mongoose` dependencies and the existing `test` script are unchanged.
5. **`server/server.js`** — reduced to a compatibility shim that re-exports
   `src/server.js` (`startServer`, `.startServer`, `.app`), so any tooling
   still pointing at the old path keeps working while there is exactly one
   real entry point.

### Important code snippets

Copied directly from `server/src/app.js`:

```js
// Express application setup.
//
// This module only configures the app and exports it — environment loading,
// the MongoDB connection, and listening live in server.js, so tests can
// import the app without side effects (and without a database connection).

const express = require('express');
const cors = require('cors');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// CORS: allow exactly the configured frontend origin, with credentials.
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));

// Parse JSON request bodies.
app.use(express.json());

// Health-check endpoint (preserved from Phase 1).
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'CareerTrack backend is healthy' });
});

// Unknown routes fall through to the centralized error handler so they
// return the consistent JSON error shape instead of Express's HTML 404.
app.use((req, res, next) => {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  error.code = 'NOT_FOUND';
  next(error);
});

// Centralized error-handling middleware — must be registered last.
app.use(errorHandler);

module.exports = app;
```

Copied directly from `server/src/server.js`:

```js
// HTTP server entry point.
//
// Loads environment variables, connects to MongoDB, and only then starts
// listening. Importing this module does not start a server (see the
// require.main guard below), so the startup logic can be exercised in
// tests without automatically binding a port.

// Load .env before requiring app/config so CLIENT_URL and MONGODB_URI
// are available when those modules read process.env.
require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

async function startServer() {
  await connectDB();
  const server = app.listen(PORT, () => {
    console.log(`CareerTrack backend listening on port ${PORT}`);
  });
  return server;
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error(`Failed to start CareerTrack backend: ${err.message}`);
    process.exit(1);
  });
}

module.exports = startServer;
module.exports.startServer = startServer;
module.exports.app = app;
```

Copied directly from `server/src/middleware/errorHandler.js` (the
classification core; the per-status default tables and small helpers at the
top of the file follow the same `{ code, message }` contract):

```js
// Express recognizes error-handling middleware by its four-argument signature.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Response already started; defer to Express's default error handling.
  if (res.headersSent) {
    return next(err);
  }

  // Mongoose validation failed (e.g. a missing/invalid User or Application field).
  if (err && err.name === 'ValidationError' && err.errors) {
    return sendError(res, 400, 'VALIDATION_ERROR', validationMessage(err));
  }

  // Mongoose cast failure (e.g. a malformed ObjectId or wrong-typed value).
  if (err && err.name === 'CastError') {
    const field = err.path ? ` for field '${err.path}'` : '';
    return sendError(res, 400, 'VALIDATION_ERROR', `Invalid value${field}`);
  }

  // MongoDB duplicate-key error from a unique index (e.g. users.email).
  // Only the field name is reported — never the conflicting value.
  if (err && err.code === 11000) {
    return sendError(res, 409, 'DUPLICATE_KEY', duplicateKeyMessage(err));
  }

  // Malformed JSON body rejected by express.json().
  if (
    err &&
    (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && 'body' in err))
  ) {
    return sendError(res, 400, 'INVALID_JSON', 'Request body must be valid JSON');
  }
  if (err && err.type === 'entity.too.large') {
    return sendError(res, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
  }

  // Errors carrying an explicit HTTP status are intentional, client-facing
  // errors (4xx messages/codes are passed through; 5xx details stay server-side).
  const status = err ? err.statusCode || err.status : undefined;
  if (Number.isInteger(status) && status >= 400 && status < 600) {
    if (status < 500) {
      const code = typeof err.code === 'string' && err.code ? err.code : defaultCode(status);
      return sendError(res, status, code, err.message || defaultMessage(status));
    }
    console.error(err);
    const code = typeof err.code === 'string' && err.code ? err.code : defaultCode(status);
    return sendError(res, status, code, 'Internal server error');
  }

  // Unexpected error: log full details (including stack) on the server only
  // and return a generic 500 so internals are never exposed to clients.
  console.error(err);
  return sendError(res, 500, 'INTERNAL_ERROR', 'Internal server error');
}

module.exports = errorHandler;
```

Copied directly from `server/server.js` (compatibility shim):

```js
// Backward-compatibility shim.
//
// The server entry point moved to src/server.js in Phase 2, Task 3, and
// the Express app now lives in src/app.js. This file exists only so any
// existing tooling that still points at server/server.js keeps working;
// it adds no behavior of its own and starts nothing when imported.
const startServer = require('./src/server');

module.exports = startServer;
module.exports.startServer = startServer;
module.exports.app = startServer.app;
```

Relevant excerpt of `server/package.json` (verbatim):

```json
{
  "name": "server",
  "version": "1.0.0",
  "description": "",
  "main": "src/server.js",
  "directories": {
    "test": "tests"
  },
  "scripts": {
    "start": "node src/server.js",
    "test": "echo \"Error: no test specified\" && exit 1"
  },
```

### How the implementation was independently verified

Verification used temporary scripts (removed afterwards) and short-lived
processes only — no long-running server was left running, and no MongoDB
connection was required or used:

1. **Syntax checks.** `node --check` passed for `src/app.js`,
   `src/server.js`, `src/middleware/errorHandler.js`, and `server/server.js`.
2. **HTTP checks against the real app on an ephemeral port** (with
   `MONGODB_URI` unset, proving no database is needed for these paths):
   - `GET /api/health` → 200 with the exact Phase 1 body
     `{ status: 'OK', message: 'CareerTrack backend is healthy' }`;
   - a request with `Origin: http://localhost:5173` (the configured
     `CLIENT_URL`) returned that origin in
     `Access-Control-Allow-Origin` with
     `Access-Control-Allow-Credentials: true`;
   - an unknown route → 404 with
     `{ error: { code: 'NOT_FOUND', message: '…' } }`;
   - a malformed JSON request body → 400 `INVALID_JSON`.
3. **Direct error-middleware checks** (mock request/response objects):
   Mongoose-shaped `ValidationError` → 400 `VALIDATION_ERROR` with both field
   messages; `CastError` → 400; duplicate-key-shaped error → 409
   `DUPLICATE_KEY` naming the field while asserting the conflicting email
   value does **not** appear in the response; malformed-JSON error → 400
   `INVALID_JSON`; oversized-body error → 413; an intentional 403 passed its
   code/message through; an intentional 503 and a generic `Error` both
   returned generic messages with internal details asserted absent from the
   body (and captured only in server logs); `headersSent` correctly delegated
   via `next(err)`. Every response was asserted to match
   `{ error: { code, message } }` with no `stack` field.
4. **Startup behaviour.**
   - `node server/src/server.js` and `npm --prefix server start` with
     `MONGODB_URI` unset printed
     `Failed to start CareerTrack backend: MONGODB_URI is not set. …` and
     exited with status 1 — confirming `npm start` runs the new entry point
     and startup failures are non-zero exits.
   - With a stubbed `connectDB`, `startServer()` was observed calling
     `connectDB` before `listen`, confirming connection precedes listening
     (the stub made no real connection).
   - Importing `src/server.js` and the legacy `server/server.js` shim
     started nothing (no port bound), and the shim re-exported the same
     `startServer`/app instances.
5. **Scope guard.** A search of `server/src/` for authentication, CSRF, and
   later-phase route names (`/api/auth`, `/api/applications`, `/api/users`,
   `/api/dashboard`, `cookie-parser`, `csrf`, `jsonwebtoken`, `bcrypt`,
   `authenticate`) returned no matches, confirming nothing beyond Activity 3's
   scope was introduced. The Activity 2 models were also re-required in the
   same run to confirm they still load unchanged.

> **Explicitly not verified:** a live MongoDB connection has not been tested.
> `npm start` currently stops at the missing-`MONGODB_URI` check because no
> `server/.env` exists yet; the successful-connect-and-listen path against a
> real database remains pending. The health-route and error-handling checks
> above deliberately required no database connection and made none.

### Verification results

| Check | Result |
| --- | --- |
| `node --check` syntax validation (4 files) | Pass |
| `GET /api/health` preserved (exact Phase 1 response, no DB) | Pass |
| CORS: `CLIENT_URL` origin + credentials | Pass |
| Unknown route → JSON 404 `NOT_FOUND` | Pass |
| Malformed JSON body → 400 `INVALID_JSON` | Pass |
| Validation / cast / duplicate-key / 413 / 403 / 503 / generic errors | Pass (16 checks total, incl. no-internal-leak assertions) |
| Startup without `MONGODB_URI` → clear message, exit 1 (`node` and `npm start`) | Pass |
| `connectDB` awaited before `listen` | Pass (stubbed connection) |
| Importing entry points starts nothing; single real entry point | Pass |
| No auth / CSRF / extra routes introduced | Pass |
| Live MongoDB connection + successful listen | **Not tested — pending `server/.env` and a running MongoDB** |

### Final outcome

The backend now follows the planned structure — `src/app.js` configures and
exports the Express app (CORS with credentials, JSON parsing, preserved
health route, JSON 404s), `src/server.js` owns dotenv loading, connect-before-
listen startup, and non-zero exits on failure, and
`src/middleware/errorHandler.js` guarantees one consistent
`{ error: { code, message } }` response shape with no internal details leaked
to clients. `server/package.json` starts through the new entry point, and the
legacy `server/server.js` survives only as a re-export shim. Phase 1 behaviour
and the Activity 1–2 models/connection helper are preserved verbatim. All
behaviour that can be verified without a database has been verified; the one
outstanding item — a live MongoDB connection — is honestly recorded above as
not yet tested.

---

## Activity 4 — Authentication Foundation (Phase 3, Task 1)

**Branch:** `code0/c-users-acer-code0-plans-phase-3-task-1-authentication-found`
**Commit:** `c758287` — "Implement authentication foundation with JWT and CSRF
protection" (17 files changed, 820 insertions; pushed to the feature branch on
GitHub; the `main` branch was not modified).

**Files:** `server/src/config/auth.js`, `server/src/services/authService.js`,
`server/src/controllers/authController.js`, `server/src/routes/authRoutes.js`,
`server/src/middleware/validateAuth.js`, `server/src/middleware/csrfProtection.js`,
`server/src/middleware/originValidation.js`, `server/src/middleware/rateLimit.js`,
`server/src/utils/httpError.js`, `server/src/utils/authToken.js`,
`server/src/utils/authCookie.js`, `server/src/utils/csrfToken.js`, plus surgical
wiring in `server/src/app.js`, new dependencies in `server/package.json` /
`server/package-lock.json` (`bcrypt`, `jsonwebtoken`, `cookie-parser`,
`express-rate-limit`), additions to `server/.env.example`, and `.code0/` added
to `.gitignore`.

### Objective

Build the authentication foundation for CareerTrack, following the approved
development plan (Sections 4–6) and limited strictly to Phase 3, Task 1:

- public user **registration** and **login** endpoints;
- passwords hashed with **bcrypt** and verified with `bcrypt.compare`;
- a JWT issued **only** as an **HttpOnly cookie** — never in a response body,
  never in browser storage — with `Secure` in production and `SameSite=Lax`;
- the plan's security plumbing on both mutations: signed double-submit
  **CSRF** protection (with a public `GET /api/auth/csrf` bootstrap),
  **Origin validation**, and **rate limiting**;
- clean input validation and safe duplicate-email handling, using the
  existing `User` model unchanged (no new models or collections).

Explicitly out of scope for this task: logout, `GET /api/users/me`, the
`authenticate` middleware, applications CRUD, dashboard stats, any frontend
change, and the Jest/Supertest suite (later phases).

### What Code0 helped implement

Code0 implemented the authentication foundation to the objective above:

**Configuration (`server/src/config/auth.js`)**

- Environment values are read at call time, never cached or thrown at import
  time, so importing the app (e.g. for the health route) cannot fail on
  missing auth variables: `getJwtSecret()` (clear server-side error when
  `JWT_SECRET` is unset), `getJwtExpiresIn()` (default `'7d'`),
  `getJwtExpiryMs()` (parses plain seconds or `<n>s|m|h|d` so cookie
  `Max-Age` matches JWT expiry), and `isProduction()` (`NODE_ENV` check that
  drives the cookie `Secure` flag).

**Utilities (`server/src/utils/`)**

- `httpError.js` — `createHttpError(status, code, message)`, following the
  plain-Error-with-`status`/`code` pattern already used in `app.js` and
  consumed by the centralized error handler's `{ error: { code, message } }`
  shape.
- `authToken.js` — `issueAuthToken(user)` signs `{ sub: String(user._id) }`
  with HS256, `JWT_SECRET`, and the configured expiry. Issue-only in this
  task; verification belongs to the later `authenticate` middleware.
- `authCookie.js` — cookie names `careertrack_token` (auth) and `csrf_token`;
  auth options `{ httpOnly: true, secure: isProduction(), sameSite: 'lax',
  path: '/' }`, with `Max-Age` equal to the JWT expiry. `Secure` is therefore
  on in production (HTTPS) and off in development, so local HTTP login works
  while deployed cookies are HTTPS-only.
- `csrfToken.js` — signed double-submit tokens of the form
  `<32 random bytes, hex>.<HMAC-SHA256(tokenId)>`, signed with `JWT_SECRET`
  domain-separated by a `csrf:` HMAC-key prefix; verification re-derives the
  signature and compares with `crypto.timingSafeEqual`. A third party cannot
  forge a valid token merely by setting cookies.

**Business logic (`server/src/services/authService.js`)**

- `registerUser({ name, email, password })` — trims the name, trims and
  lowercases the email, rejects an already-registered email with
  `409 EMAIL_ALREADY_REGISTERED` (the message never echoes the submitted
  email value), hashes the password with bcrypt at 12 salt rounds, stores
  only `passwordHash` on the existing `User` model, and translates a racing
  Mongo duplicate-key error (`11000`) from `save()` into the same 409.
  Returns `{ user, token }` where `user` is the safe DTO
  `{ id, name, email, createdAt, updatedAt }`.
- `loginUser({ email, password })` — looks up the user by normalized email
  and always runs `bcrypt.compare` — against a fixed dummy bcrypt hash when
  the email is unknown — so unknown-email and wrong-password failures take
  the same path and throw one generic `401 UNAUTHORIZED`
  ("Invalid email or password").

**Middleware (`server/src/middleware/`)**

- `validateAuth.js` — `validateRegister` / `validateLogin`. Registration:
  name required (trimmed, 1–100 chars), email required and matching the same
  pattern as the `User` model (trimmed/lowercased in place), password a
  required string of at least 8 characters and at most 72 bytes (bcrypt's
  effective limit, rejected rather than silently truncated). Login: valid
  email and a required password ≤ 72 bytes, with no minimum-length rule.
  Failures return `400 VALIDATION_ERROR` with all messages joined; passwords
  are never trimmed.
- `originValidation.js` — on mutating requests, a present `Origin` (or, if
  absent, `Referer`) must exactly equal the configured `CLIENT_URL` origin;
  a present-but-wrong or malformed value gets `403 ORIGIN_NOT_ALLOWED`. With
  neither header present the request proceeds (non-browser clients/tests)
  but remains subject to CSRF double-submit; when `CLIENT_URL` is unset and
  a header *is* presented, the check fails closed.
- `csrfProtection.js` — safe methods (GET/HEAD/OPTIONS) are exempt; every
  mutation must present the `csrf_token` cookie **and** the same value in
  the `X-CSRF-Token` header, signature-valid and equal under timing-safe
  comparison, otherwise `403 CSRF_VALIDATION_FAILED`.
- `rateLimit.js` — `express-rate-limit` factory `createAuthRateLimiter(name)`:
  10 attempts per 15 minutes per IP per endpoint (separate register and
  login buckets), applied first in each route chain, with the standard
  `{ error: { code, message } }` shape on `429`.

**Controller and routes (`server/src/controllers/authController.js`,
`server/src/routes/authRoutes.js`)**

- `GET /api/auth/csrf` (public) — generates a fresh signed token, sets it as
  the readable `csrf_token` cookie, and returns `200 { csrfToken }` (never
  the JWT).
- `POST /api/auth/register` — rate-limit → Origin → CSRF → validation →
  controller; hashes, sets the HttpOnly auth cookie, responds
  `201 { user }`. The JWT never appears in the body.
- `POST /api/auth/login` — same chain; responds `200 { user }` with the
  HttpOnly cookie set. Async handlers forward errors via `next(err)`.

**App wiring (`server/src/app.js`)**

- Added `cookie-parser` before the routes and mounted
  `app.use('/api/auth', authRoutes)` after the health route and before the
  404 catch-all. CORS, `express.json()`, the exact Phase 1 health response,
  the JSON 404 fallthrough, and the centralized error handler are unchanged.
- `server/.env.example` gained `NODE_ENV=development`, an empty
  `JWT_SECRET=` placeholder with a "never commit a real value" note, and
  `JWT_EXPIRES_IN=7d`. No real `.env` was created.

### Important code snippets

Copied directly from `server/src/services/authService.js` (registration core):

```js
async function registerUser({ name, email, password }) {
  const normalizedName = typeof name === 'string' ? name.trim() : name;
  const normalizedEmail = normalizeEmail(email);

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw duplicateEmailError();
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = new User({
    name: normalizedName,
    email: normalizedEmail,
    passwordHash,
  });

  try {
    await user.save();
  } catch (err) {
    // A concurrent registration won the race to the unique email index.
    if (err && err.code === 11000) throw duplicateEmailError();
    throw err;
  }

  return { user: toUserDTO(user), token: issueAuthToken(user) };
}
```

Copied directly from `server/src/controllers/authController.js`:

```js
async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const { user, token } = await registerUser({ name, email, password });
    setAuthCookie(res, token);
    return res.status(201).json({ user });
  } catch (err) {
    return next(err);
  }
}
```

Copied directly from `server/src/routes/authRoutes.js` (chain order):

```js
router.post(
  '/register',
  registerRateLimiter,
  originValidation,
  csrfProtection,
  validateRegister,
  authController.register
);
```

Copied directly from `server/src/utils/authCookie.js`:

```js
function getAuthCookieOptions() {
  return {
    httpOnly: true,
    secure: isProduction(),
    sameSite: 'lax',
    path: '/',
  };
}
```

### How the implementation was independently verified

Verification was scoped to what can be checked without a live database, plus
review of the committed code:

1. **Source review.** The authentication source files listed above were
   re-read after implementation on the feature branch to confirm: the JWT is
   issued only via `setAuthCookie` and never placed in a response body;
   `passwordHash` never leaves the service DTO; error messages never echo
   submitted email/password values; input validation, CSRF double-submit,
   Origin checks, and rate limiting are wired in the documented order; and
   no later-task surface (logout, `/api/users/me`, applications, dashboard,
   `authenticate`, frontend) was introduced.
2. **JavaScript syntax check.** `node --check` passed for every file under
   `server/src` — the 13 auth-related files (config, utils, service,
   middleware, controller, routes, `app.js`) and the Phase 2 files
   (`config/db.js`, `middleware/errorHandler.js`, both models, `server.js`).
3. **Dependency check.** `npm --prefix server ls bcrypt jsonwebtoken
   cookie-parser express-rate-limit` confirmed the installed set:
   `bcrypt@6.0.0`, `cookie-parser@1.4.7`, `express-rate-limit@8.7.6`,
   `jsonwebtoken@9.0.3`; the earlier install reported 0 vulnerabilities.
4. **Correction recorded.** During verification review, the fixed dummy
   bcrypt hash used for unknown-email logins was found to be invalid and was
   corrected to a valid `$2b$12$…` hash in `authService.js` (visible in the
   committed file), so the timing-equalisation compare path cannot fail on
   a malformed hash.
5. **Git staging review.** `git status` / commit inspection confirmed commit
   `c758287` contains only the 17 intended files (820 insertions, 2 deletions)
   and that Code0 task metadata under `.code0/` is excluded via `.gitignore`
   rather than committed. The branch tracks
   `origin/code0/c-users-acer-code0-plans-phase-3-task-1-authentication-found`;
   `main` was not modified.

### Testing limitations (recorded honestly)

- An earlier **temporary** HTTP verification harness (real Express app, real
  bcrypt/JWT/CSRF behaviour over HTTP, with only the `User` model's
  persistence stubbed in memory) reported **22/22 checks passing** before it
  was deleted, as designed — including register/login happy paths, cookie
  flags, CSRF/Origin rejections, validation failures, duplicate-email
  handling (including a simulated duplicate-key race), and rate limiting.
  The harness was a throwaway script, not a committed test suite.
- An attempted **rerun after deletion failed because the temporary test
  file no longer existed** — so there is currently no runnable automated
  test for this code in the repository, and the 22/22 result cannot be
  reproduced from the committed tree alone. The Jest + Supertest suite that
  would replace it is Phase 5 work and has not been written.
- **Live MongoDB authentication persistence has not been verified.** No
  `server/.env` exists yet, so no real registration/login against MongoDB,
  no live unique-index enforcement, and no `npm start` against a database
  have been observed. The harness stubbed `User.findOne`/`save`.
- This activity claims **no complete or independent security audit**. The
  checks above are functional and review-based; rate limiting is in-memory
  per process, and deployment concerns (proxy `trust-proxy`, HTTPS
  termination, shared rate-limit store) remain Phase 6 items.

### Verification results

| Check | Result |
| --- | --- |
| `node --check` syntax validation (auth files + Phase 2 files under `server/src`) | Pass |
| Source review of auth files (cookie-only JWT, DTO hygiene, middleware chain/order, no out-of-scope routes) | Pass |
| Dependencies present (`bcrypt`, `jsonwebtoken`, `cookie-parser`, `express-rate-limit`; 0 vulnerabilities reported at install) | Pass |
| Invalid dummy bcrypt hash corrected in `authService.js` | Pass (committed file reviewed) |
| Git review: commit `c758287` on feature branch only; `.code0/` excluded; `main` untouched | Pass |
| Temporary HTTP harness (22 checks, `User` persistence stubbed) | Reported 22/22 before deletion; file since deleted, rerun not possible |
| Live MongoDB register/login persistence | **Not tested — no `server/.env` / running MongoDB yet** |
| Complete independent security audit | **Not claimed** |

### Final outcome

CareerTrack now has its authentication foundation on branch
`code0/c-users-acer-code0-plans-phase-3-task-1-authentication-found`: public
CSRF bootstrap, registration with bcrypt hashing, and login with bcrypt
verification, issuing the JWT solely as an HttpOnly cookie (`Secure` in
production, `SameSite=Lax`, expiry-matched `Max-Age`), guarded by signed
double-submit CSRF tokens, Origin validation, input validation,
duplicate-email handling, and per-endpoint rate limiting — all in the approved plan's
modular structure, using the existing two-model schema unchanged. The work
was committed as `c758287` and successfully pushed to the feature branch on
GitHub; `main` was not modified. Logout, the caller's profile, the
`authenticate` middleware, applications, dashboard, frontend, and the
automated test suite remain later-phase work, and live-MongoDB verification
is still outstanding — recorded here as not yet tested rather than claimed.

---

## Activity 5 — Authenticated Sessions and User Profile Endpoint (Phase 3, Task 2)

**Branch:** `code0/c-users-acer-code0-plans-phase-3-task-2-authenticated-sessio`
(based on the Task 1 branch at `f1b4dbe`)
**Commit:** `dad1c7d` — "Add authenticated sessions and user profile endpoint"
(9 files changed, 133 insertions, 8 deletions; pushed to the feature branch on
GitHub; the `main` branch was not modified).

**Files:** `server/src/middleware/authenticate.js` (new),
`server/src/controllers/userController.js` (new),
`server/src/routes/userRoutes.js` (new), plus modifications to
`server/src/utils/authToken.js`, `server/src/utils/authCookie.js`,
`server/src/services/authService.js`, `server/src/controllers/authController.js`,
`server/src/routes/authRoutes.js`, and `server/src/app.js`.

### Objective

Build the protected side of authentication for CareerTrack, following the
approved development plan (Sections 4–5) and limited strictly to Phase 3,
Task 2:

- an **`authenticate` middleware** that verifies the JWT **exclusively from
  the HttpOnly cookie** and derives the acting user (`req.user`) from the
  verified token only;
- **`POST /api/auth/logout`** with authentication, Origin validation, and
  CSRF protection, clearing the auth cookie with identical attributes;
- **`GET /api/users/me`** returning only the authenticated user's safe
  profile — via the shared `toUserDTO`, never exposing the Mongoose document
  or `passwordHash`;
- reuse of the Task 1 utilities and error-handling conventions, preserving
  all existing functionality.

Explicitly out of scope for this task: applications CRUD, dashboard stats,
any frontend change, new dependencies/models/collections/env vars, and the
Jest/Supertest suite (later phases).

### What Code0 helped implement

Code0 implemented authenticated sessions to the objective above:

**JWT verification (`server/src/utils/authToken.js`)**

- Added `verifyAuthToken(token)` beside the existing `issueAuthToken`:
  `jwt.verify` with the algorithm pinned to HS256 (defeating `alg=none` /
  algorithm-confusion downgrades). Verification is used exclusively on the
  cookie token — never on header, query, or body values.

**Authentication middleware (`server/src/middleware/authenticate.js`, new)**

- Reads the token **only** from `req.cookies[AUTH_COOKIE_NAME]`
  (`careertrack_token`); `Authorization` headers, query strings, and bodies
  are never consulted.
- Every failure — missing token, malformed/forged/expired/wrong-secret
  token, unknown or deleted user — returns the identical generic
  `401 UNAUTHORIZED` "Authentication required", so the response never
  reveals which check failed.
- The token subject is validated as a MongoDB ObjectId
  (`mongoose.Types.ObjectId.isValid`) **before** querying, and any
  `CastError` from the lookup is caught locally and converted to the same
  generic 401 — the centralized handler maps `CastError` to 400, which
  would leak validation semantics and break the indistinguishable-401
  guarantee.
- On success it loads the user and assigns the safe DTO:
  `req.user = toUserDTO(user)`. The Mongoose document is never attached to
  the request, so `passwordHash` cannot leak downstream.

**User profile endpoint (`server/src/controllers/userController.js`,
`server/src/routes/userRoutes.js`, new)**

- `GET /api/users/me` behind `authenticate` returns
  `200 { user: req.user }` — the identical DTO shape as register/login
  (`{ id, name, email, createdAt, updatedAt }`), with no password hash and
  no token in the response.
- There is deliberately no `/:id` profile route: the only profile route is
  the caller's own, derived from the verified cookie token.
- GET is a safe method, so no CSRF/Origin checks apply to this route.

**Logout (`server/src/utils/authCookie.js`, `authController.js`,
`authRoutes.js`)**

- Added `clearAuthCookie(res)`: clears `careertrack_token` with the
  identical attributes it was set with, expired immediately (`Max-Age=0`),
  so browsers actually delete it.
- `POST /api/auth/logout` runs `authenticate → originValidation →
  csrfProtection → logout`: unauthenticated callers get 401, foreign
  origins 403, missing/invalid CSRF 403; the happy path responds
  `200 { message: 'Logged out successfully' }` with no token anywhere.
- No rate limiter on logout (the plan limits register/login only).

**Wiring and reuse**

- `server/src/services/authService.js` now also exports the existing
  `toUserDTO` (zero behaviour change), so register, login, and `/me` share
  one safe-profile shape.
- `server/src/app.js` mounts `userRoutes` at `/api/users` after `/api/auth`;
  health route, CORS, cookie parsing, JSON 404 fallthrough, and the
  centralized error handler are unchanged. All Task 1 behaviour is preserved.

### Important code snippets

Copied directly from `server/src/middleware/authenticate.js` (core flow):

```js
    const token = req.cookies ? req.cookies[AUTH_COOKIE_NAME] : undefined;
    if (!token) {
      return next(authenticationRequired());
    }

    let decoded;
    try {
      decoded = verifyAuthToken(token);
    } catch {
      return next(authenticationRequired());
    }

    const subject = decoded ? decoded.sub : undefined;
    if (typeof subject !== 'string' || !mongoose.Types.ObjectId.isValid(subject)) {
      return next(authenticationRequired());
    }

    let user;
    try {
      user = await User.findOne({ _id: subject });
    } catch (err) {
      if (err && err.name === 'CastError') {
        return next(authenticationRequired());
      }
      return next(err);
    }

    if (!user) {
      return next(authenticationRequired());
    }

    req.user = toUserDTO(user);
    return next();
```

Copied directly from `server/src/controllers/userController.js`:

```js
function getMe(req, res) {
  return res.status(200).json({ user: req.user });
}
```

Copied directly from `server/src/utils/authToken.js`:

```js
function verifyAuthToken(token) {
  return jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });
}
```

Copied directly from `server/src/utils/authCookie.js`:

```js
// Logout: clear the auth cookie with the IDENTICAL attributes it was set
// with (otherwise browsers keep the original), expired immediately.
function clearAuthCookie(res) {
  return res.cookie(AUTH_COOKIE_NAME, '', {
    ...getAuthCookieOptions(),
    maxAge: 0,
  });
}
```

Copied directly from `server/src/routes/authRoutes.js`:

```js
// Logout is a mutation on an authenticated session: valid cookie JWT first
// (401 if absent/invalid), then Origin and CSRF checks like every other
// state-changing request. No rate limiter (plan limits register/login only).
router.post('/logout', authenticate, originValidation, csrfProtection, authController.logout);
```

### How the implementation was independently verified

Verification was scoped to what can be checked without a live database, plus
review of the committed code:

1. **Syntax checks.** `node --check` passed for all nine touched files (the
   3 new files and the 6 modified files), and `npm --prefix server ls
   bcrypt jsonwebtoken cookie-parser express-rate-limit` confirmed the
   installed dependency set is unchanged (`bcrypt@6.0.0`,
   `cookie-parser@1.4.7`, `express-rate-limit@8.7.6`, `jsonwebtoken@9.0.3`)
   — this task added no new dependencies.
2. **Source review.** The committed files were re-read to confirm: the JWT
   is read only from the HttpOnly cookie (never headers/query/body);
   verification pins HS256; malformed-ObjectId subjects and lookup
   `CastError`s convert to the generic 401 locally; `req.user` is always the
   safe DTO (the Mongoose document and `passwordHash` never reach request
   handlers or responses); logout clears the cookie with identical
   attributes behind auth + Origin + CSRF; and no out-of-scope surface
   (applications, dashboard, frontend) was introduced.
3. **Temporary HTTP harness.** A throwaway harness exercised the real
   Express app (real bcrypt, JWT sign/verify, `authenticate`, CSRF, Origin,
   and rate-limit logic) over HTTP on an ephemeral port, with only the
   `User` model's persistence (`findOne`/`save`) stubbed by an in-memory
   map. It reported **24/24 checks passing**, including: `/users/me` happy
   path returning the identical DTO shape with no hash/token leakage;
   identical generic 401s for missing, garbage, wrong-secret, expired,
   header-only, query-only, unknown-user, and deleted-user cases; a
   correctly-signed token with a malformed-ObjectId subject returning the
   same generic 401 (not 400, no `CastError` text); a simulated lookup
   `CastError` converted locally to the same 401; `/api/users/<id>`
   returning 404; the logout 401/403/403 chain and happy-path cookie
   clearing; and a Task 1 regression pass (health, login, identical login
   401s, duplicate-email 409). The harness was deleted after use, as
   designed.
4. **Git review.** Commit `dad1c7d` contains exactly the 9 planned files
   (3 new, 6 modified) on the feature branch; the branch tracks its origin
   counterpart, and `main` was not modified. (One process note: this task
   branch was initially created from `main` without the Task 1 commits; it
   was fast-forwarded onto the Task 1 branch tip `f1b4dbe` before
   implementation, with no source changes made by that step.)

### Testing limitations and security considerations

- **No live MongoDB integration was tested.** There is still no
  `server/.env`, so the harness stubbed `User.findOne`/`save` in memory.
  Real query behaviour, real ObjectId cast behaviour against MongoDB, and
  `npm start` against a database remain unverified — the malformed-ObjectId
  handling is verified at the middleware-logic level (pre-validation plus a
  simulated `CastError`), not against a running database.
- **No permanent Jest/Supertest test suite was added in this task.**
  `npm --prefix server test` remains the Phase 5 placeholder; the 24/24
  harness result is therefore a one-off verification outcome, not a
  reproducible committed test suite (a rerun after the harness deletion
  would fail because the temporary file no longer exists).
- **Stateless-JWT limitation (stated honestly):** logout deletes the
  client's cookie but does not invalidate a copied token server-side — a
  stolen token remains technically valid until its expiry (7-day default).
  There is no token blocklist (no new collection, per the approved plan's
  two-collection constraint). Partial mitigation already in place: deleting
  the user record cuts off their tokens immediately, because
  `authenticate` loads the user on every request.
- **No production readiness is claimed.** This activity covers only the
  authenticated-session endpoints. Production concerns from earlier
  activities remain open (HTTPS termination, a real `JWT_SECRET` with
  `NODE_ENV=production` for `Secure` cookies, proxy trust handling, shared
  rate-limit store), and no complete or independent security audit has been
  performed — the checks above are functional and review-based.

### Verification results

| Check | Result |
| --- | --- |
| `node --check` syntax validation (3 new + 6 modified files) | Pass |
| Dependencies unchanged (`bcrypt`, `jsonwebtoken`, `cookie-parser`, `express-rate-limit`); no new packages | Pass |
| Source review (cookie-only JWT, HS256 pinning, malformed-ObjectId/CastError → generic 401, DTO-only `req.user`, logout chain, no out-of-scope routes) | Pass |
| Temporary HTTP harness (24 checks, `User` persistence stubbed in memory) | Reported 24/24 before deletion; file since deleted |
| Task 1 regressions within harness (health, register/login, duplicate email, error shapes) | Pass (within harness) |
| Live MongoDB authentication/session persistence | **Not tested — no `server/.env` / running MongoDB yet** |
| Permanent automated test suite | **Not added in this task (Phase 5)** |

### Final outcome

CareerTrack now has authenticated sessions on branch
`code0/c-users-acer-code0-plans-phase-3-task-2-authenticated-sessio`: an
`authenticate` middleware that accepts the JWT only from the HttpOnly cookie
(HS256-pinned verification, generic indistinguishable 401s including for
malformed-ObjectId subjects, safe DTO assigned to `req.user`),
`POST /api/auth/logout` that clears the cookie behind authentication, Origin
validation, and CSRF protection, and `GET /api/users/me` returning only the
caller's safe profile. All Task 1 behaviour is preserved, and exactly the
9 planned files changed. The work was committed as `dad1c7d` and pushed to
the feature branch; `main` was not modified. Applications CRUD, dashboard,
frontend, and the automated test suite remain later-phase work, live-MongoDB
verification is still outstanding, and the application as a whole is not
complete or production-ready — recorded here as such rather than claimed.

---

## Summary

| Activity | Deliverable | Verified without a live database | Still pending |
| --- | --- | --- | --- |
| 1. MongoDB connection configuration | `server/src/config/db.js` | Syntax, missing-URI fail-fast, connect-before-listen ordering, no hardcoded credentials | Live connection to a real MongoDB instance |
| 2. User & Application models | `server/src/models/User.js`, `server/src/models/Application.js` | Syntax/load, schema rules, enums/defaults, indexes, immutability | Live writes/reads and index enforcement |
| 3. Express app, startup & error handling | `server/src/app.js`, `server/src/server.js`, `server/src/middleware/errorHandler.js`, `server/package.json`, `server/server.js` (shim) | Health route, CORS, JSON 404, malformed-JSON 400, all error classifications, startup-failure exit 1, import safety | Successful `npm start` against a live MongoDB (needs `server/.env`) |
| 4. Authentication foundation (Phase 3, Task 1) | `server/src/config/auth.js`, `services/authService.js`, `controllers/authController.js`, `routes/authRoutes.js`, auth middleware & utils, `app.js` wiring, new dependencies (commit `c758287`, feature branch) | Syntax across `server/src`, dependencies present, source review (cookie-only JWT, DTO hygiene, middleware order), dummy-hash correction, staging review (`.code0/` excluded); earlier temporary HTTP harness reported 22/22 before deletion | Live MongoDB register/login persistence (needs `server/.env`); reproducible automated tests (Phase 5); no security audit claimed |
| 5. Authenticated sessions & user profile (Phase 3, Task 2) | `server/src/middleware/authenticate.js`, `controllers/userController.js`, `routes/userRoutes.js`, `authToken`/`authCookie`/`authService`/`authController`/`authRoutes`/`app.js` modifications (commit `dad1c7d`, feature branch) | Syntax checks (9 files), unchanged dependencies, source review (cookie-only HS256 JWT, malformed-ObjectId/CastError → generic 401, DTO-only `req.user`, logout chain); temporary HTTP harness reported 24/24 before deletion | Live MongoDB session persistence (needs `server/.env`); permanent Jest/Supertest suite (Phase 5); stateless-token caveat (copied token valid until expiry); no security audit claimed |

No application source code was modified in the writing of this document.
