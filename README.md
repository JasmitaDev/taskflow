# TaskFlow — Team Project & Task Manager (MERN)

A Trello/Jira-style project manager. Teams create projects, invite members with roles, and move tasks across a drag-and-drop Kanban board.

![Stack](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white) ![Express](https://img.shields.io/badge/Express-000?logo=express) ![React](https://img.shields.io/badge/React-20232A?logo=react) ![Node](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)

## Features

- **JWT authentication** — register, login, protected routes, bcrypt-hashed passwords
- **Projects with role-based access** — `owner`, `admin`, `member`, enforced on every API route
- **Invite members** by email; removing a member unassigns their tasks
- **Kanban board** — To do / In progress / Review / Done, with HTML5 drag and drop and optimistic UI updates
- **Task details** — priority, assignee, due date, description, threaded comments
- **Search and filter** tasks by title, assignee and priority
- **Project stats** via a MongoDB aggregation pipeline
- **Production basics** — Zod request validation, central error handler, Helmet, CORS, rate limiting on auth

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | React 18, React Router 6, Axios, Vite |
| Backend | Node.js, Express 4, Zod |
| Database | MongoDB, Mongoose 8 |
| Auth | JWT, bcryptjs |

## Project structure

```
taskflow/
├── server/
│   └── src/
│       ├── models/        # User, Project (members + roles), Task (comments)
│       ├── routes/        # auth, projects (+ members, tasks), tasks (move, comments)
│       ├── middleware/    # JWT protect, error handler
│       ├── app.js
│       ├── index.js
│       └── seed.js
└── client/
    └── src/
        ├── pages/         # AuthPage, Projects, Board
        ├── components/    # TaskModal
        ├── context/       # AuthContext
        └── api.js         # Axios instance with JWT interceptor
```

## Getting started

Requirements: Node.js 18+, MongoDB (local or MongoDB Atlas).

```bash
# 1. API
cd server
cp .env.example .env        # set MONGO_URI and JWT_SECRET
npm install
npm run seed                # optional demo data
npm run dev                 # http://localhost:5000

# 2. Client (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173
```

Demo login after seeding: `demo@taskflow.dev` / `demo123`

## API reference

All routes except register and login need `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create account |
| POST | `/api/auth/login` | Public | Get JWT |
| GET | `/api/auth/me` | User | Current user |
| GET | `/api/projects` | User | My projects |
| POST | `/api/projects` | User | Create project (caller becomes owner) |
| GET | `/api/projects/:id` | Member | Project, my role, task stats |
| PATCH | `/api/projects/:id` | Owner/Admin | Update project |
| DELETE | `/api/projects/:id` | Owner | Delete project and its tasks |
| POST | `/api/projects/:id/members` | Owner/Admin | Invite by email |
| DELETE | `/api/projects/:id/members/:userId` | Owner/Admin | Remove member |
| GET | `/api/projects/:id/tasks?q=&assignee=&priority=` | Member | List / search tasks |
| POST | `/api/projects/:id/tasks` | Member | Create task |
| GET | `/api/tasks/:id` | Member | Task with comments |
| PATCH | `/api/tasks/:id` | Member | Update task |
| PATCH | `/api/tasks/:id/move` | Member | Move to column + position (drag and drop) |
| DELETE | `/api/tasks/:id` | Creator/Admin | Delete task |
| POST | `/api/tasks/:id/comments` | Member | Add comment |

## What I'd add next

- Real-time board updates with Socket.IO
- File attachments (S3 / Cloudinary)
- Activity log and email notifications
- Jest + Supertest API tests and GitHub Actions CI

## License

MIT
