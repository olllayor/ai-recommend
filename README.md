# ai-ecommerce

AI-powered e-commerce product recommendation system with intelligent search, hybrid ranking, and multilingual support.

## 📊 System Architecture

For a comprehensive understanding of how this system works, see the **[Complete Mermaid Flow Diagrams](./MERMAID_FLOW.md)** which includes:
- Complete end-to-end system flow
- Data preparation & indexing pipeline
- Query understanding deep dive
- Hybrid search algorithm
- Business logic boosting system
- Reranking & diversification
- Performance & latency breakdown
- And more...

## 🚀 Quick Start

To install dependencies:

```bash
bun install
```

### Data Preparation
```bash
# Prepare product data from MongoDB
bun run prepare.ts

# Index products into ChromaDB
bun run index-products.ts
```

### Running the Search
```bash
# Run the complete search pipeline
bun run complete-search.ts
```

### Running Tests
```bash
# Test individual components
bun run test-query-understanding.ts
bun run test-hybrid-search.ts
bun run test-reranker.ts
bun run test-enhanced-search.ts
```

## 📚 Documentation

- **[MERMAID_FLOW.md](./MERMAID_FLOW.md)** - Complete visual flow diagrams
- **[project-flow.md](./project-flow.md)** - Detailed text-based architecture documentation

## 🔑 Key Features

- **Multi-language Support:** English, Russian, Uzbek query understanding
- **Hybrid Search:** Combines vector similarity (OpenAI embeddings) with keyword matching (BM25)
- **Intelligent Query Understanding:** Extracts intent, occasion, recipient, budget, and preferences
- **Business Logic Boosting:** Popularity, rating, discounts, freshness, category/tag matching
- **Advanced Reranking:** LLM-based (GPT-4o-mini) or heuristic reranking with diversification
- **High Performance:** Sub-second query latency for 5,735 products

## 🛠️ Technology Stack

- **Runtime:** Bun v1.3.4
- **Language:** TypeScript
- **Vector DB:** ChromaDB with HNSW index
- **Embeddings:** OpenAI text-embedding-3-small
- **LLM:** GPT-4.1-mini (query understanding), GPT-4o-mini (reranking)
- **Source DB:** MongoDB

This project was created using `bun init` in bun v1.3.4. [Bun](https://bun.com) is a fast all-in-one JavaScript runtime.
