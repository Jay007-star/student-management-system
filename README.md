# Student Management System

A full-stack student directory built with React, Node.js, Express, and MySQL. It supports student registration, search, editing, and deletion, with a responsive desktop and mobile interface.

## Requirements

- Node.js 20.19 or newer
- MySQL 8 or compatible MySQL server
- Postman (optional; an importable collection is included)
- Docker Desktop (optional, for the container setup)

## Run with a local MySQL server

1. Run `schema.sql` in MySQL Workbench, or apply it with your MySQL client.
2. Copy `.env.example` to `.env` and set `DB_HOST`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` for your MySQL account.
3. Install the API and frontend dependencies:

   ```sh
   npm install
   npm --prefix client install
   ```

4. Start the API and React development server in separate terminals:

   ```sh
   npm run dev
   ```

   ```sh
   npm run dev:client
   ```

5. Open `http://localhost:5173`. The Vite development server forwards `/api` and `/health` calls to Express on port 3000.

## Production build

Build the React app and start the Express server, which serves both the compiled UI and API:

```sh
npm --prefix client install
npm run build
npm start
```

Open `http://localhost:3000`. The server checks that MySQL and the `students` table are available before it starts.

## Docker deployment

1. Copy `.env.example` to `.env`.
2. Set strong, non-empty values for `DB_ROOT_PASSWORD` and `DB_PASSWORD`.
3. Build and start the app and database:

   ```sh
   docker compose up --build
   ```

4. Open `http://localhost:3000`. The database initializes from `schema.sql` and stores its data in the `mysql_data` volume.

The Compose file keeps MySQL on the internal container network and exposes only the web app on port 3000. To deploy publicly, use a Docker-compatible host and provide the same environment variables there. Do not commit `.env` or use example passwords in a public deployment.

## API endpoints

| Method | URL | Description |
| --- | --- | --- |
| GET | `/health` | Check API and MySQL connectivity |
| POST | `/api/students` | Register a student |
| GET | `/api/students` | List students |
| GET | `/api/students?search=term` | Search by name, email, or course |
| GET | `/api/students/:id` | Get one student |
| PUT | `/api/students/:id` | Update a student |
| DELETE | `/api/students/:id` | Delete a student |

### Student request body

Use this JSON body for both `POST` and `PUT`:

```json
{
  "name": "Aanya Sharma",
  "email": "aanya@example.com",
  "phone": "9876543210",
  "age": 19,
  "course": "BCA"
}
```

Validation requires a 3–100 character name, a valid unique email, a 10-digit Indian mobile number, an age from 15 to 60, and a course up to 50 characters. Emails are stored in lowercase. Invalid input returns `400`, duplicate email returns `409`, and a missing student returns `404`.

## Verify with Postman

Import `Student Management API.postman_collection.json` and run the collection in order. It checks database health and exercises register, list, search, retrieve, update, and delete.

Verified locally against MySQL 8.4.13: all 7 Postman requests and assertions passed. The React production build also completed successfully, and both npm dependency audits reported no vulnerabilities.

## Project files

- `client/` — React UI, Vite configuration, and frontend dependencies
- `server.js` — Express app, API routes, and production static hosting
- `routes/students.js` — student CRUD routes and request validation
- `db.js` — MySQL connection pool
- `schema.sql` — database and table setup
- `Dockerfile`, `docker-compose.yml` — container build and local deployment setup
- `Student Management API.postman_collection.json` — ready-to-run API requests
- `LINKEDIN_POST_DRAFT.md` — optional project post draft; add your GitHub URL after uploading
