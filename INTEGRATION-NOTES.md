# ResearchHub

ResearchHub is a collaborative research workspace built to help researchers organize projects, coordinate teams, manage research resources, and track project activity in one place.

The application uses a React, JavaScript/JSX and Vite frontend with an Express and MongoDB backend.

Email/password registration and login use backend email verification codes. Google and GitHub sign-in use Firebase ID-token verification. The local frontend configuration is present; email flows require a replacement Gmail App Password entered locally, and social login requires Firebase Admin credentials through Application Default Credentials or a secure deployment secret. No sample workspace records are loaded.

## Features

- **Authentication and profiles** — account registration and login, profile information, and supported authentication providers configured by the backend.
- **Projects** — create and manage research projects, view project details, and collaborate with project members.
- **Tasks** — create, assign, update and track project tasks.
- **Teams and invitations** — manage project collaboration and team invitations.
- **Milestones** — define project milestones, due dates and statuses, and view project progress.
- **Documents** — upload and manage research documents and document versions.
- **Datasets** — upload and manage project datasets.
- **References** — organize research references associated with projects.
- **Messages and collaboration** — communicate with other workspace members.
- **Activity** — view recorded workspace activity.
- **Contribution tracking** — view member contributions derived from project tasks and research resources.
- **Calendar** — view project-related dates and deadlines.
- **Analytics and AI assistance** — access the analytics and AI features enabled by the configured backend.
- **Administration** — authorized administrators can manage users, projects, teams, documents and platform activity.
- **Responsive interface** — light workspace interface with desktop, tablet and mobile layout support.

> Available actions depend on the signed-in user's role and project-level permissions. Some features also depend on backend configuration and the data available in a project.

## Technology stack

### Frontend
- React
- JavaScript and JSX
- Vite
- Tailwind CSS
- React Router/state-driven application navigation
- Lucide icons
- Framer Motion

### Backend
- Node.js
- Express
- MongoDB
- Mongoose
- JWT-based API authentication

## Project structure

```text
ResearchHub/
├── backend/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── services/
│   └── package.json
└── README.md
```

## Requirements

- Node.js (LTS recommended)
- npm
- MongoDB database (local MongoDB or MongoDB Atlas)
- API keys and provider credentials for any optional integrations enabled in your backend

## Run the application locally

Run the backend and frontend in separate terminals.

### 1. Backend

```bash
cd backend
npm install
```

Configure the ignored local file `backend/.env` with the values required by the backend. Do not commit or share credentials.
Email verification requires `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, and `EMAIL_FROM`. The previously exposed Gmail App Password must not be reused; `EMAIL_PASS` is intentionally left blank until a replacement is entered locally. Firebase Admin uses `FIREBASE_PROJECT_ID` plus either Application Default Credentials (`GOOGLE_APPLICATION_CREDENTIALS` locally) or `FIREBASE_SERVICE_ACCOUNT_JSON` configured as a secure deployment secret.

Start the backend:

```bash
npm run dev
```

The API is configured to run at:

```text
http://localhost:5000
```

Use the port configured in your backend environment if it differs.

### 2. Frontend

Open a second terminal:

```bash
cd frontend
npm install
```

If needed, set `VITE_API_URL` in the ignored local file `frontend/.env`. For the default local setup:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

## Environment variables and secrets

- Keep real credentials in local `.env` files.
- Keep local `.env` files out of version control; this project does not maintain `.env.example` templates.
- Never commit MongoDB credentials, JWT secrets, OAuth client secrets, email credentials, API keys, access tokens, or private certificates.
- Rotate any credential that has previously been exposed.
- Configure optional services using the backend's required environment variable names and the corresponding provider setup.

## Build the frontend

```bash
cd frontend
npm run build
```

To run the frontend development server:

```bash
npm run dev
```

## Before publishing or deploying

1. Confirm that `backend/.env` and `frontend/.env` are ignored by Git.
2. Confirm local `.env` files are ignored and contain the deployment's current credentials.
3. Rotate any previously exposed credentials.
4. Configure production MongoDB, JWT and third-party provider settings.
5. Set the frontend API URL to the deployed backend.
6. Configure CORS and HTTPS for the production domains.
7. Test authentication, role permissions and the main project workflows in the deployment environment.

## Notes

- The frontend and backend must both be running for API-backed features to work locally.
- Feature availability depends on the backend routes, environment configuration, permissions and stored data.
- The frontend README in `frontend/README.md` contains frontend-specific development commands.
