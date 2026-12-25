# taskrunner (backend)

Spring Boot REST API, backed by MongoDB, that runs each task's command inside
a short-lived Kubernetes pod rather than on the backend's own host.

> This file previously contained a stray copy of the project's Task 4
> (CI/CD) write-up instead of documenting this service. See the
> [top-level README](../README.md) for how Tasks 1-4 fit together, and the
> [Task 4 workflow](../.github/workflows/ci-cd-pipeline.yml) for CI/CD.

## API

| Method | Path                | Description                                              |
|--------|---------------------|------------------------------------------------------------|
| GET    | `/api/tasks`         | List all tasks                                            |
| GET    | `/api/tasks?id=<id>` | Get a single task by id (404 if not found)                 |
| PUT    | `/api/tasks`         | Create or update a task (body: `{id, name, owner, command}`) |
| DELETE | `/api/tasks/{id}`    | Delete a task                                              |
| GET    | `/api/tasks/search?q=<text>` | Find tasks whose name contains `text` (case-insensitive) |
| PUT    | `/api/tasks/{id}/run` | Run the task's command in a pod and return the resulting `TaskExecution` |

A task document looks like:
```json
{
  "id": "123",
  "name": "Print Hello",
  "owner": "Kavin",
  "command": "echo Hello World!",
  "taskExecutions": [
    { "startTime": "...", "endTime": "...", "output": "PodPhase: Succeeded\nLogs:\nHello World!\n" }
  ]
}
```

## Command validation

Only a small allowlist of harmless commands can be run at all --
`echo, ls, pwd, cat, date, whoami, hostname, sleep, mkdir, touch, cd, grep`
-- and the command must start with one of them with no shell
chaining, redirection or expansion characters (``& | ; ` $ ( ) > <``) or line
breaks in it. A
rejected command returns `400 Bad Request` with a message explaining why
(e.g. `Command must start with one of: echo, ls, ...`).

This replaces an earlier version that checked for dangerous words (`rm`,
`dd`, `wget`, ...) with plain substring matching on the whole command string
-- which could be bypassed just by using a tab or newline instead of a space
(e.g. `"rm\t-rf ..."` didn't contain the literal substring `"rm "`). The
current version tokenizes the command and checks each whitespace-separated
word instead, so the separator used no longer matters.

## How a "run" actually works

`PUT /api/tasks/{id}/run` creates a pod named `task-run-<id>-<timestamp>`
with `image: alpine:3.18`, `restartPolicy: Never`, and
`command: sh -c "<the task's command>"`. It then polls the pod's phase every
~400ms (up to a 2-minute timeout), collects its logs once it reaches
`Succeeded` or `Failed`, deletes the pod, and appends a `TaskExecution`
(`startTime`, `endTime`, combined `PodPhase + Logs` as `output`) to the task.
This request blocks for as long as the pod takes to finish (or the timeout),
which is a reasonable tradeoff for the short, simple commands this allowlist
permits, but worth knowing if you intend to run anything long-running.

Note that each run happens in a brand-new, isolated container with no mounted
volumes, service account token or shared filesystem with the app itself -- it can't read this
service's environment variables, MongoDB credentials, or the host/node
filesystem.

### RBAC

The backend needs permission to create, watch, delete, and read the logs of
pods in its namespace. [`k8s/app-rbac.yaml`](k8s/app-rbac.yaml) creates a
`taskrunner-sa` ServiceAccount with a ClusterRole granting exactly that, and
[`k8s/taskrunner.yaml`](k8s/taskrunner.yaml) runs the backend under that
service account. Outside Kubernetes (e.g. via `docker-compose.yml`), there's
no pod to create at all, so `run` will fail with a connection error -- that's
expected; use the Kubernetes deployment to exercise this endpoint.

## Running locally

**Backend + MongoDB only** (no Kubernetes -- `run` won't work, everything
else will):
```bash
docker compose up --build
```
This uses the `docker-compose.yml` in this folder. For the full stack
(frontend included), use the one at the repo root instead.

**Directly with Maven**, against a MongoDB you're running yourself:
```bash
./mvnw spring-boot:run
```
Configure the connection via `src/main/resources/application.yml`
(`spring.data.mongodb.uri`) or the `SPRING_DATA_MONGODB_URI` environment
variable.

## Deploying to Kubernetes

```bash
kubectl apply -f k8s/app-rbac.yaml
kubectl apply -f k8s/mongo-pvc.yaml
kubectl apply -f k8s/mongo.yaml
kubectl apply -f k8s/taskrunner.yaml
```
`taskrunner.yaml` exposes the backend as a `NodePort` service on `30080`. Its
`SPRING_DATA_MONGODB_URI` is set to authenticate as `admin`/`password`
against the `mongo` service, which `mongo.yaml` now provisions with matching
`MONGO_INITDB_ROOT_USERNAME`/`MONGO_INITDB_ROOT_PASSWORD` credentials (this
manifest previously started Mongo with no auth configured at all, which
didn't match the credentialed URI the backend was trying to connect with).

## Known limitations

- The allowlist above is deliberately small; extending it means extending
  `CommandValidator` and thinking through what that command can do inside an
  unprivileged `alpine` pod.
- A "run" blocks the HTTP request for the pod's whole lifetime (up to the
  2-minute timeout). For a production system you'd want this to be
  asynchronous (return immediately, poll a status endpoint), but that's a
  larger change than this task's scope.
- Credentials in `docker-compose.yml`/`k8s/mongo.yaml` are plain environment
  variables for simplicity, consistent with the rest of this demo project --
  not how you'd want to manage them in a real deployment (a Kubernetes
  `Secret`, at minimum).
