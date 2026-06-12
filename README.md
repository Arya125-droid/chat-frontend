# Spur AI Support Agent 

A full-stack, cloud-native AI customer support widget built for the take-home assignment.

**Live Demo (Frontend):** [https://chat-frontend-beta-ten.vercel.app/](https://chat-frontend-beta-ten.vercel.app/)  
**Live API (Backend):** [https://spur-chat-g9a5ehcfaqf9hgaz.centralindia-01.azurewebsites.net/](https://spur-chat-g9a5ehcfaqf9hgaz.centralindia-01.azurewebsites.net/)  

---

## Architecture Overview

The application is built using a decoupled microservice architecture, separating the UI layer from the API, caching, and durable storage layers. 

### Backend Structure & Design Decisions
* **API Layer (Node.js + Express):** Hosted on Azure App Service. Handles route orchestration, input validation, and middleware. It is structured simply (`server.js` for routing and execution, `db-init.js` for schema migrations) to optimize for developer velocity and minimal boilerplate.
* **Storage Layer (PostgreSQL via Neon.tech):** The ultimate source of truth. Stores all conversations, individual messages, and seeds the AI's core "Store Knowledge" FAQs via the `store_knowledge` table.
* **Caching & Rate Limiting (Redis via Upstash):** Used strictly for high-speed, volatile operations. It tracks request counts by `sessionId` to prevent API abuse and temporarily holds the conversational context window so we don't have to scan the SQL database on every single message.

---

## LLM Notes

* **Provider & Model:** Google Gemini (`gemini-2.5-flash`). Chosen because it offers bleeding-edge reasoning speed and high rate limits, which is critical for real-time chat widgets.
* **Prompting Strategy:** I utilized a **Persona + Guardrail + Context Injection** strategy. 
  1. The system prompt assigns a strict persona ("friendly, professional support agent").
  2. It establishes rigid guardrails (e.g., "NEVER make up policies, prices, or timelines. You cannot process returns yourself").
  3. It dynamically queries the PostgreSQL `store_knowledge` table and injects the active store policies directly into the system instructions, ensuring the AI only answers based on factual company data.

---

## How to Run Locally

### 1. Prerequisites
* Node.js (v18+)
* Git
* A PostgreSQL instance (local or via Neon/Supabase)
* A Redis instance (local or via Upstash)

### 2. Configure Environment Variables
To securely connect the services, you must provide your own API keys and database strings. DO NOT commit these to version control.

Create a `.env` file in the root of the backend directory. You can copy the structure below:

```env
# Server Configuration
PORT=5001

# Database Configuration (PostgreSQL)
DATABASE_URL="postgresql://username:password@hostname:5432/dbname?sslmode=verify-full"

# Redis Configuration
REDIS_URL="rediss://default:password@hostname:6379"

# AI Configuration (Google Gemini)
GEMINI_API_KEY="your_gemini_api_key_here"
```

### 3. Database Setup (Migrations & Seed)
Before starting the server, you need to build the PostgreSQL tables and seed the initial store knowledge.
Run the initialization script from the backend directory:
```bash
cd backend
npm install
node src/db-init.js
```
*(You should see console logs confirming that tables were created and the knowledge base was seeded).*

### 4. Start the Application
**Backend:**
```bash
node src/server.js
```
The API will run on `http://localhost:5001`.

**Frontend:**
In a new terminal tab, navigate to the frontend directory:
```bash
cd frontend
npm install
npm run dev
```
*(Ensure the `fetch` URL in your frontend code points to `http://localhost:5001/chat/message` for local testing).*

---

## Trade-offs & "If I Had More Time..."

Given the timebox for this assignment, I made a few pragmatic engineering trade-offs:

1. **Ephemeral Frontend State:** Currently, the React state handles the `sessionId`. If the user refreshes the page, the UI resets (though the data remains safe in Postgres). In a production environment, I would persist the `sessionId` in `localStorage` and build a `GET /chat/history/:sessionId` endpoint to rehydrate the UI on load. I opted for ephemeral state here to prioritize the backend rate-limiting and durable storage logic.
2. **Raw SQL over ORM:** I utilized the raw `pg` driver to execute SQL queries. While this demonstrates a fundamental understanding of relational databases and query structure, for a larger production codebase, I would wrap this in an ORM like Prisma or Drizzle for strict type safety and easier schema migrations.
3. **Polling vs. Streaming:** The current implementation waits for the entire LLM generation to finish before returning the payload to the client. If I had more time, I would implement Server-Sent Events (SSE) to stream the AI's response token-by-token for a more fluid, modern user experience.
4. **Vector Search / RAG:** Store FAQs are currently queried from SQL and injected directly into the system prompt. For a store with thousands of SKUs and policies, I would implement `pgvector` to create a true Retrieval-Augmented Generation (RAG) pipeline, dynamically fetching only the most semantically relevant policies based on user intent.
