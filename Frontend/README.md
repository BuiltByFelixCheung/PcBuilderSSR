# Frontend

React 19 app for PcBuilder, using React Router v7 Framework mode with server-side rendering. Setup, configuration, and how to run the API with this UI are in the repository [readme](../readme.md).

From this directory:

```bash
npm ci
npm run dev
npm test
npm run lint
npm run build
npm run start
```

`npm run dev` serves the SSR app at http://localhost:5173. Browser/API
proxy requests go to http://localhost:5155. `npm run build` creates the server
in `build/server/index.js`, which `npm run start` serves.

## Server environment

- `API_INTERNAL_URL` is the server-only base URL used for SSR API calls. It
  defaults to `http://localhost:5155`. It must not include `/api`.
- `PUBLIC_APP_URL` is the public origin used for canonical URLs and JSON-LD.
  When unset, the incoming request origin is used. Set it when running behind
  a proxy so metadata uses the external HTTPS origin rather than the internal
  address.
