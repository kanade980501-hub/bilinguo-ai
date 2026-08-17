# Lingua Local — Phase 1 Desktop Demo

雙語 AI 英文學習系統的第一階段垂直切片。這個 Demo 已打通：

```text
Desktop / Expo App ──HTTP──> FastAPI ──JSON Schema──> Ollama / Qwen
                       │
                       └──SQLAlchemy + Alembic──> PostgreSQL
                                                 (或零安裝 SQLite)
```

使用者可以選擇 CEFR A1–C2、輸入學習主題、呼叫本地模型生成一堂雙語迷你課程，
再即時切換「中英對照」與「全英沉浸」顯示。生成內容經 Pydantic 驗證後才會存入資料庫。

## Demo 包含什麼

- React Native / Expo SDK 57 單頁學習介面
- macOS 桌面 App（Electron，內建 FastAPI 與 SQLite）
- 全英沉浸與中英對照切換
- API、資料庫、Ollama 三段式健康檢查
- FastAPI 非同步 API 與自動 OpenAPI 文件
- Ollama JSON Schema 結構化生成
- SQLAlchemy 非同步資料層
- PostgreSQL 17 + Alembic migration
- SQLite 零安裝 Demo 路徑
- API、模型 schema 與持久化測試

Phase 1 刻意不包含登入、Redis、排程、TTS、影片、RAG 與 FSRS；這些應在後續 Demo
逐步加入，避免第一階段同時承擔過多整合風險。

## 專案結構

```text
.
├── backend/
│   ├── alembic/             # 資料庫 migration
│   ├── app/
│   │   ├── api/             # health / lessons endpoints
│   │   ├── core/            # 環境設定
│   │   ├── db/              # async engine 與 session
│   │   ├── models/          # SQLAlchemy models
│   │   ├── schemas/         # API 與 LLM JSON schemas
│   │   └── services/        # Ollama client 與 prompts
│   └── tests/
├── frontend/
│   ├── App.tsx
│   └── src/                 # API client、元件、型別、主題
├── desktop/                 # Electron 桌面殼、打包與本機後端啟動器
├── docs/PHASE_1_VALIDATION.md
├── compose.yaml
└── Makefile
```

## 快速開始：SQLite Demo

### 直接使用 macOS 桌面 App（推薦）

已完成的 App 位於：

```text
/Users/inori/Applications/Lingua Local.app
```

從 Finder 的「個人專屬 > 應用程式」雙擊 **Lingua Local**，或執行：

```bash
open "/Users/inori/Applications/Lingua Local.app"
```

桌面版會自動啟動內建的 FastAPI、私人 SQLite 資料庫與本機 Ollama 服務，因此不必再開
前端、後端或 `ollama serve` 的 terminal panel。電腦仍需先安裝 Ollama 與
`qwen3.5:9b-mlx` 模型；若 Ollama 原本已在執行，桌面版會沿用現有服務。首次生成課程時，
模型在目前硬體上約需 60–90 秒。

桌面版資料與記錄存放於：

```text
~/Library/Application Support/lingua-local-desktop/
```

若要重新建置並安裝目前使用者版本：

```bash
cd /Users/inori/bilingual-ai-tutor-demo
make setup-desktop
make desktop-install
```

此建置採 macOS 本機 ad-hoc 簽署，適合這台電腦自行使用；若要散佈給其他使用者，
仍需 Apple Developer ID 簽署與 notarization。

### 需求

- Python 3.11+
- Node.js 24 LTS
- Ollama 與一個本地模型

本機目前使用 `qwen3.5:9b-mlx`。若你的模型名稱不同，先複製環境檔並修改
`OLLAMA_MODEL`：

```bash
cd /Users/inori/bilingual-ai-tutor-demo
cp .env.example .env
ollama list
```

確認 Ollama App 已啟動，或在終端執行 `ollama serve`。

### 1. 啟動後端

```bash
make setup-backend
make demo-api
```

SQLite 檔案會建立在 `backend/data/tutor.db`。打開：

- API 文件：http://127.0.0.1:8000/docs
- 健康檢查：http://127.0.0.1:8000/api/v1/health

### 2. 啟動 Expo

另開一個終端：

```bash
cd /Users/inori/bilingual-ai-tutor-demo
make setup-frontend
make frontend
```

在 Expo 終端按 `i` 開 iOS Simulator、按 `a` 開 Android Emulator，或以 Expo Go
掃描 QR code。Android Emulator 會自動使用 `10.0.2.2` 連回電腦；iOS Simulator
與 Metro Web 使用 `127.0.0.1`。

實體手機必須與電腦在同一網路，並設定電腦的 LAN IP：

```bash
cd frontend
cp .env.example .env
# 將 EXPO_PUBLIC_API_URL 改成例如 http://192.168.1.10:8000/api/v1
npm start
```

## PostgreSQL 開發路徑

安裝 Docker Desktop 後：

```bash
cd /Users/inori/bilingual-ai-tutor-demo
cp .env.example .env
make db-up
make migrate
make api
```

`compose.yaml` 只啟動 PostgreSQL；Ollama 留在 host 上，避免把模型與資料庫生命週期
綁在一起。正式環境預設 `AUTO_CREATE_TABLES=false`，schema 只能透過 Alembic 更新。

若使用本機 PostgreSQL，將 `.env` 的 `DATABASE_URL` 改成自己的帳號、port 與資料庫即可。

## API

| Method | Path | 用途 |
| --- | --- | --- |
| `GET` | `/api/v1/health` | 檢查 API、DB、Ollama 與指定模型 |
| `GET` | `/api/v1/lessons?limit=10` | 讀取最近生成的課程 |
| `POST` | `/api/v1/lessons/generate` | 生成、驗證並儲存課程 |

生成範例：

```bash
curl -X POST http://127.0.0.1:8000/api/v1/lessons/generate \
  -H 'Content-Type: application/json' \
  -d '{
    "topic": "present perfect for life experiences",
    "cefr_level": "B1",
    "display_mode": "bilingual"
  }'
```

也可以在後端啟動後執行 `make smoke`。目前硬體上的完整雙語課程實測約 72 秒；
不要把這個 endpoint 當成低延遲聊天室。

## 開發檢查

```bash
make test
make lint
```

個別執行：

```bash
cd backend
../.venv/bin/pytest
../.venv/bin/ruff check app tests

cd ../frontend
npm run typecheck
npx expo-doctor
```

## 設計決策

- 資料庫永遠保存完整雙語內容，Immersion 模式只在 UI 隱藏中文，因此切換不需重新生成。
- LLM 同時收到 schema，回傳內容也會再次經 Pydantic 驗證；格式錯誤不會寫入資料庫。
- SQLite 只服務 Demo 與測試，PostgreSQL 才是開發／部署基準。
- 模型名稱、timeout、DB URL 與 CORS 全部由環境變數控制。
- API 目前是同步等待模型結果的刻意簡化；Phase 2 應改為背景 job、狀態輪詢或串流。

完整的時程合理性、實測結果與建議調整請看
[Phase 1 驗證報告](docs/PHASE_1_VALIDATION.md)。
