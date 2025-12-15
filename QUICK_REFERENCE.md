# Quick Reference Card

## 🎯 Main Commands

```bash
# Data Setup (one-time)
bun run prepare.ts          # MongoDB → JSON
bun run index-products.ts   # JSON → ChromaDB

# Run Search
bun run complete-search.ts  # Full pipeline demo

# Run Tests
bun run test-query-understanding.ts  # Slot extraction
bun run test-hybrid-search.ts        # Hybrid retrieval
bun run test-reranker.ts             # Reranking comparison
bun run test-conversation.ts         # Clarification flow
```

## 📂 File Map

| File | What It Does | When to Use |
|------|-------------|-------------|
| `query-understanding.ts` | Extract slots from query | Import `extractQuerySlots()` |
| `clarification.ts` | Generate follow-up questions | Import `needsClarification()` |
| `hybrid-search.ts` | Vector + keyword search | Import `hybridSearch()` |
| `reranker.ts` | LLM & heuristic reranking | Import `rerankResults()` |
| `complete-search.ts` | Full pipeline | Import `searchProducts()` |

## 🔧 Code Snippets

### Basic Search
```typescript
import { searchProducts } from './complete-search';

const result = await searchProducts("roses for girlfriend", {
  useLLMRerank: false,
  diversify: true,
  topK: 5
});
```

### Query Understanding Only
```typescript
import { extractQuerySlots } from './query-understanding';

const slots = await extractQuerySlots("yangi yil sovg'asi");
// Returns: { intent, occasion, recipient, budget, etc. }
```

### With Clarification
```typescript
import { needsClarification, generateClarificationQuestions } from './clarification';
import { extractQuerySlots } from './query-understanding';

const slots = await extractQuerySlots(userQuery);

if (needsClarification(slots)) {
  const questions = await generateClarificationQuestions(userQuery, slots);
  // Show questions to user
}
```

### Custom Search Flow
```typescript
import { extractQuerySlots } from './query-understanding';
import { hybridSearch, applyBusinessBoosts } from './hybrid-search';
import { rerankResults } from './reranker';

// 1. Understand
const slots = await extractQuerySlots(query);

// 2. Search
let results = await hybridSearch(query, slots, { nResults: 30 });

// 3. Boost
results = applyBusinessBoosts(results, slots);

// 4. Rerank
results = await rerankResults(query, slots, results, {
  useLLM: true,
  diversify: true,
  topK: 5
});
```

## 🎨 Response Format

```typescript
{
  query: string,
  slots: QuerySlots,
  results: [
    {
      id: string,
      document: string,
      metadata: {
        name: string,
        price: number,
        rating: number,
        categories: string,
        tags: string,
        // ... more fields
      },
      score: number,
      llmReason?: string  // Only if LLM reranking used
    }
  ],
  metadata: {
    totalCandidates: number,
    usedLLMRerank: boolean,
    diversified: boolean
  }
}
```

## ⚙️ Configuration Options

### searchProducts()
```typescript
{
  useLLMRerank: boolean,  // true = slow/quality, false = fast/good
  diversify: boolean,     // true = prevent similar results
  topK: number           // default: 5
}
```

### hybridSearch()
```typescript
{
  nResults: number,       // default: 30 candidates
  vectorWeight: number,   // default: 0.7
  keywordWeight: number,  // default: 0.3
  applyFilters: boolean   // default: true
}
```

### rerankResults()
```typescript
{
  useLLM: boolean,       // default: false
  diversify: boolean,    // default: true
  topK: number          // default: 10
}
```

## 📊 Slot Fields (QuerySlots)

```typescript
{
  // Core
  intent: 'search' | 'buy' | 'compare' | 'recommend' | 'info',
  semanticQuery: string,
  
  // Context
  occasion?: string,        // "new year", "birthday", etc.
  recipient?: string,       // "daughter", "mom", "girlfriend"
  relationship?: string,    // "family", "romantic", etc.
  
  // Preferences
  categories?: string[],
  hashtags?: string[],
  colors?: string[],
  style?: string,
  
  // Constraints
  budgetMin?: number,
  budgetMax?: number,
  urgent?: boolean,
  deliveryDate?: string,
  deliveryTime?: string,
  
  // Clarification
  needsClarification?: string[]
}
```

## 🔍 Filter Conversion

Slots automatically convert to ChromaDB filters:

| Slot | Filter |
|------|--------|
| `budgetMin: 100000` | `price: { $gte: 100000 }` |
| `budgetMax: 200000` | `price: { $lte: 200000 }` |
| `urgent: true` | `preparationTime: { $lte: 120 }` |
| Keywords: "sale", "discount" | `isDiscount: { $eq: true }` |
| Always applied | `status: { $eq: 'ACTIVE' }` |

## 🚀 Performance Tips

1. **Fast mode (210ms):** `useLLMRerank: false`
2. **Quality mode (700ms):** `useLLMRerank: true`
3. **Balance:** Use LLM only for high-value queries
4. **Caching:** Cache frequent queries at application level
5. **Batch:** Group similar queries when possible

## 🐛 Debugging

```typescript
// Enable verbose logging
console.log('Query slots:', slots);
console.log('Filters:', slotsToFilters(slots));
console.log('Results before boost:', results.slice(0, 3));
console.log('Results after boost:', boostedResults.slice(0, 3));
```

## 📚 Documentation

- `README.md` - Quick start guide
- `MERMAID_FLOW.md` - Complete architecture diagrams
- `PROJECT_SUMMARY.md` - Implementation summary
- Inline JSDoc - In each `.ts` file

## 🎯 Typical Latency

| Stage | Time |
|-------|------|
| Query Understanding | 60ms |
| Hybrid Search | 100ms |
| Business Boosts | 20ms |
| Heuristic Reranking | 15ms |
| **Total (Fast)** | **~210ms** |
| LLM Reranking (add) | +500ms |
| **Total (Quality)** | **~700ms** |

## 💡 Best Practices

1. **Always call** `extractQuerySlots()` first
2. **Check** `needsClarification()` for ambiguous queries
3. **Use** heuristic reranking by default
4. **Reserve** LLM reranking for complex/high-value queries
5. **Enable** diversification unless showing "similar items"
6. **Monitor** slot extraction quality to improve prompts
7. **Tune** boost weights based on business metrics

## 🌐 Language Support

The system automatically handles:
- **English:** "roses for girlfriend"
- **Russian:** "розы для девушки"
- **Uzbek:** "qiz uchun atirgullar"

No language detection needed - LLM handles all three.

## ⚠️ Common Issues

1. **"Expected 'where' to have exactly one operator"**
   - Fixed: Use `$and` for multiple filters
   
2. **LLM returns 0 products**
   - Check response format in `llmRerank()`
   
3. **Slow queries**
   - Reduce `nResults` in `hybridSearch()`
   - Disable LLM reranking
   
4. **Poor relevance**
   - Check slot extraction accuracy
   - Tune business boost weights
   - Enable LLM reranking

## 🔗 Quick Links

- ChromaDB Docs: https://docs.trychroma.com/
- OpenAI Embeddings: https://platform.openai.com/docs/guides/embeddings
- BM25 Algorithm: https://en.wikipedia.org/wiki/Okapi_BM25
