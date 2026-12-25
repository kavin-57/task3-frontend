# Task Manager

A full-stack task manager: tasks carry a shell command, which is executed
on demand inside an ephemeral Kubernetes pod, with the output and run history
stored in MongoDB and browsable from a React UI.

This repo covers four stages of the same project:

- ✅ **Task 1**: Java REST API with MongoDB — see [`taskrunner/`](taskrunner/)
- ✅ **Task 2**: Kubernetes deployment with pod execution — also in [`taskrunner/`](taskrunner/) (see its README for the pod-execution model and RBAC setup)
- ✅ **Task 3**: React frontend with TypeScript and Ant Design — see [`task3-frontend/`](task3-frontend/)
- ✅ **Task 4**: CI/CD pipeline with GitHub Actions — see [`.github/workflows/ci-cd-pipeline.yml`](.github/workflows/ci-cd-pipeline.yml)

## How it fits together

```
 Browser  --->  nginx (frontend container, port 80/3000)
                   |  static React build
                   |  /api/* reverse-proxied to --->  backend (Spring Boot, port 8080)
                                                            |
                                                            |--> MongoDB (tasks + execution history)
                                                            |--> Kubernetes API (creates/watches/deletes
                                                                 a short-lived pod per "run" request)
```

When a task is run, the backend doesn't execute the command itself -- it
creates a one-off pod (`alpine:3.18`, `restartPolicy: Never`) that runs the
command, polls the pod until it finishes (or times out after 2 minutes),
collects its logs, deletes the pod, and stores the result as a
`TaskExecution` on the task. This needs the `taskrunner` service account to
have RBAC permission to create/watch/delete pods and read their logs -- see
[`taskrunner/k8s/app-rbac.yaml`](taskrunner/k8s/app-rbac.yaml).

## Running it locally

**Full stack, via Docker Compose** (builds and runs mongo + backend + frontend):
```bash
docker compose up --build
```
Then open http://localhost:3000. This doesn't run the real Kubernetes
pod-execution path (there's no cluster in plain Docker Compose) -- running a
task will fail with a connection error unless the backend can reach a real
Kubernetes API. Use the Kubernetes deployment below to exercise that part.

**Frontend only, against a backend you're already running** (faster iteration
on the UI):
```bash
cd task3-frontend
npm install
npm start
```
This uses `task3-frontend/.env.development`, which points the UI at
`http://localhost:8080/api` directly. See
[`taskrunner/README.md`](taskrunner/README.md) for how to run just the
backend (`taskrunner/docker-compose.yml` for backend + mongo only).

## Deploying to Kubernetes

```bash
kubectl apply -f taskrunner/k8s/app-rbac.yaml
kubectl apply -f taskrunner/k8s/mongo-pvc.yaml
kubectl apply -f taskrunner/k8s/mongo.yaml
kubectl apply -f taskrunner/k8s/taskrunner.yaml
```
The backend is then reachable at `http://<any-node-ip>:30080`. See
[`taskrunner/README.md`](taskrunner/README.md) for details on each manifest.

## CI/CD

[`ci-cd-pipeline.yml`](.github/workflows/ci-cd-pipeline.yml) builds and tests
both services, builds their Docker images, runs a Trivy
filesystem/dependency scan plus a vulnerability scan of both images, and (on
`main`, with `DOCKERHUB_USERNAME`/`DOCKERHUB_TOKEN` secrets configured) pushes
the images to Docker Hub. The staging-deployment step is left as a documented
placeholder since it needs a real cluster's credentials to do anything.

## Screenshots

- [`taskrunner/screenshots/`](taskrunner/screenshots/)
