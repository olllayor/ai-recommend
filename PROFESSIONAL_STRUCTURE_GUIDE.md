# 🎯 AI E-Commerce Project - Professional Structure Guide

## 🏗️ Architecture Overview

Your project now follows a **professional, enterprise-grade architecture** with clean separation of concerns, following real-world software engineering practices.

### Core Principles Applied

1. **Separation of Concerns** - Each folder handles one responsibility
2. **Feature-Based Organization** - Code grouped by feature, not by file type
3. **Dependency Inversion** - Dependencies flow downward (Pipeline → Services → Clients)
4. **Single Responsibility** - Each module does one thing well
5. **DRY (Don't Repeat Yourself)** - Centralized types and utilities
6. **SOLID Principles** - Professional design patterns throughout

---

## 📂 Project Structure Explanation

### **`src/clients/`** - External API Clients
Manages connections to external services (OpenAI, ChromaDB).

**Why separate?**
- Singleton pattern prevents multiple API connections
- Easy to mock for testing
- Centralized API configuration
- Can be swapped out for different providers

**Files:**
- `openai.ts` - OpenAI API client
- `chroma.ts` - ChromaDB vector database client

**Usage:**
```typescript
import { getOpenAIClient } from './clients';
const openai = getOpenAIClient(); // Same instance everywhere
```

---

### **`src/types/`** - TypeScript Interfaces
Central location for all type definitions.

**Why separate?**
- Single source of truth for types
- Easier to maintain type contracts
- Prevents circular imports
- Clear API contracts

**Files:**
- `query.ts` - `QuerySlots` interface
- `search.ts` - `SearchResult`, `ProductMetadata` interfaces
- `clarification.ts` - `ClarificationQuestion` interface
- `index.ts` - Centralized exports

**Usage:**
```typescript
import type { QuerySlots, SearchResult } from './types';
```

---

### **`src/services/`** - Core Business Logic
Feature-based organization of all business logic.

#### **`services/query/`** - Query Understanding
Extracts meaning from user queries using AI.

```typescript
// Returns structured slots
const slots = await extractQuerySlots("gift for girlfriend");
// → { intent: 'buy', recipient: 'girlfriend', ... }
```

#### **`services/search/`** - Hybrid Search
Combines vector similarity + keyword matching + filters.

```typescript
// Returns ranked product results
const results = await hybridSearch(query, slots);
// → [{ id, metadata, score, matchType }, ...]
```

#### **`services/ranking/`** - Reranking & Clarification
Improves results and asks clarifying questions.

```typescript
// Rerank using heuristics or LLM
const reranked = await rerankResults(query, slots, results);

// Generate smart questions
const questions = await generateSmartClarifications(query, slots, results);
```

#### **`services/indexing/`** - Product Indexing
Indexes products into ChromaDB for fast search.

```typescript
// One-time setup
await indexProducts();
```

**Why organize by feature?**
- Easier to find related code
- Features can be developed independently
- Easy to test each feature
- Clear responsibilities

---

### **`src/pipelines/`** - Complete Workflows
Orchestrates services into complete workflows.

**Why separate?**
- Services are components, pipelines are systems
- Encapsulates complex workflows
- Single entry point for common tasks
- Error handling at system level

**Files:**
- `search-pipeline.ts` - Complete search workflow

**Usage:**
```typescript
// Simple API
const result = await searchProducts(query, { useLLMRerank: true });
```

---

### **`src/scripts/`** - Standalone Executables
One-off scripts that use services.

**Why separate?**
- Scripts aren't part of core logic
- Can be run independently
- Clear entry points for CLI tools
- Don't clutter service code

**Files:**
- `prepare-data.ts` - MongoDB → JSON (one-time setup)
- `index-products.ts` - ChromaDB indexing

**Usage:**
```bash
bun run src/scripts/prepare-data.ts
bun run src/scripts/index-products.ts
```

---

### **`src/config/` & `src/utils/`** - Future Expansion
Reserved folders for future features.

**config/** - Add here:
- Environment-specific settings
- Feature flags
- Default parameters

**utils/** - Add here:
- Helper functions
- Formatters
- Validators
- Date/time utilities

---

## 🧪 Test Organization

### **`tests/unit/`** - Unit Tests
Test individual services in isolation.

```
tests/unit/
├── test-query-understanding.ts   - Tests query service
├── test-hybrid-search.ts         - Tests search service
└── test-reranker.ts              - Tests ranking service
```

**What to test:**
- Individual functions
- Error cases
- Edge cases
- Service interfaces

### **`tests/integration/`** - Integration Tests
Test complete workflows end-to-end.

```
tests/integration/
└── test-conversation.ts          - Full user conversation flow
```

**What to test:**
- Services working together
- User workflows
- Real-world scenarios
- API contracts

---

## 🔄 Dependency Flow

```
┌─────────────────────────────────────┐
│     User Application / API          │
└──────────────┬──────────────────────┘
               │ uses
               ▼
┌─────────────────────────────────────┐
│  Pipelines (search-pipeline)        │  ← Entry point
└──────────────┬──────────────────────┘
               │ orchestrates
               ▼
┌─────────────────────────────────────┐
│  Services:                          │
│  - query/                           │  ← Independent feature modules
│  - search/                          │
│  - ranking/                         │
│  - indexing/                        │
└──────────────┬──────────────────────┘
               │ uses
               ▼
┌─────────────────────────────────────┐
│  Clients + Types:                   │
│  - clients/ (OpenAI, ChromaDB)      │  ← Infrastructure
│  - types/ (Interfaces)              │
└─────────────────────────────────────┘
```

**Key Rule:** Never import upward (e.g., services shouldn't import pipelines)

---

## 📊 File Locations Quick Reference

| Need to... | Location | File |
|-----------|----------|------|
| Add a new service | `src/services/{feature}/` | `{feature}.ts` |
| Define a type | `src/types/` | `{domain}.ts` |
| Add an external client | `src/clients/` | `{service}.ts` |
| Create a workflow | `src/pipelines/` | `{workflow}.ts` |
| Write a one-off script | `src/scripts/` | `{purpose}.ts` |
| Add configuration | `src/config/` | `{environment}.ts` |
| Add utility functions | `src/utils/` | `{category}.ts` |
| Write a unit test | `tests/unit/` | `test-{service}.ts` |
| Write integration test | `tests/integration/` | `test-{workflow}.ts` |

---

## 🔗 Import Patterns

### From Pipelines (User Code)
```typescript
// Simple: Use complete pipeline
import { searchProducts } from './pipelines';
```

### From Services (Pipeline Code)
```typescript
// Specific: Use individual services
import { extractQuerySlots } from './services/query';
import { hybridSearch } from './services/search';
import { rerankResults } from './services/ranking';
```

### From Clients (Service Code)
```typescript
// Internal: Use client singletons
import { getOpenAIClient, getChromaClient } from './clients';
```

### From Types (Everywhere)
```typescript
// Types can be imported from anywhere
import type { QuerySlots, SearchResult } from './types';
```

---

## ✨ Best Practices

### ✅ DO:
- Import from main `index.ts` files for cleaner paths
- Keep services independent and stateless
- Use types for all parameters and returns
- Write tests alongside features
- Document complex logic

### ❌ DON'T:
- Import from parent directories without index.ts
- Mix business logic with API calls
- Create circular dependencies
- Use `any` type (use proper types)
- Put everything in one file

---

## 🚀 Getting Started

### 1. Use the Search Pipeline
```typescript
import { searchProducts } from './pipelines';

const results = await searchProducts(
  "roses for girlfriend urgent", 
  { useLLMRerank: true, topK: 5 }
);
```

### 2. Compose Your Own
```typescript
import { extractQuerySlots } from './services/query';
import { hybridSearch } from './services/search';
import { rerankResults } from './services/ranking';

const slots = await extractQuerySlots(query);
let results = await hybridSearch(query, slots);
results = await rerankResults(query, slots, results);
```

### 3. Add New Services
```typescript
// Create src/services/newfeature/newfeature.ts
export function myNewFeature(data: Input): Output {
  // Implementation
}

// Create src/services/newfeature/index.ts
export * from './newfeature';

// Use it
import { myNewFeature } from './services/newfeature';
```

---

## 📈 Scaling Strategies

### Add API Layer
```
src/
├── api/
│   ├── routes/
│   │   ├── search.ts
│   │   └── products.ts
│   └── middleware/
```

### Add Database Layer
```
src/
├── db/
│   ├── models/
│   ├── repositories/
│   └── migrations/
```

### Add Caching
```
src/
├── cache/
│   ├── redis.ts
│   └── strategies/
```

### Add Authentication
```
src/
├── auth/
│   ├── jwt.ts
│   └── middleware.ts
```

---

## 📚 Documentation Structure

- **PROJECT_STRUCTURE.md** - Detailed architecture
- **RESTRUCTURING_SUMMARY.md** - Migration notes
- **RESTRUCTURING_COMPLETE.md** - What was changed
- **DIRECTORY_MAP.txt** - Visual reference
- **This File** - Professional structure guide

---

## 🎓 Learning Resources

### SOLID Principles
- Single Responsibility
- Open/Closed
- Liskov Substitution
- Interface Segregation
- Dependency Inversion

### Design Patterns Used
- Singleton (API clients)
- Facade (Pipelines)
- Strategy (Different reranking strategies)
- Repository (Future: Database access)

### TypeScript Best Practices
- Strong typing
- Interface segregation
- Generic types
- Type exports

---

## ✅ Checklist for New Developers

When working with this project:

- [ ] Understand the folder structure
- [ ] Know where each file type goes
- [ ] Use the correct import patterns
- [ ] Write types for everything
- [ ] Keep services independent
- [ ] Test your code
- [ ] Document complex logic
- [ ] Follow the dependency flow

---

## 🆘 Common Tasks

### Add a new query understanding feature
```typescript
// src/services/query/query-understanding.ts
export function newQueryFeature() { }

// src/services/query/index.ts  
export * from './query-understanding';

// Use it
import { newQueryFeature } from './services/query';
```

### Create a new pipeline
```typescript
// src/pipelines/new-pipeline.ts
import { extractQuerySlots } from '../services/query';
// ... compose services

export async function newPipeline(query) { }

// Use it
import { newPipeline } from './pipelines';
```

### Add a new external API
```typescript
// src/clients/newapi.ts
export function getNewAPIClient() { }

// Use it
import { getNewAPIClient } from './clients';
```

---

## 🎯 Summary

Your project now has:

✅ **Professional Structure** - Like real-world SWE teams  
✅ **Clear Organization** - Easy to find and understand code  
✅ **Scalable Design** - Ready to grow  
✅ **Type Safety** - Full TypeScript coverage  
✅ **Testable Code** - Unit & integration tests  
✅ **Good Documentation** - Multiple guides  
✅ **Production Ready** - All errors fixed  

You're ready to build amazing features! 🚀
