# Architecture Diagram

## System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                                                                     │
│                        USER INPUT                                   │
│                  "flowers for anniversary"                          │
│                                                                     │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      PROMPT PARSER                                  │
│                    (prompt-parser.ts)                               │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │ Input: "flowers for anniversary"                            │  │
│  │                                                              │  │
│  │ 1. Extract Occasion:     anniversary (80% confidence)       │  │
│  │ 2. Extract Recipient:    woman (80% confidence)             │  │
│  │ 3. Extract Budget:       Not detected (20% confidence)      │  │
│  │ 4. Enhance Query Text:   Add contextual keywords            │  │
│  │                          "красивые розы годовщина..."       │  │
│  │                                                              │  │
│  │ Output: ParsedPrompt { occasion, recipient, budget, ... }   │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    INTELLIGENT DEFAULTS                             │
│                                                                     │
│  Budget Missing?        → Use 100,000 - 600,000 UZS               │
│  Occasion Set?          → Filter for matching products             │
│  Recipient Set?         → Filter for target demographic            │
│                                                                     │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                       HYBRID SEARCH                                 │
│                   (chroma-setup.ts)                                 │
│                                                                     │
│  ┌──────────────────┬─────────────────┬──────────────────────────┐ │
│  │                  │                 │                          │ │
│  ▼                  ▼                 ▼                          ▼ │
│ SEMANTIC         METADATA 1       METADATA 2                SORTING │
│  SEARCH          (Price Filter)    (Rating, Stock)            │
│                                                                │ │
│ • Embedding      • Min: 100k       • Rating: 0+                │ │
│   similarity     • Max: 600k       • In Stock: true            │ │
│ • Vector         • Occasion        • Recipient Type            │ │
│   relevance        Filter                                      │ │
│                  • Recipient                                   │ │
│                    Filter                                      │ │
│                                                                │ │
│  └──────────────────┴─────────────────┴──────────────────────────┘ │
│                                                                     │
│  ChromaDB: 5,735 products indexed                                  │
│  Response: Top 5 results sorted by relevance                       │
│                                                                     │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      FORMATTED RESULTS                              │
│                                                                     │
│  {                                                                  │
│    "success": true,                                                 │
│    "parsed": {                                                      │
│      "occasion": "anniversary",                                     │
│      "recipient": "woman",                                          │
│      "budgetMin": 100000,                                           │
│      "budgetMax": 600000,                                           │
│      "confidence": {                                                │
│        "occasion": 0.8,                                             │
│        "recipient": 0.8,                                            │
│        "budget": 0.2                                                │
│      }                                                              │
│    },                                                               │
│    "results": [                                                     │
│      {                                                              │
│        "name": "Beautiful Rose Bouquet",                            │
│        "price": 400000,                                             │
│        "rating": 5,                                                 │
│        "popularity": 25.9,                                          │
│        "id": "66d5629a1cffab37b5433d26"                            │
│      },                                                             │
│      ... (4 more results)                                           │
│    ],                                                               │
│    "message": "Found 5 recommendations"                             │
│  }                                                                  │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Data Flow Pipeline

```
┌──────────────────────────────────────────────────────────────────────────┐
│                                                                          │
│  PHASE 1: DATA PREPARATION                                              │
│  ────────────────────────────────────────────────────────────────────    │
│                                                                          │
│  MongoDB                  prepare.js                product_embeddings.json
│  ├─ products              ├─ Load metadata     →     ├─ embeddings
│  ├─ categories            ├─ Generate text    →     ├─ metadata
│  ├─ hashtags              ├─ Create embeddings →    ├─ 5,735 products
│  └─ 5,735 docs            └─ Normalize scores →     └─ 31MB
│                                                     
│  PHASE 2: INDEXING                                                      │
│  ────────────────────────────────────────────────────────────────────    │
│                                                                          │
│  product_embeddings.json                 index-products.ts              │
│                           ──────────────→                               │
│  - Load 5,735 products                    - Batch insert (100 items)    │
│  - For each product:                      - Create HNSW index           │
│    * embedding                            - Metadata filtering support  │
│    * name, price, rating                  - Result: ChromaDB ready      │
│    * popularity_score                                                   │
│    * occasion, recipient                  ChromaDB Store                │
│                                           ├─ chroma/chroma.sqlite3      │
│                                           ├─ products_v2 collection    │
│                                           └─ ~500MB indexed database   │
│                                                                         │
│  PHASE 3: SEARCH                                                        │
│  ────────────────────────────────────────────────────────────────────    │
│                                                                         │
│  User Prompt                                                            │
│  ↓                                                                       │
│  prompt-parser.ts (NLP)  →  ParsedPrompt { occasion, recipient, ... } │
│  ↓                                                                       │
│  chroma-setup.ts (Hybrid Search)                                       │
│    ├─ Semantic search (embeddings)                                     │
│    ├─ Metadata filtering (price, rating)                               │
│    ├─ Post-processing (occasion, recipient)                            │
│    └─ Sorting (relevance, price, popularity)                           │
│  ↓                                                                       │
│  Top 5 Results with Scores                                             │
│                                                                         │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## Component Dependencies

```
┌─────────────────────────────────────────────────────────────────┐
│                       External Services                          │
│  ┌─────────────────────────────────────────────────────────────┤
│  │ • OpenAI API (text-embedding-3-small)                        │
│  │ • MongoDB (source data, only for prepare.js)                │
│  └─────────────────────────────────────────────────────────────┘
│                          ▲
└──────────────────────────┼──────────────────────────────────────┘
                           │
        ┌──────────────────┴──────────────────┐
        │                                     │
        ▼                                     ▼
┌──────────────────────────────────┐  ┌──────────────────────────────────┐
│       chroma-setup.ts            │  │       prompt-parser.ts            │
│  (Core Search Engine)            │  │   (NLP Extraction)                │
│  │                                  │  │                                  │
│  │  • ChromaDB client              │  │  • Occasion detection             │
│  │  • hybridSearch()               │  │  • Recipient detection            │
│  │  • queryProducts()              │  │  • Budget extraction              │
│  │  • processResults()             │  │  • Query enhancement              │
│  │  • Metadata filtering           │  │  • Confidence scoring             │
│  │  • Smart sorting                │  │  • Price pattern matching         │
│                                  │  │                                  │
└──────────────────┬───────────────┘  └──────────────┬───────────────────┘
                   │                                 │
                   └─────────────────┬───────────────┘
                                     │
                                     ▼
                        ┌─────────────────────────────────┐
                        │    query-with-parser.ts         │
                        │  (High-level Interface)         │
                        │                                 │
                        │  • Run intelligent searches     │
                        │  • Apply defaults               │
                        │  • Format results               │
                        │  • Test scenarios               │
                        └──────────────┬──────────────────┘
                                       │
                                       ▼
                        ┌─────────────────────────────────┐
                        │        api.ts                   │
                        │   (REST API Wrapper)            │
                        │                                 │
                        │  • intelligentSearch()          │
                        │  • batchSearch()                │
                        │  • Express handler              │
                        │  • Hono integration             │
                        └─────────────────────────────────┘
```

---

## Confidence Score Flows

```
                           User Prompt
                                │
                    ┌───────────┴────────────┐
                    │                        │
                    ▼                        ▼
            Occasion Detection      Recipient Detection
            ├─ Found match?         ├─ Found match?
            │  ├─ Yes → 80%         │  ├─ Yes → 80%
            │  └─ No → 20%          │  └─ No → 20%
            │                       │
            └───────────────────┬───┘
                                │
                                ▼
                        Budget Extraction
                        ├─ Exact price found?     → 90%
                        ├─ Keyword detected?      → 90%
                        ├─ Range pattern found?   → 85%
                        └─ Not detected           → 20%
                        
                        Final Confidence = Average of all extractions
```

---

## Search Algorithm Pseudocode

```typescript
async function hybridSearch(queryText, options) {
  // Step 1: Generate embedding for query
  queryEmbedding = await openai.embed(queryText);
  
  // Step 2: Build metadata filter where clause
  where = buildWhereClause(options);
  //   - Price range (min/max)
  //   - Rating threshold
  //   - In stock status
  //   - Combine with $and operator
  
  // Step 3: Semantic search with metadata filtering
  results = await chroma.query({
    queryEmbedding,
    where: where,
    nResults: options.nResults * 3  // Get more for post-processing
  });
  
  // Step 4: Post-process for occasion & recipient matching
  filtered = processResults(results, {
    occasion: options.occasion,
    recipientType: options.recipientType,
    category: options.category
  });
  
  // Step 5: Sort by criteria (relevance, price, rating, popularity)
  sorted = sortResults(filtered, options.sortBy);
  
  // Step 6: Return top N
  return sorted.slice(0, options.nResults);
}
```

---

## File Size & Performance

```
File                    Size      Purpose                 Load Time
────────────────────────────────────────────────────────────────────
prompt-parser.ts        11KB      NLP parsing              <1ms
chroma-setup.ts         12KB      Search engine            <1ms
query-with-parser.ts    5.2KB     Test interface           <1ms
api.ts                  4.5KB     REST wrapper             <1ms
prepare.js              10KB      Data prep               ~30 sec
index-products.ts       1.6KB     ChromaDB indexing       ~2 min
────────────────────────────────────────────────────────────────────
TOTAL CODE              44KB
product_embeddings.json 31MB      Input data              ~5 sec
chroma.sqlite3          500MB     Vector database         ~2 sec
────────────────────────────────────────────────────────────────────
PER QUERY LATENCY
  Parsing:              <10ms     NLP extraction
  Search:               50-100ms  Vector + metadata
  Result Formatting:    10-20ms   JSON serialization
  ────────────────────────────────
  TOTAL:                100-150ms per query
```

---

## Error Handling Flow

```
User Input
    │
    ▼
┌─────────────────────────────┐
│ Input Validation            │
├─ Empty?          → Error    │
├─ Too long?       → Truncate │
└─────────────────────────────┘
    │
    ▼
┌─────────────────────────────┐
│ Prompt Parsing              │
├─ Exception?      → Log      │
├─ Low confidence? → Default  │
└─────────────────────────────┘
    │
    ▼
┌─────────────────────────────┐
│ Database Search             │
├─ Connection error? → Retry  │
├─ No results?     → Message  │
├─ Timeout?        → Fallback │
└─────────────────────────────┘
    │
    ▼
┌─────────────────────────────┐
│ Response Formatting         │
├─ Success: Include results   │
├─ Error: Include message     │
└─────────────────────────────┘
```

---
