# ArchiText Server

The Express API backend for **ArchiText**, powering authentication, project persistence, conversation history, and AI-driven architecture generation using MongoDB and the Groq SDK.

## Tech Stack

- **Runtime:** Node.js 20+ (ES Modules)
- **Framework:** Express 5
- **Database:** MongoDB with Mongoose 9
- **AI Integration:** Groq SDK (`llama-3.3-70b-versatile`)
- **Authentication:** JWT (`HttpOnly` cookie + `Authorization: Bearer` fallback) & `bcrypt`
- **Security:** `helmet`, strict `cors`, `express-rate-limit`, `express-validator`, SHA-256 hashed OTPs with `crypto.timingSafeEqual`
- **Email:** Nodemailer (SMTP)
- **Logging:** Winston (with daily rotate files outside production)
- **API Docs:** Swagger UI / OpenAPI (`GET /api-docs`)
- **Testing:** Jest, Supertest, `mongodb-memory-server`

## Getting Started

### Prerequisites

- Node.js 20+ and npm
- MongoDB database (local or Atlas)
- Groq API key from [console.groq.com](https://console.groq.com/)
- SMTP credentials (e.g. Gmail App Password) for registration and password-reset OTP emails

### Setup

1. Install dependencies:
   ```bash
   cd server
   npm install
   ```

2. Create your `.env` file from the template:
   ```bash
   cp .env.example .env
   ```

3. Fill in the required environment variables (see below).

4. Start the server:
   ```bash
   npm run dev     # Development (nodemon)
   node main.js    # Production
   ```

The server listens on `http://localhost:5000` by default.
- Health check: `GET http://localhost:5000/health`
- Swagger docs: `http://localhost:5000/api-docs`

## Environment Variables

Template: [`server/.env.example`](.env.example)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `5000` | HTTP port. |
| `NODE_ENV` | No | `development` | `development`, `test`, or `production`. |
| `LOG_LEVEL` | No | `info` | Winston logging level. |
| `FRONTEND_URL` | Recommended | — | Allowed CORS origin and link base for emails (e.g. `http://localhost:3000`). |
| `ALLOWED_ORIGINS` | No | — | Comma-separated list of additional allowed CORS origins. |
| `MONGODB_URI` | Yes | — | MongoDB connection string. |
| `JWT_SECRET` | Yes | — | Secret key used to sign/verify JWTs (use a strong random value). |
| `GROQ_API_KEY` | Yes | — | Groq API key for layout selection and architecture generation. |
| `EMAIL_USER` | For emails | — | SMTP username/email address. |
| `EMAIL_PASS` | For emails | — | SMTP password or app password. |

## API Endpoints

Routes are mounted at root (no `/api` prefix).

### Public & Authentication

| Method | Path | Rate Limit | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | None | Health status and uptime. |
| `POST` | `/send-register-otp` | `authLimiter` | Send a 6-digit registration OTP email. |
| `POST` | `/register` | `authLimiter` | Validate input, verify hashed OTP, and create account. |
| `POST` | `/login` | `authLimiter` | Authenticate user, set `HttpOnly` cookie, return sanitized user + token. |
| `POST` | `/logout` | None | Clear authentication cookie. |
| `POST` | `/forgot-password` | `authLimiter` | Send password-reset OTP (generic response prevents user enumeration). |
| `POST` | `/reset-password` | `authLimiter` | Reset password using email, 6-digit OTP, and strong new password. |

### Protected (requires `token` cookie or `Bearer` token)

| Method | Path | Rate Limit | Description |
| --- | --- | --- | --- |
| `POST` | `/ai-chat/:id` | `apiLimiter`, `aiChatLimiter` | Validate `userMsg` (1–4000 chars), call Groq, save messages & updated architecture (owner only). |
| `GET` | `/project` | `apiLimiter` | List user's projects (`page >= 1`, `1 <= limit <= 100`). |
| `POST` | `/project` | `apiLimiter` | Choose layout (`tree`, `timeline`, `radial`, `flowchart`) and generate initial architecture. |
| `GET` | `/project/structure/:id` | `apiLimiter` | Get project architecture JSON (owner only). |
| `GET` | `/project/history` | `apiLimiter` | Get all projects for the user. |
| `DELETE` | `/project/:id` | `apiLimiter` | Delete project and cascade its messages (owner only). |
| `GET` | `/messages/:projectId` | `apiLimiter` | Get ordered messages for a project (owner only). |
| `PUT` | `/user/profile` | `apiLimiter` | Update profile name (validated). |
| `PUT` | `/user/password` | `apiLimiter`, `authLimiter` | Change password with old password verification. |
| `POST` | `/user/send-otp` | `apiLimiter`, `authLimiter` | Send reset OTP to the authenticated user's own email. |
| `POST` | `/user/reset-password` | `apiLimiter`, `authLimiter` | Reset the authenticated user's password with OTP. |
| `DELETE` | `/user/data` | `apiLimiter` | Delete all projects and messages owned by the user. |

## Scripts & Testing

```bash
npm run dev            # Start server with nodemon
npm test               # Run Jest tests
npm run test:watch     # Run Jest in watch mode
npm run test:coverage  # Generate coverage report
```

> Note: `npm test` uses `mongodb-memory-server`, which requires network access on first run (or a pre-cached MongoDB binary).

## Project Structure

```text
server/
├── .env.example        # Environment variable template
├── Dockerfile          # Production container (runs as non-root `node` user)
├── vercel.json         # Vercel serverless config
├── main.js             # Express app setup, security middleware, route mounting
├── Controllers/        # Auth, Project, Message, User business logic
├── lib/                # MongoDB connection, Winston logger, Swagger spec
├── middleware/         # auth, checkOwnership, rateLimit, validation
├── models/             # User, Project, Message, Otp Mongoose schemas
├── prompts/            # System prompts (decider, tree, timeline, radial, flowchart)
├── routes/             # Express route handlers
├── services/           # Groq AI integration
├── utils/              # Security helpers (OTP generation/hashing, HTML escape, sanitizeUser)
└── __tests__/          # Jest setup and authentication tests
```

## Security Notes

- **CORS:** Allows only `http://localhost:3000`, `https://archi-text.vercel.app`, `FRONTEND_URL`, and comma-separated `ALLOWED_ORIGINS`.
- **Cookies:** Uses `SameSite=None; Secure` only when `NODE_ENV === "production"` over HTTPS (`req.secure` or `x-forwarded-proto: https`); otherwise uses `SameSite=Lax`.
- **OTP & passwords:** OTPs use `crypto.randomInt`, are stored as SHA-256 hashes, and are verified with `crypto.timingSafeEqual`. Password fields and reset OTP fields are stripped from all API responses.
- **Validation:** All auth, profile, password, AI chat, and ObjectId inputs are validated; pagination is clamped.
- **Email safety:** User-supplied names and links are HTML-escaped in outgoing email templates. No hardcoded SMTP fallback credentials are used.
