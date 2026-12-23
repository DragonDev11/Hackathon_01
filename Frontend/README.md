# MassarAI Frontend

This React/Vite app combines the MassarAI teacher workspace with the existing student-management interface.

## Development

```sh
npm install
npm run dev
```

The MassarAI home, auth, dashboard, gradebook, import/export, and AI pages are defined in `src/routes/AppRoutes.jsx`. The existing student-management app remains available at `/student-management`.

## Backend configuration

Copy `.env.example` to `.env` and adjust the API URLs if needed:

- `VITE_API_BASE_URL` is used by MassarAI authentication and AI pages (defaults to `http://localhost:8000`).
- `VITE_API_URL` is used by the student-management API (defaults to `/api`); Vite proxies `/api` to `http://localhost:8080`.

## Checks

```sh
npm run lint
npm run build
```
