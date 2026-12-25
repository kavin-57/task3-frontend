# task3-frontend

A React + TypeScript UI (Ant Design) for the [`taskrunner`](../taskrunner)
backend: create tasks, run them, and browse each task's execution history.

> This file previously contained the unedited Create React App boilerplate
> README. See the [top-level README](../README.md) for how this fits with
> the rest of the project.

## Features

- Create, edit, and delete tasks (id, name, owner, shell command)
- Run a task and see its result reflected in the list
- Search tasks by name
- View a task's full execution history (start/end time, duration, output) in
  a timeline, with success/failure highlighted
- Once a task has been created, its ID can no longer be edited from the form
  -- changing it would otherwise create a brand-new task server-side rather
  than renaming the existing one, silently leaving a duplicate behind

## Running locally

Against a backend already running on `http://localhost:8080` (see the
[backend README](../taskrunner/README.md)):
```bash
npm install
npm start
```
Opens on http://localhost:3000. `.env.development` points the dev server
directly at `http://localhost:8080/api`.

### Configuring the API URL

`src/services/api.ts` defaults to the relative path `/api`, which only
resolves correctly when something in front of it (the nginx container built
by this folder's `Dockerfile`, via `nginx.conf`'s `/api` proxy) forwards it to
the backend -- that's the case for the Docker/Kubernetes deployments, but not
for `npm start`'s dev server, which doesn't proxy anything on its own. Set
`REACT_APP_API_BASE_URL` to override it (`.env.development` already does this
for local dev; see [Create React App's env docs](https://create-react-app.dev/docs/adding-custom-environment-variables/)
for other environments).

## Scripts

| Command | Description |
|---|---|
| `npm start` | Runs the dev server at http://localhost:3000 |
| `npm run build` | Production build, output to `build/` |
| `npm test` | Runs the test suite once (add `-- --watchAll=false` to not watch) |

## Docker

```bash
docker build -t task-manager-frontend .
docker run -p 3000:80 task-manager-frontend
```
Builds the production bundle and serves it via nginx, which also reverse
proxies `/api/*` to a `backend` host on port 8080 (see `nginx.conf`) -- this
is why the full-stack `docker-compose.yml` names the backend service
`backend`, and why this image alone, run standalone, can serve the UI but
can't reach a backend unless something named `backend` is reachable from it.

## Screenshots

None are committed for this part yet -- see
[`taskrunner/screenshots/`](../taskrunner/screenshots/) for the backend/infra
side.
