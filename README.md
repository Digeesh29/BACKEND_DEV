# Task Manager API

A simple task management REST API with JWT auth. Built with Node.js, Express, and SQLite.

## Stack

- Node.js + Express
- SQLite via sql.js (no database setup needed)
- JWT + bcrypt
- React frontend (no build step)

## Getting started

```bash
npm install
npm start
```

Then open `http://localhost:3000`. The database file is created automatically on first run.

## API

All task routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/v1/auth/register | Register |
| POST | /api/v1/auth/login | Login, returns token |
| GET | /api/v1/auth/me | Current user |
| GET | /api/v1/tasks | Get your tasks |
| POST | /api/v1/tasks | Create a task |
| PUT | /api/v1/tasks/:id | Update a task |
| DELETE | /api/v1/tasks/:id | Delete a task |

## Quick test with cURL

```bash
# Register
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"secret123","full_name":"Your Name"}'

# Login
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"secret123"}'

# Create a task (swap in your token)
curl -X POST http://localhost:3000/api/v1/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TOKEN" \
  -d '{"title":"Buy milk"}'

# Fetch tasks
curl http://localhost:3000/api/v1/tasks \
  -H "Authorization: Bearer TOKEN"
```

## Notes

- Tokens expire after 24h
- Users only see their own tasks; admins see all
- DB is saved to `tasks.db` and auto-persisted every 5 seconds
