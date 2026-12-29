# Aswaq-ul-Khair Frontend

The React/Vite frontend provides the five role portals. Application data and authentication come from the Express REST API in the repository-level `backend` folder. The active application uses MySQL rather than Firebase/Firestore. Use Node.js 22.12 or newer.

## Run

1. Set up MySQL and start the backend by following [the setup guide](../documentation/SETUP.md).
2. Copy `.env.example` to `.env` and adjust `VITE_API_URL` if necessary.
3. Run:

```bash
npm ci
npm run dev
```

Production verification:

```bash
npm run lint
npm run build
```

Default development accounts are created by the backend `npm run db:seed` command and are documented in the repository root README.
