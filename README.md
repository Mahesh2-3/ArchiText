# ArchiText

ArchiText turns a project idea into an editable, visual software architecture. Describe what you want to build, refine the generated blueprint through conversation, and export the result to share or use as a starting point for implementation.

> **Note:** AI-generated architecture is a starting point. Review design, security, and operational decisions before using them in a production system.

## Contents

- [Preview](#preview)
- [Features](#features)
- [How it works](#how-it-works)
- [Technology](#technology)
- [Project structure](#project-structure)
- [Requirements](#requirements)
- [Run locally](#run-locally)
- [Environment variables](#environment-variables)
- [API overview](#api-overview)
- [Security & hardening](#security--hardening)
- [Validation](#validation)
- [Deployment notes](#deployment-notes)

## Preview

![ArchiText workspace showing an interactive architecture diagram alongside the AI Project Chat panel](client/public/screenshots/hero.png)

## Features

- **Architecture generation:** Create a project and describe its goals to generate an initial architecture with AI.
- **Four diagram layouts:** View architectures as a tree, timeline, radial diagram, or flowchart.
- **Upgraded AI chat panel:** Request changes with an auto-resizing prompt composer (`Enter` to send, `Shift+Enter` for newline), clickable starter prompts, loading skeletons, animated typing indicator, jump-to-latest scroll button, message timestamps, Markdown rendering, copy buttons, and retry controls for failed requests.
- **Project history:** Reopen and manage saved projects and their conversations.
- **Interactive canvas:** Explore and adjust diagram nodes and connections in the browser.
- **Export:** Download the current architecture as PNG, SVG, PDF, or JSON.
- **Account tools:** Register with email OTP verification, sign in, reset or change a password, update profile details, and manage saved data.
- **Responsive interface:** Resizable panel workspace on desktop and slide-over panels on smaller screens.
- **Theme selection:** Switch across 7 built-in color themes.

## How it works

1. Create an account and verify your email with a 6-digit OTP.
2. Start a project with a title and description.
3. ArchiText selects a suitable diagram layout (`tree`, `timeline`, `radial`, or `flowchart`) and generates an initial architecture via Groq.
4. Explore the result on the React Flow canvas and use the Project Chat panel to request refinements.
5. Revisit saved projects or export the architecture as PNG, SVG, PDF, or JSON.

The generated architecture and project conversations are stored in MongoDB. AI generation and refinement are handled by the server using the Groq API.

## Technology

| Area | Technologies |
| --- | --- |
| Web application | Next.js 16, React 19 (with React Compiler) |
| Styling | Tailwind CSS 4, `@tailwindcss/typography` |
| Diagram canvas | React Flow (`@xyflow/react`) |
| Diagram layout | Dagre and custom layout helpers |
| Client state | Zustand |
| API server | Node.js 20+, Express 5 |
| Data store | MongoDB with Mongoose 9 |
| AI | Groq SDK (`llama-3.3-70b-versatile`) |
| Authentication | JWT (`HttpOnly` cookie + Bearer fallback), bcrypt password hashing |
| Logging & docs | Winston (daily rotate in dev), Swagger UI / OpenAPI |

## Project structure

```text
.
├── client/                 # Next.js web application (see client/README.md)
│   ├── .env.example        # Client environment template
│   ├── middleware.js       # Route protection middleware
│   └── app/
│       ├── api/            # Client-side API helpers
│       ├── Components/     # Shared components (MessageCard, MindMapLabels, etc.)
│       ├── Helpers/        # Diagram generators, layout helpers, icons, toasts
│       ├── home/           # Resizable project workspace
│       ├── settings/       # Profile, history, and legal pages
│       ├── store/          # Zustand application and theme stores
│       └── ui/             # Sidebar, Conversation chat panel, MindMap canvas
├── server/                 # Express API server (see server/README.md)
│   ├── .env.example        # Server environment template
│   ├── Controllers/        # Auth, project, message, and user logic
│   ├── lib/                # MongoDB connection, logger, Swagger setup
│   ├── middleware/         # Auth, ownership, rate limiting, validation
│   ├── models/             # Mongoose schemas (User, Project, Message, Otp)
│   ├── prompts/            # AI system prompts for each diagram layout
│   ├── routes/             # Auth and protected API routes
│   ├── services/           # Groq AI client
│   ├── utils/              # Security helpers (OTP hashing, escaping, user sanitizing)
│   └── __tests__/          # Jest + Supertest test suite
└── LOG.md                  # Change and audit log
```

## Requirements

- Node.js 20.9 or later and npm
- A MongoDB database (local or Atlas)
- A Groq API key
- SMTP credentials (Gmail App Password or compatible) for OTP verification and password-reset emails

## Run locally

Open two terminals from the repository root.

### 1. Configure the environment

Copy the provided example files and fill in your values (never commit real `.env` files):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

See [Environment variables](#environment-variables) for details.

### 2. Install and start the API server

```bash
cd server
npm install
npm run dev
```

By default, the server listens on `http://localhost:5000`. Check `http://localhost:5000/health` to confirm it is running.

### 3. Install and start the web application

In a second terminal:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Environment variables

### `server/.env` (template: [`server/.env.example`](server/.env.example))

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string. |
| `JWT_SECRET` | Yes | Strong random secret used to sign and verify JWTs. |
| `GROQ_API_KEY` | Yes | API key used for architecture generation and chat. |
| `PORT` | No | HTTP port. Defaults to `5000`. |
| `NODE_ENV` | No | `development`, `test`, or `production`. |
| `LOG_LEVEL` | No | Winston log level. Defaults to `info`. |
| `FRONTEND_URL` | Recommended | Primary frontend origin allowed by CORS (e.g. `http://localhost:3000`). |
| `ALLOWED_ORIGINS` | No | Comma-separated list of additional allowed CORS origins. |
| `EMAIL_USER` | For email flows | SMTP account used for OTP and password-reset emails. |
| `EMAIL_PASS` | For email flows | SMTP password or app password. |

### `client/.env` (template: [`client/.env.example`](client/.env.example))

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Yes | Base URL of the API server without a trailing slash (e.g. `http://localhost:5000`). |

Restart the relevant server after changing environment variables. Only put browser-safe values in `NEXT_PUBLIC_*` variables.

## API overview

Routes are mounted at the server root (no `/api` prefix). Interactive OpenAPI documentation is available at `http://localhost:5000/api-docs`.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Health and uptime check. |
| `POST` | `/send-register-otp` | Public, rate-limited | Send a 6-digit registration verification OTP. |
| `POST` | `/register` | Public, rate-limited | Register with name, email, password, and OTP. |
| `POST` | `/login` | Public, rate-limited | Sign in and issue the authentication cookie/token. |
| `POST` | `/logout` | Public | Clear the authentication cookie. |
| `POST` | `/forgot-password` | Public, rate-limited | Start password reset (returns generic message). |
| `POST` | `/reset-password` | Public, rate-limited | Reset password with email, OTP, and new password. |
| `POST` | `/ai-chat/:id` | Authenticated; owner | Send a prompt and update project architecture. |
| `GET` | `/project` | Authenticated | List signed-in user's projects (paginated). |
| `POST` | `/project` | Authenticated | Create a project and generate initial architecture. |
| `GET` | `/project/structure/:id` | Authenticated; owner | Retrieve a project's architecture JSON. |
| `GET` | `/project/history` | Authenticated | Retrieve project history. |
| `DELETE` | `/project/:id` | Authenticated; owner | Delete a project and its messages. |
| `GET` | `/messages/:projectId` | Authenticated; owner | Retrieve messages for a project. |
| `PUT` | `/user/profile` | Authenticated | Update profile name. |
| `PUT` | `/user/password` | Authenticated, rate-limited | Change password with current password. |
| `POST` | `/user/send-otp` | Authenticated, rate-limited | Send password-reset OTP to the signed-in user's email. |
| `POST` | `/user/reset-password` | Authenticated, rate-limited | Reset password for the signed-in user with OTP. |
| `DELETE` | `/user/data` | Authenticated | Delete all saved projects and messages for the user. |

## Security & hardening

- **Strict CORS allowlist:** Only `http://localhost:3000`, `https://archi-text.vercel.app`, `FRONTEND_URL`, and explicit `ALLOWED_ORIGINS` entries are permitted.
- **OTP security:** 6-digit OTPs generated with `crypto.randomInt`, stored as SHA-256 hashes, and verified with `crypto.timingSafeEqual`.
- **Sanitized responses & emails:** Password hashes and reset OTP fields are stripped from API responses; user names and links are HTML-escaped in emails.
- **Rate limiting & validation:** Request validation with `express-validator`, ObjectId ownership checks, clamped pagination, `authLimiter` on auth/password routes, `apiLimiter` on `/project`, `/messages`, `/user`, and `/ai-chat`, and `aiChatLimiter` per user on AI endpoints.
- **HTTPS-aware cookies:** Server sets `SameSite=None; Secure` only when `NODE_ENV=production` over HTTPS; client middleware cookie uses `SameSite=Lax` (plus `; Secure` on HTTPS).
- **Non-root container:** The server `Dockerfile` runs as the `node` user.

## Validation

```bash
# Client lint & build
cd client
npm run lint
npm run build

# Server tests (requires network or cached MongoDB binary for mongodb-memory-server)
cd server
npm test
```

## Deployment notes

- Set `NEXT_PUBLIC_API_URL` on the client host and `FRONTEND_URL` (plus optional `ALLOWED_ORIGINS`) on the server host.
- Ensure HTTPS is enabled in production so cross-origin `SameSite=None; Secure` cookies work reliably.
- Keep `MONGODB_URI`, `JWT_SECRET`, `GROQ_API_KEY`, and SMTP credentials strictly server-side.
- The server includes both a `Dockerfile` and `vercel.json`. Verify `/health` after deployment.
