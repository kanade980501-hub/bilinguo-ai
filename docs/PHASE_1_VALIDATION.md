# Phase 1 驗證報告

驗證日期：2026-08-11

## 結論

整體產品方向合理，Phase 1 的「FastAPI + PostgreSQL + Ollama + 結構化 Prompt」可以在兩週內
完成 Demo；但原始八週規劃低估了本地生成延遲、背景工作系統、內容品質評估，以及 YouTube
整合的法務與平台限制。若目標是可供真實使用者測試的 MVP，建議調整為 10–12 週，並在每階段
設定可量測的 acceptance gate。

## 已實際驗證

| 檢查 | 結果 |
| --- | --- |
| Python lint | Ruff 通過，0 error |
| 後端測試 | 4/4 通過：health、輸入驗證、生成／持久化、Ollama schema |
| SQLite migration | 空資料庫成功升級至 `20260808_0001` |
| PostgreSQL migration | PostgreSQL 17.10 臨時實例成功升級至 head |
| PostgreSQL readiness | FastAPI、PostgreSQL、Ollama 同時回報 `ready` |
| 真實本地模型 | `qwen3.5:9b-mlx` 回傳合法雙語 schema，API `201` |
| 持久化讀回 | 生成資料可由 `GET /lessons` 完整讀回 |
| 真實生成延遲 | 關閉 thinking 後 71.66 秒；預設 thinking 超過 2 分鐘 |
| TypeScript | `tsc --noEmit` 通過 |
| Expo Doctor | 20/20 checks passed |
| Metro | Offline Metro Bundler 可正常啟動於 port 8081 |
| iOS Simulator | App 可正常啟動並完成桌面端 API 健康檢查 |
| Expo Web export | 單頁 production bundle 成功產生 |
| macOS App | Electron arm64 `.app` 成功封裝並通過 deep/strict codesign 驗證 |
| 桌面內建後端 | PyInstaller 執行檔可自行啟動 FastAPI + SQLite |
| 桌面端到端生成 | 安裝版以本地模型生成、驗證並儲存 B1 雙語課程成功 |
| OpenAPI | schema 可生成，大小約 5.9 KB |

已完成 iOS Simulator 與 macOS 桌面版視覺驗收；尚未做實體手機測試、壓力測試與教學品質
benchmark。這三項應成為 Phase 2 開始前的 gate。

## 原流程需要修正的地方

### 1. 「7B/9B 回應小於 1 秒」不可作為需求

小於一秒可能只適用於極短、已 warm-up 的首 token，而不是包含雙語解說、例句與三題測驗的
完整 response。本機 9B 實測需要約 72 秒。建議把工作拆成兩類：

- 對話、查字：串流、短輸出，追蹤 TTFT 與 tokens/sec。
- 文章、文法課、題組：背景生成、快取、內容去重，前端顯示 job 狀態。

Phase 2 不應只加入 Redis。Redis 是 broker／storage，不是 worker；需明確選擇 Celery、Dramatiq、
RQ 或 arq 其中之一，並設計 retry、idempotency、dead-letter 與可觀測性。

### 2. 每位使用者每日即時生成會浪費算力

先依 CEFR、興趣與主題建立共用內容池，再針對個人做小幅調整。只有錯題解析與聊天需要高度
個人化即時生成。每日 pipeline 也必須具備唯一 job key，避免重跑時重複推播或重複扣資源。

### 3. FSRS、Elo 與 CEFR 不能混成一個分數

- FSRS 負責單一記憶項目的複習排程。
- Elo／IRT 可估計題目難度與作答能力。
- CEFR 是多面向能力描述，閱讀、字彙、文法、口說應分開追蹤。

「連續十題大於 85% 就升級」可用於 Demo，但樣本太少，容易因題目偏簡單造成誤判。建議加入
最小題數、題目校準、信賴區間與人工降級選項。

### 4. 前端技術棧需保持一致

原計畫 3.1 指定 React Native / Expo，但 Phase 3 寫成 Next.js。主學習產品應持續用 Expo；只有在
需要內容管理後台或 SEO 網頁時，才另開 Next.js 專案。影片播放應先做 Expo 支援度 spike。

### 5. YouTube 流程是最高風險項目

`yt-dlp` 技術上可擷取內容，不代表產品可任意下載、切片、重發或快取。建議先採用官方嵌入播放器
與 timestamp deep link，只保存影片 ID、字幕來源與時間碼。Phase 3 開始前需要確認平台條款、版權、
移除機制與來源追溯；爬蟲失敗也不能阻止每日課程交付。

### 6. ChromaDB 不必在 Phase 1 引入

初期資料量可先用 PostgreSQL；若之後需要向量搜尋，可先評估 pgvector，減少一個需要備份、監控與
同步的服務。只有在檢索量或功能證明 PostgreSQL 不足時，再獨立部署向量資料庫。

## 建議的 Demo gate

| 階段 | Demo | 完成條件 |
| --- | --- | --- |
| Phase 1 | 本地 AI 雙語課程生成器 | schema 成功率、DB migration、前後端串接、錯誤狀態完整 |
| Phase 2 | 串流情境對話 + 背景每日課程 + TTS | TTFT、job retry、音檔快取、雙語糾錯品質 eval |
| Phase 3 | 有來源的真實語料播放器 | timestamp 命中率、來源／下架流程、無字幕 fallback |
| Phase 4 | FSRS 複習與能力儀表板 | 排程可重現、能力分項、負載測試、使用者測試 |

## 安全與依賴備註

本次使用 Expo 官方 SDK 57 相容版本，Expo Doctor 全數通過。`npm audit` 仍回報 18 個來自
Expo／Metro／React Native 工具鏈的間接 moderate/high advisory，主要涉及 `image-size` 與舊版
`uuid`；npm 提議的自動修正會降級到不相容的 Expo 53 / React Native 0.72，因此未執行
`--force`。正式發布前需追蹤 Expo 上游修復並在 CI 設定依賴掃描。

本 Demo 尚未加入 authentication、rate limiting、PII retention policy、內容審核與 prompt-injection
紅隊測試；在對外開放前這些都是必要項目。
