PYTHON ?= python3
VENV := .venv
BACKEND_PY := $(VENV)/bin/python
BACKEND_PIP := $(VENV)/bin/pip

.PHONY: help setup-backend setup-frontend setup-desktop db-up db-down migrate api demo-api frontend desktop desktop-build desktop-install test lint smoke

help:
	@awk 'BEGIN {FS = ":.*## "; printf "Available commands:\n"} /^[a-zA-Z_-]+:.*## / {printf "  %-18s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

setup-backend: ## Create a Python virtualenv and install backend + dev dependencies
	$(PYTHON) -m venv $(VENV)
	$(BACKEND_PIP) install --upgrade pip
	$(BACKEND_PIP) install -e "./backend[dev]"

setup-frontend: ## Install Expo dependencies (requires Node.js LTS)
	cd frontend && npm install

setup-desktop: setup-backend setup-frontend ## Install desktop app dependencies
	cd desktop && npm install

db-up: ## Start PostgreSQL with Docker Compose
	docker compose up -d db

db-down: ## Stop PostgreSQL without deleting its data volume
	docker compose down

migrate: ## Apply database migrations using DATABASE_URL from .env
	cd backend && ../$(VENV)/bin/alembic upgrade head

api: ## Start FastAPI with the .env configuration
	cd backend && ../$(VENV)/bin/uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

demo-api: ## Start FastAPI with a zero-install SQLite demo database
	mkdir -p backend/data
	cd backend && DATABASE_URL=sqlite+aiosqlite:///./data/tutor.db AUTO_CREATE_TABLES=true ../$(VENV)/bin/uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

frontend: ## Start Expo
	cd frontend && npm start

desktop: ## Run the desktop app in development mode
	cd desktop && npm run dev

desktop-build: ## Build and ad-hoc sign the macOS desktop app
	cd desktop && npm run build:mac

desktop-install: desktop-build ## Install the desktop app for the current macOS user
	mkdir -p "$(HOME)/Applications"
	rsync -a --delete "desktop/dist/mac-arm64/Lingua Local.app/" "$(HOME)/Applications/Lingua Local.app/"

test: ## Run backend tests
	cd backend && ../$(VENV)/bin/pytest

lint: ## Run backend lint and frontend type-check
	cd backend && ../$(VENV)/bin/ruff check app tests
	cd frontend && npx tsc --noEmit

smoke: ## Verify the running backend and Ollama-backed generation flow
	./scripts/smoke-test.sh
