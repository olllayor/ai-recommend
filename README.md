# AI E-Commerce Search System

AI-powered e-commerce search with intelligent query understanding, hybrid retrieval, and advanced reranking for 5,735+ products across multiple languages.

## 📊 System Overview

**[→ See Complete Architecture Flow Diagrams](./MERMAID_FLOW.md)**

```
User Query → Query Understanding → Hybrid Search → Business Boosts → Reranking → Results
   (en/ru/uz)      (LLM slots)      (vector+BM25)    (popularity)    (LLM/rules)   (top 5)
```

## 🚀 Quick Start

### 1. Install Dependencies
```bash
bun install
```

### 2. Setup Environment
Create `.env` file:
```env
OPENAI_API_KEY=your_openai_api_key
```

### 3. Prepare Data (One-time)
```bash
# Extract from MongoDB and prepare embeddings
bun run prepare.ts

# Index into ChromaDB
bun run index-products.ts
```

### 4. Run Search
```bash
# Complete search pipeline demo
bun run complete-search.ts

# Test conversation flow with clarification
bun run test-conversation.ts
```

## 📁 Core Modules

| File | Purpose |
|------|---------|
| `query-understanding.ts` | Extract structured slots from natural language queries |
| `clarification.ts` | Generate smart follow-up questions for ambiguous queries |
| `hybrid-search.ts` | Vector + keyword search with metadata filtering |
| `reranker.ts` | LLM and heuristic reranking with diversification |
| `complete-search.ts` | End-to-end search pipeline |

## 🧪 Tests

```bash
# Test each component individually
bun run test-query-understanding.ts  # Slot extraction
bun run test-hybrid-search.ts        # Hybrid retrieval
bun run test-reranker.ts             # Reranking strategies
bun run test-conversation.ts         # Clarification flow
```

## 🎯 Key Features

### Multi-language Support
- Query understanding in **English, Russian, Uzbek**
- Multilingual product metadata with language tags: `[en] Name | [ru] Название | [uz] Nomi`

### Intelligent Query Understanding
- **Intent detection:** search, buy, compare, recommend
- **Context extraction:** occasion, recipient, budget, urgency
- **Smart clarification:** Auto-generates 1-2 contextual questions when needed

### Hybrid Search
- **70% Vector:** Semantic similarity via OpenAI embeddings
- **30% Keyword:** BM25 term frequency matching
- **Metadata filters:** Price range, active status, preparation time, discounts

### Business Logic Boosts
- Popularity (+30%), Rating (+20%), Discounts (+10%)
- Freshness (+5%), Category match (+15%), Tag match (+15%)

### Advanced Reranking
- **LLM reranking:** GPT-4.1-mini evaluates intent match (slower, higher quality)
- **Heuristic reranking:** Rule-based scoring (faster, good quality)
- **Diversification:** Max 2 per category, max 3 per price band

## ⚡ Performance

| Stage | Latency |
|-------|---------|
| Query Understanding | 60ms |
| Hybrid Search | 100ms |
| Business Boosts | 20ms |
| Heuristic Reranking | 15ms |
| **Total (Fast)** | **~210ms** |
| LLM Reranking (optional) | +500ms |
| **Total (High Quality)** | **~700ms** |

## 🛠 Tech Stack

- **Runtime:** Bun
- **Language:** TypeScript
- **Vector DB:** ChromaDB (HNSW index)
- **Embeddings:** OpenAI text-embedding-3-small (1536 dims)
- **LLM:** GPT-4.1-mini (understanding + reranking)
- **Source DB:** MongoDB
- **Dataset:** 5,735 active products (~500MB indexed)

## 📖 Documentation

- **[MERMAID_FLOW.md](./MERMAID_FLOW.md)** - Complete visual architecture with flowcharts
- **Module docs** - Inline JSDoc comments in each `.ts` file

## 🔄 Data Flow

```
MongoDB → prepare.ts → product_dataset.json → index-products.ts → ChromaDB
                                                    ↓
User Query → complete-search.ts → [Understanding → Search → Boost → Rerank] → Results
```
