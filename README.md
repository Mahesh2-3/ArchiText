# ArchiText

ArchiText turns a project idea into an editable, visual software architecture. Describe what you want to build, refine the generated blueprint through conversation, and export the result to share or use as a starting point for implementation.

> **Note:** AI-generated architecture is a starting point. Review design, security, and operational decisions before using them in a production system.

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [How it works](#how-it-works)
- [Technology](#technology)
- [Project structure](#project-structure)
- [Requirements](#requirements)
- [Run locally](#run-locally)
- [Environment variables](#environment-variables)
- [API overview](#api-overview)
- [Validation](#validation)
- [Deployment notes](#deployment-notes)

## Features

- **Architecture generation:** Create a project and describe its goals to generate an initial architecture with AI.
- **Four diagram layouts:** View architectures as a tree, timeline, radial diagram, or flowchart.
- **Iterative AI chat:** Ask follow-up questions or request changes; generated updates are saved to the project.
- **Project history:** Reopen and manage saved projects and their conversations.
- **Interactive canvas:** Explore and adjust diagram nodes and connections in the browser.
- **Export:** Download the current architecture as PNG, SVG, PDF, or JSON.
- **Account tools:** Register with email verification, sign in, reset or change a password, update profile details, and manage saved data.
- **Responsive interface:** Use a resizable workspace on desktop and a panel-based layout on smaller screens.
- **Theme selection:** Switch the interface theme.

## Screenshots

<!-- Add screenshots when available. Suggested paths are under docs/screenshots/. -->

| Landing page | Project workspace |
| --- | --- |
| <!-- Add landing-page screenshot here --> | <!-- Add workspace screenshot here --> |

| Architecture export or diagram |
| --- |
| <!-- Add diagram screenshot here --> |

## How it works

1. Create an account and verify your email.
2. Start a project with a title and description.
3. ArchiText selects a suitable diagram layout and asks the AI service to generate an architecture.
4. Explore the result on the diagram canvas and use project chat to request refinements.
5. Revisit saved projects or export the architecture in your preferred format.

The generated architecture and project conversations are stored in MongoDB. AI generation and refinement are handled by the server using the Groq API.

## Technology

| Area | Technologies |
| --- | --- |
| Web application | Next.js, React |
| Styling | Tailwind CSS |
| Diagram canvas | React Flow (`@xyflow/react`) |
| Diagram layout | Dagre and project-specific layout helpers |
| Client state | Zustand |
| API server | Node.js, Express |
| Data store | MongoDB with Mongoose |
| AI | Groq SDK with `llama-3.3-70b-versatile` |
| Authentication | JWT in an HTTP-only cookie; bcrypt password hashing |
| API documentation | Swagger UI / OpenAPI |

## Project structure

```text
.
├── client/                 # Next.js web application
│   └── app/
│       ├── api/            # Client-side API functions
│       ├── Components/     # Shared interface components
│       ├── Helpers/        # Diagram generation and layout helpers
│       ├── home/           # Project workspace
│       ├── settings/       # Profile, history, and legal pages
│       ├── store/          # Zustand application and theme state
│       └── ui/             # Sidebar, conversation, and diagram canvas
└── server/                 # Express API
    ├── Controllers/        # Account, project, and message logic
    ├── middleware/         # Authentication, validation, ownership, limits
    ├── models/             # Mongoose schemas
    ├── prompts/            # AI prompts for diagram layouts
    ├── routes/             # Authentication and application endpoints
    ├── services/           # Groq integration
    └── __tests__/          # Server tests
```

## Requirements

- Node.js 20.9 or later and npm
- A MongoDB database (local or hosted)
- A Groq API key
- SMTP credentials for email verification and password-reset emails

## Run locally

Open two terminals from the repository root.

### 1. Configure the environment

Create `server/.env` and `client/.env.local` as described in [Environment variables](#environment-variables). These files are ignored by Git; do not commit secrets.

### 2. Install and start the API server

```bash
cd server
npm install
npm run dev
```

By default, the server listens on `http://localhost:5000`. Check `http://localhost:5000/health` to confirm it is responding.

### 3. Install and start the web application

In a second terminal:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Environment variables

### `server/.env`

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string. |
| `JWT_SECRET` | Yes | Secret used to sign and verify authentication tokens. Use a strong, unique value. |
| `GROQ_API_KEY` | Yes | API key used for architecture generation and chat. |
| `PORT` | No | HTTP port. Defaults to `5000`. |
| `FRONTEND_URL` | Recommended | Frontend origin allowed by CORS, for example `http://localhost:3000`. |
| `EMAIL_USER` | For email flows | SMTP account used to send verification and password-reset messages. |
| `EMAIL_PASS` | For email flows | SMTP password or provider app password. |
| `NODE_ENV` | No | Set to `production` when deploying in a production environment. |

Example:

```dotenv
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
MONGODB_URI=
JWT_SECRET=
GROQ_API_KEY=
EMAIL_USER=
EMAIL_PASS=
```

### `client/.env.local`

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Yes | Base URL of the server, without a trailing slash. For local development, use `http://localhost:5000`. |

Example:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Restart the relevant development server after changing environment variables. Only put values in `NEXT_PUBLIC_*` variables that are safe to expose to browsers.

## API overview

The Express server exposes routes at its root (for example, `/login`), not under an `/api` prefix. Interactive OpenAPI documentation is available at `http://localhost:5000/api-docs` when the server is running.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Health and uptime check. |
| `POST` | `/send-register-otp` | Public, rate-limited | Send a registration verification code. |
| `POST` | `/register` | Public, rate-limited | Register with account details and verification code. |
| `POST` | `/login` | Public, rate-limited | Sign in and set the authentication cookie. |
| `POST` | `/logout` | Public | Clear the authentication cookie. |
| `POST` | `/forgot-password` | Public, rate-limited | Start the password-reset flow. |
| `POST` | `/reset-password` | Public, rate-limited | Reset a password using the reset code. |
| `POST` | `/ai-chat/:projectId` | Authenticated; project owner | Send a prompt and update the project architecture. |
| `GET` | `/project` | Authenticated | List the signed-in user's projects. |
| `POST` | `/project` | Authenticated | Create a project and generate its initial architecture. |
| `GET` | `/project/structure/:id` | Authenticated; project owner | Retrieve a project's architecture. |
| `GET` | `/project/history` | Authenticated | Retrieve project history. |
| `DELETE` | `/project/:id` | Authenticated; project owner | Delete a project. |
| `GET` | `/messages/:projectId` | Authenticated; project owner | Retrieve a project's conversation. |
| `PUT` | `/user/profile` | Authenticated | Update profile details. |
| `PUT` | `/user/password` | Authenticated | Change the current password. |
| `POST` | `/user/send-otp` | Authenticated | Send a password-reset code for the account. |
| `POST` | `/user/reset-password` | Authenticated | Reset the account password with a code. |
| `DELETE` | `/user/data` | Authenticated | Delete the user's saved data. |

Protected endpoints use the `token` HTTP-only cookie set at sign-in. Requests for project resources are checked against project ownership.

## Validation

Run the frontend lint check:

```bash
cd client
npm run lint
```

Build the frontend for deployment:

```bash
cd client
npm run build
```

Run the server test suite:

```bash
cd server
npm test
```

## Deployment notes

- Configure the client and server environment variables in the respective hosting environments.
- Set `NEXT_PUBLIC_API_URL` to the deployed server's public base URL and configure `FRONTEND_URL` to the deployed client origin.
- Ensure the API host accepts the frontend origin and supports credentialed requests so the authentication cookie works.
- Keep MongoDB and Groq credentials server-side. Never expose them through client-side environment variables.
- The server includes a `Dockerfile` and a Vercel configuration; adapt deployment settings and verify the `/health` endpoint in the target environment.
