# ResearchHub Frontend

The ResearchHub frontend is a React application written in JavaScript and JSX, powered by Vite. It provides the user interface for the ResearchHub collaborative research workspace and communicates with the Express backend through the configured API base URL.

Email/password registration and login use email verification codes from the backend. Google and GitHub sign-in use Firebase. Private workspace pages require a valid ResearchHub JWT; public Crossref search is available without signing in.

## Main areas

- Overview dashboard
- Projects and project details
- Tasks and milestones
- Teams and invitations
- Documents, datasets and references
- Messages and collaboration
- Activity and contribution tracking
- Calendar and analytics
- AI assistant
- Profile and settings
- Role-restricted administration pages

The interface uses a light workspace theme and responsive layouts for desktop, tablet and mobile screens. Until authentication is configured, private workspace pages remain unavailable; public Crossref publication search is still available.

## Requirements

- Node.js (LTS recommended)
- npm
- The ResearchHub backend running and reachable

## Install dependencies

From the repository root:

```bash
cd frontend
npm install
```

## Configure the API URL

If the backend API uses a different address, set `VITE_API_URL` in the ignored local file `frontend/.env`. The default is:

```env
VITE_API_URL=http://localhost:5000/api
```

If the backend uses a different host, port or API prefix, update this value accordingly. Vite exposes client-side environment variables prefixed with `VITE_`; do not put secrets in frontend environment variables.

## Start the development server

```bash
npm run dev
```

Vite prints the local development URL in the terminal. The default is usually:

```text
http://localhost:5173
```

## Production build

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

## Source layout

```text
src/
├── components/
│   └── layout/
├── context/
├── pages/
│   ├── auth/
│   └── ...
├── services/
├── App.jsx
└── index.css
```

- `components/` contains reusable UI components and application layout.
- `context/` contains shared application state such as authentication.
- `pages/` contains feature pages.
- `services/` contains API integration.
- `App.jsx` coordinates authentication, navigation and page rendering.
- `index.css` contains global styles and Tailwind configuration.

## Development notes

- Start the backend separately before testing API-backed features.
- Email authentication requires valid SMTP settings in `backend/.env`. The previously exposed Gmail App Password must not be reused; enter a replacement locally.
- Social sign-in requires Firebase web settings in `frontend/.env` and Firebase Admin credentials on the backend, supplied through Application Default Credentials or a secure deployment secret.
- Keep API requests inside the existing service layer where practical.
- Preserve existing authentication and role/project permission checks when changing pages.
- Do not commit `.env` files, API keys, tokens or other secrets.
- Test important screens at desktop, tablet and mobile widths after changing shared layout components.
