# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

## Connecting to the deployed API

Set `VITE_API_URL` in the Vercel project's environment variables to the Railway
public API origin, for example `https://your-service.up.railway.app`. Do not add
`/api` or a trailing slash. Redeploy the frontend after changing this variable.

In Railway, set:

- `CORS_ALLOWED_ORIGINS` to the frontend origin, e.g. `https://your-app.vercel.app`.
  Add each custom Vercel domain as a comma-separated origin if you use one.
- `ALLOWED_HOSTS` to the Railway hostname, e.g. `your-service.up.railway.app`
  (hostnames only; no `https://`).
- `DEBUG` to `False`.

The local API URL remains `http://127.0.0.1:8000` when `VITE_API_URL` is unset.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
