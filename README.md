# DrSmart frontend

DrSmart is a React application built with Vite. The router in `src/App.jsx` defines which pages are available. Patient booking, guest booking and subscription screens are kept in source and remain disabled in the router.

## Development

Run `npm ci` to install dependencies and `npm run dev` to start Vite. To use a local backend, set `VITE_API_SERVER_URL=http://localhost:3000` in `.env.local` and keep the client base URL at `/api` for the Vite proxy. A configured `VITE_API_BASE_URL` overrides the client base URL.

Run `npm test`, `npm run lint` and `npm run build` before shipping changes.

## Source layout

| Directory | Contents |
| --- | --- |
| `src/pages/` | Route screens, with separate `doctor/` and `patient/` folders |
| `src/components/` | Shared UI and role-specific components |
| `src/styles/` | Global theme in `base.css`, page styles by role and component styles under `components/` |
| `src/hooks/` | React data hooks |
| `src/data/` | Profile storage, schedule rules and data transformations by role |
| `src/utils/` | Date, time and payment helpers |
| `assets/` | Local illustrations and logos |
| `tests/` | Node tests for schedules and queues |

Keep JSX and CSS separate. For example, `src/pages/doctor/Queue.jsx` imports `src/styles/doctor/Queue.css` and shares the portal styles in `src/styles/doctor/Portal.css`. The common sign-in form layout lives in `src/components/AuthLayout.jsx` and `src/styles/components/AuthLayout.css`.

The browser API client is in `src/api.js`. The deployment worker in `src/worker.js` proxies API requests and serves built assets.
