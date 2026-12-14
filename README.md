# ResearchHub – Research Collaboration Platform

ResearchHub is a web-based collaboration platform designed to help students, researchers, professors and research teams manage academic projects in one place. It provides tools for project planning, team coordination, task management, research resource sharing and communication.

The goal is to make research collaboration easier by bringing project activities and resources together in a single workspace.

## Project Links

- **Live Application:** [https://researchhub-ft2l.onrender.com/](https://researchhub-ft2l.onrender.com/)
- **GitHub Repository:** [https://github.com/RavikiranKampilla/ResearchHub](https://github.com/RavikiranKampilla/ResearchHub)

## Features

### 1. User Authentication and Profiles

- User registration and login.
- Email and password authentication.
- Email OTP verification during login.
- Google and GitHub sign-in through Firebase Authentication.
- JWT-based authentication for protected API routes.
- User profiles and profile management.

### 2. Project Management

- Create and manage research projects.
- View project details and project members.
- Organize research projects by category and status.
- Track project progress.

### 3. Team Management

- Manage project teams and members.
- Invite collaborators.
- Support role-based access and project permissions.

### 4. Task and Milestone Management

- Create and assign tasks.
- Update task status and priority.
- Manage project milestones and deadlines.
- Track project activities and progress.

### 5. Research Resource Management

- Upload and manage research documents.
- Manage datasets.
- Organize research references.
- Store uploaded files using MongoDB GridFS.

### 6. Communication and Collaboration

- Project discussions.
- Direct messaging between users.
- Notifications.
- Activity tracking and contribution monitoring.

### 7. AI Research Assistant

- AI-powered research assistance.
- Research paper analysis.
- PDF and DOCX text extraction for supported document analysis workflows.
- Gemini API integration.

### 8. Dashboard and Administration

- Dashboard with project and activity information.
- Analytics and contribution tracking.
- Calendar and deadline management.
- Role-restricted administration features.

*Feature availability depends on backend configuration, user permissions, external service credentials and the data available in the application.*

## Technology Stack

| Layer           | Technologies                          |
| --------------- | ------------------------------------- |
| Frontend        | React.js, TypeScript, Vite            |
| Styling         | Tailwind CSS                          |
| UI Libraries    | Lucide React, Framer Motion, Recharts |
| Backend         | Node.js, Express.js                   |
| Database        | MongoDB                               |
| Authentication  | Firebase Authentication, JWT          |
| Email Service   | Nodemailer, SMTP                      |
| File Upload     | Multer                                |
| File Storage    | MongoDB GridFS                        |
| AI Integration  | Google Gemini API                     |
| Deployment      | Render                                |
| Version Control | Git, GitHub                           |

## Project Structure

```text
ResearchHub/
│
├── backend/
│   ├── config/
│   │   ├── db.js
│   │   ├── firebaseAdmin.js
│   │   └── gridfs.js
│   │
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   └── server.js
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── firebase/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.tsx
│   │   └── index.css
│   │
│   ├── public/
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
│
└── README.md
```

## Getting Started

### Prerequisites

Install the following before running the project:

- Node.js
- npm
- MongoDB Atlas account or a local MongoDB instance
- Firebase project for authentication
- Gemini API key for AI features
- SMTP credentials for email OTP functionality

### 1. Clone the Repository

```bash
git clone https://github.com/RavikiranKampilla/ResearchHub.git
```

Move into the project directory:

```bash
cd ResearchHub
```

### 2. Backend Setup

Open a terminal:

```bash
cd backend
npm install
```

Create a `.env` file in the backend folder. Use `.env.example` as a template.

Configure the following environment variables:

```env
PORT=5000
CLIENT_URL=http://localhost:5173

MONGO_URI=your_mongodb_connection_string

JWT_SECRET=your_long_random_secret
JWT_EXPIRE=7d

GEMINI_API_KEY=your_gemini_api_key
FIREBASE_PROJECT_ID=your_firebase_project_id

EMAIL_HOST=your_smtp_host
EMAIL_PORT=587
EMAIL_USER=your_email
EMAIL_PASS=your_email_app_password
EMAIL_FROM=your_sender_email

ADMIN_EMAIL=your_admin_email
```

Configure Firebase Admin credentials using Google Application Default Credentials. If using a service account, configure `GOOGLE_APPLICATION_CREDENTIALS` to point to the service account JSON file on your local machine. Do not commit that file.

Start the backend:

```bash
npm run dev
```

The backend runs on:

```text
http://localhost:5000
```

### 3. Frontend Setup

Open another terminal from the project root:

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend folder:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Open the local URL shown by Vite, usually:

```text
http://localhost:5173
```

### 4. Build the Frontend

To create a production build:

```bash
cd frontend
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

## Backend API Modules

The backend exposes REST API routes for the following modules:

| API Route            | Purpose                                                 |
| -------------------- | ------------------------------------------------------- |
| `/api/auth`          | Registration, login, OTP verification and user profiles |
| `/api/projects`      | Research project management                             |
| `/api/teams`         | Team and invitation management                          |
| `/api/tasks`         | Task management                                         |
| `/api/documents`     | Research document management                            |
| `/api/datasets`      | Dataset management                                      |
| `/api/references`    | Research reference management                           |
| `/api/ai`            | AI assistant and paper analysis                         |
| `/api/discussions`   | Project discussions                                     |
| `/api/messages`      | Direct messaging                                        |
| `/api/notifications` | User notifications                                      |
| `/api/activity`      | Activity tracking                                       |
| `/api/contributions` | Contribution tracking                                   |
| `/api/analytics`     | Project and platform analytics                          |
| `/api/admin`         | Administrative operations                               |

## Database

ResearchHub uses MongoDB with Mongoose for database operations.

The backend includes models for:

- User
- Project
- Task
- Invitation
- Reference
- Discussion
- Message
- Notification
- ActivityLog

Uploaded research files are handled through Multer and stored using MongoDB GridFS.

##  Security and Configuration

- Keep environment variables and credentials in local `.env` files.
- Never commit MongoDB credentials, JWT secrets, API keys, SMTP passwords or Firebase service account files.
- Keep `.env` files excluded through `.gitignore`.
- Use appropriate MongoDB Atlas Network Access rules.
- Configure Firebase Authentication providers and backend credentials before testing social sign-in.
- Use test accounts and sample documents during development.

## Current Development

ResearchHub is being developed and integrated as a collaborative research platform. The frontend and backend modules are being connected, and remaining issues and features are being addressed.

The application should be tested with configured services and appropriate user roles before considering all workflows production-ready.

## Contributors

Ravikiran Kampilla
Rahul Aakiri
