# Tasker

Tasker is a task management web application built with Flask and PostgreSQL. It allows users to create, view, update, and delete tasks.

## Features

- Create, edit, and delete tasks
- Add task descriptions and due dates
- Set task priorities and status
- View tasks in a calendar
- Filter tasks

## Technologies

- Python and Flask
- HTML, CSS, and JavaScript
- PostgreSQL (Supabase)
- Docker
- Kubernetes
- GitHub Actions
- Pytest

## 1. Run Locally

### Prerequisites

- Python 3.10 or later
- Git
- A PostgreSQL database

### Setup

Clone the repository:

```bash
git clone https://github.com/fahmiizzuddin182/tasker-kubernetes-cicd.git
cd tasker-kubernetes-cicd
```

Create and activate a virtual environment:

```bash
python -m venv venv
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create your environment file:

```bash
cp .env.example .env
```

Edit `.env` and provide your database connection strings:

```env
DATABASE_URL=your_postgresql_connection_string
TEST_DATABASE_URL=your_test_database_connection_string
```

Run the application:

```bash
python run.py
```

Open the application at:

`http://127.0.0.1:5000`

## 2. Run Tests

With the virtual environment activated and `TEST_DATABASE_URL` configured:

```bash
python -m pytest -v
```

## 3. Run with Docker

Build the image:

```bash
docker build -t tasker:v1.2.0 .
```

Run the container:

```bash
docker run -d \
  --name tasker \
  -p 5000:5000 \
  -e DATABASE_URL="your_postgresql_connection_string" \
  tasker:v1.2.0
```

Open the application at:

`http://127.0.0.1:5000`

## 4. Deploy with Kubernetes

Start Minikube:

```bash
minikube start
```

Create the database Secret:

```bash
kubectl create secret generic tasker-secret \
  --from-literal=DATABASE_URL="your_postgresql_connection_string"
```

Apply the Kubernetes configuration:

```bash
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
```

Check the deployment:

```bash
kubectl get pods
kubectl get services
```

Access the application:

```bash
kubectl port-forward service/tasker-service 5000:5000
```

Open `http://127.0.0.1:5000`.

## 5. Application Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Main application |
| GET | `/health` | Health check |
| GET | `/version` | Application version |
| GET | `/tasks` | Retrieve tasks |
| POST | `/tasks` | Create a task |
| PUT | `/tasks/{id}` | Update a task |
| DELETE | `/tasks/{id}` | Delete a task |

**Current application version:** 1.2.0
