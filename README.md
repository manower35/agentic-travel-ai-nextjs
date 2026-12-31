# Agentic Travel AI with Next.js & TypeScript

Study notes, architecture blueprints, and full-stack implementation inspired by *Building Agentic AI Apps with Next.js and TypeScript* (Salim Laimeche & Glaucia Lemos, Packt).

## Architecture Overview
- `mcp-amadeus-stdio/` — Local STDIO MCP server (Tools, Resources, Prompts)
- `mcp-amadeus/` — Remote Streamable HTTP MCP server on Next.js with Bearer auth
- `travel-ai/` — Full-stack Next.js 15 App Router app:
  - **Database & Auth:** Supabase, PostgreSQL, Drizzle ORM
  - **Clean Architecture:** `app/`, `components/`, `ai/`, `lib/`, `types/`, `tests/`
  - **Context Engineering:** `ContextManager` (summaries + structured metadata) & LangSmith observability
  - **RAG & Hybrid Search:** Qdrant (`user_trips`) + BM25 + Reciprocal Rank Fusion (RRF), Self-Query, Query Enhancement, Multi-Query, Reranking
  - **Multi-Agent Orchestration:** LangGraph Supervisor & Swarm patterns
  - **Generative UI:** SSE streaming (`MessageRenderer` → `FlightCard`, `HotelCard`, `ActivityCard`)

## Credits
- Book: [Building Agentic AI Apps with Next.js and TypeScript (Packt)](https://www.packtpub.com/product/building-agentic-ai-apps-with-nextjs-and-typescript/9781806700936)
- Official Companion Repo: [PacktPublishing/Building-Agentic-AI-Apps-with-Next.js-and-TypeScript](https://github.com/PacktPublishing/Building-Agentic-AI-Apps-with-Next.js-and-TypeScript)
