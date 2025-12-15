# AI E-Commerce Project Structure

## Overview

This project implements a sophisticated AI-powered e-commerce search system with:
- **Smart Query Understanding**: Extracts intent, budget, occasion, recipient, and other preferences
- **Hybrid Search**: Combines vector similarity (embeddings) with keyword matching and metadata filters
- **Intelligent Ranking**: Uses both heuristics and LLM-based reranking to improve result relevance
- **Clarification Engine**: Asks follow-up questions when queries are ambiguous
- **Multi-language Support**: Works with English, Russian, and Uzbek queries

## Project Structure

```
src/
├── clients/                    # External service clients
│   ├── openai.ts             # OpenAI API client (singleton)
│   ├── chroma.ts             # ChromaDB client (singleton)
│   └── index.ts
│
├── types/                      # TypeScript type definitions
│   ├── query.ts              # QuerySlots interface
│   ├── search.ts             # SearchResult, ProductMetadata interfaces
│   ├── clarification.ts      # ClarificationQuestion interface
│   └── index.ts
│
├── services/                   # Business logic organized by feature
│   ├── query/                # Query understanding service
│   │   ├── query-understanding.ts
│   │   └── index.ts
│   │
│   ├── search/               # Search operations
│   │   ├── hybrid-search.ts  # Vector + keyword + filter search
│   │   └── index.ts
│   │
│   ├── ranking/              # Result ranking & clarification
│   │   ├── reranker.ts       # LLM & heuristic reranking
│   │   ├── clarification.ts  # Smart clarification questions
│   │   └── index.ts
│   │
│   ├── indexing/             # Product indexing
│   │   ├── index-service.ts  # ChromaDB indexing
│   │   └── index.ts
│   │
│   └── index.ts              # Service exports
│
├── pipelines/                  # Complete workflows
│   ├── search-pipeline.ts     # End-to-end search pipeline
│   └── index.ts
│
├── scripts/                    # Standalone scripts
│   ├── prepare-data.ts        # MongoDB → JSON dataset
│   └── index-products.ts      # Index products in ChromaDB
│
└── utils/                      # Utility functions (future)

tests/
├── unit/                       # Unit tests
│   ├── test-query-understanding.ts
│   ├── test-hybrid-search.ts
│   └── test-reranker.ts
│
└── integration/                # Integration tests
    └── test-conversation.ts    # Full conversation flow
```

## Key Files & Their Responsibilities

### Core Services

**Query Understanding** (`src/services/query/`)
- `extractQuerySlots()`: Parse user intent using GPT-4
- `generateClarificationQuestions()`: Create follow-up questions
- `slotsToFilters()`: Convert slots to ChromaDB filters

**Hybrid Search** (`src/services/search/`)
- `hybridSearch()`: Combine vector + keyword + metadata filtering
- `applyBusinessBoosts()`: Boost scores based on popularity, ratings, etc.

**Ranking** (`src/services/ranking/`)
- `llmRerank()`: Use LLM for intelligent reranking
- `heuristicRerank()`: Fast reranking using domain logic
- `diversifyResults()`: Avoid similar products in results
- `generateSmartClarifications()`: Context-aware questions
- `shouldAskClarification()`: Determine when to ask questions

**Indexing** (`src/services/indexing/`)
- `indexProducts()`: Batch index products to ChromaDB

### Clients

**OpenAI Client** (`src/clients/openai.ts`)
- Singleton pattern for OpenAI API
- Used by query understanding and reranking

**ChromaDB Client** (`src/clients/chroma.ts`)
- Singleton pattern for ChromaDB
- Handles vector embeddings and search

### Pipelines

**Search Pipeline** (`src/pipelines/search-pipeline.ts`)
- Orchestrates: Query Understanding → Hybrid Search → Business Boosts → Reranking → Diversification
- Entry point for consuming the system

## Usage Examples

### Basic Search
```typescript
import { searchProducts } from './pipelines';

const result = await searchProducts('roses for girlfriend urgent', {
  useLLMRerank: true,
  diversify: true,
  topK: 5,
});

console.log(result.results); // Top 5 ranked products
```

### Custom Search with Options
```typescript
import { extractQuerySlots } from './services/query';
import { hybridSearch } from './services/search';
import { rerankResults } from './services/ranking';

const slots = await extractQuerySlots(query);
let results = await hybridSearch(query, slots, { nResults: 30 });
results = await rerankResults(query, slots, results, { 
  useLLM: false,  // Use heuristics instead
  topK: 10 
});
```

## Running Scripts

### Prepare Data from MongoDB
```bash
bun run src/scripts/prepare-data.ts
```
Fetches products from MongoDB, processes them, and saves to `product_dataset.json`.

### Index Products in ChromaDB
```bash
bun run src/scripts/index-products.ts
```
Reads `product_dataset.json` and indexes into ChromaDB.

## Running Tests

### Unit Tests
```bash
bun run tests/unit/test-query-understanding.ts
bun run tests/unit/test-hybrid-search.ts
bun run tests/unit/test-reranker.ts
```

### Integration Tests
```bash
bun run tests/integration/test-conversation.ts
```
Full conversation flow with clarifications.

## Architecture Principles

1. **Separation of Concerns**: Each service handles one responsibility
2. **Type Safety**: Full TypeScript with strict types
3. **Singleton Clients**: Avoid creating multiple API connections
4. **Composability**: Services can be combined in different pipelines
5. **Testability**: Each service can be tested independently
6. **Scalability**: Services are stateless and can be distributed

## Dependencies

- `openai`: GPT-4 for query understanding and reranking
- `chromadb`: Vector database for product embeddings
- `mongodb`: (Optional) Source data extraction
- `dotenv`: Environment variable management

## Environment Variables

```env
OPENAI_API_KEY=sk-...
MONGODB_URI=mongodb://...  # Optional
```

## Future Improvements

- [ ] Add caching layer for embeddings
- [ ] Implement A/B testing framework
- [ ] Add monitoring & analytics
- [ ] Create API endpoints
- [ ] Add recommendation system
- [ ] Implement user feedback loop
