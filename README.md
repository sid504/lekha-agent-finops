# LekhaAgent

LekhaAgent is a sophisticated AI-driven document intelligence platform designed to transform static documents into interactive, actionable knowledge. By combining an Agentic Engine with robust RAG (Retrieval-Augmented Generation) capabilities, LekhaAgent enables complex reasoning, deep summarization, and precise information extraction from unstructured data.

## 🏗 Architecture Overview

LekhaAgent follows a modern, decoupled architecture designed for high throughput and stateful AI interactions.

- **Frontend (Presentation Layer):** A Next.js 15 application utilizing React Server Components (RSC) and Client Actions for a seamless, low-latency UI.
- **API Gateway / Orchestrator (Logic Layer):** A FastAPI-based backend that manages authentication, session state, and coordinates requests between the UI and the Agentic Engine.
- **Agentic Engine (Intelligence Layer):** Powered by LangGraph, this layer handles multi-step reasoning, tool usage, and stateful workflows.
- **Vector Store & RAG (Context Layer):** Utilizes `pgvector` for semantic search and `sentence-transformers` for embedding generation.
- **Storage Service (Persistence Layer):** AWS S3/Supabase Storage for raw file assets and PostgreSQL for structured metadata.

---

## 🛠 Tech Stack

### Frontend
- **Framework:** Next.js 15 (App Router), React 19
- **Styling:** Tailwind CSS
- **UI Components:** Shadcn/UI, Lucide React
- **State Management:** React Server Actions & Optimistic UI

### Backend & AI
- **API Framework:** FastAPI (Python 3.11+)
- **ORMs:** SQLAlchemy, Pydantic v2
- **Agent Orchestration:** LangChain, LangGraph
- **LLM SDKs:** OpenAI SDK / Anthropic SDK
- **Task Queue:** Background tasks via FastAPI/Starlette

### Data & Infrastructure
- **Database:** PostgreSQL with `pgvector` extension
- **Vector Embeddings:** Sentence-Transformers / OpenAI Embeddings
- **Object Storage:** AWS S3 or Supabase Storage
- **Authentication:** JWT / OAuth2

---

## 📊 Data Schema

LekhaAgent utilizes a relational schema optimized for RAG and agent state persistence.

| Table | Description |
| :--- | :--- |
| **users** | Manages user profiles and authentication identity. |
| **documents** | Metadata for uploaded files (PDFs, Images, CSVs) and their processing status. |
| **document_chunks** | Fragmented text segments with high-dimensional embeddings for similarity search. |
| **chat_sessions** | Stores the parent context for agent conversations and LangGraph state. |
| **messages** | Individual interaction logs including user prompts and agent tool outputs. |

### Database Tables Detail
- **users:** `id (UUID)`, `email (Unique)`, `created_at`
- **documents:** `id`, `user_id (FK)`, `file_name`, `file_url`, `status (pending/processed/failed)`
- **document_chunks:** `id`, `document_id (FK)`, `content (Text)`, `embedding (Vector 1536)`
- **chat_sessions:** `id`, `user_id (FK)`, `title`, `metadata (JSONB)`
- **messages:** `id`, `session_id (FK)`, `role (user/agent/system)`, `content`, `created_at`

---

## 🚀 API Endpoints

### Authentication
- `POST /api/v1/auth` - User registration and login.

### Document Management
- `POST /api/v1/documents/upload` - Upload document and trigger background vectorization.
- `POST /api/v1/search` - Semantic search across documents using pgvector.

### Agentic Interface
- `POST /api/v1/agent/chat` - Real-time streaming endpoint for agent interaction (RAG enabled).
- `GET /api/v1/agent/sessions` - Retrieve historical agent conversations.
- `GET /api/v1/agent/task-status/{task_id}` - Poll status for long-running reasoning tasks.

---

## 🔧 Installation & Setup

### Prerequisites
- Python 3.11+
- Node.js 20+
- PostgreSQL with `pgvector` installed
- API Keys: OpenAI or Anthropic, AWS/Supabase credentials

### Backend Setup
1. Navigate to `/backend`.
2. Install dependencies: `pip install -r requirements.txt`.
3. Configure `.env` with DB connection strings and API keys.
4. Run migrations: `alembic upgrade head`.
5. Start the server: `uvicorn main:app --reload`.

### Frontend Setup
1. Navigate to `/frontend`.
2. Install dependencies: `npm install`.
3. Configure `.env.local` pointing to the FastAPI gateway.
4. Start development server: `npm run dev`.

---

## 🤖 Agentic Engine Logic

Unlike standard RAG apps, LekhaAgent uses **LangGraph** to maintain a state machine for every session. This allows the agent to:
1. **Plan:** Analyze the user query to decide if search is necessary.
2. **Retrieve:** Perform semantic search via `pgvector`.
3. **Refine:** Evaluate if retrieved context is sufficient.
4. **Respond:** Generate high-fidelity responses or execute additional tool calls (e.g., data extraction).

---

## 📄 License
Copyright © 2024 LekhaAgent. All rights reserved.