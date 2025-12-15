# AI E-Commerce Search System - Architecture Flow

Complete architecture for the AI-powered product search system with query understanding, hybrid retrieval, and intelligent reranking.

## System Architecture Flow

```mermaid
flowchart TB
    Start([User Query]) --> Input["User Input<br/>(Multilingual: en/ru/uz)"]
    
    Input --> Phase1
    
    subgraph Phase1["🧠 Query Understanding"]
        direction TB
        P1A[LLM Slot Extraction<br/>GPT-4.1-mini + JSON Schema]
        P1B[Extract Structured Slots:<br/>• intent, occasion, recipient<br/>• categories, colors, style<br/>• budget min/max<br/>• urgent flag, delivery time]
        P1C[Generate Semantic Query<br/>Cleaned search text]
        P1D{Need<br/>Clarification?}
        P1E[Smart Questions<br/>LLM-generated<br/>Language-aware<br/>Max 2 questions]
        
        P1A --> P1B
        P1B --> P1C
        P1C --> P1D
        P1D -->|Yes - Missing critical info| P1E
        P1D -->|No - Sufficient context| P1F[Continue]
        P1E -->|User answers| P1B
    end
    
    Phase1 --> Phase2
    
    subgraph Phase2["🔍 Hybrid Search + Filters"]
        direction TB
        P2A[Build ChromaDB Filters<br/>• status = ACTIVE<br/>• price range<br/>• preparationTime if urgent<br/>• isDiscount if needed]
        P2B[Vector Search<br/>text-embedding-3-small<br/>Semantic similarity]
        P2C[Keyword Search<br/>BM25 scoring<br/>Term frequency]
        P2D[Retrieve 30-60 Candidates]
        P2E[Hybrid Score<br/>70% Vector + 30% Keyword]
        
        P2A --> P2B
        P2A --> P2C
        P2B --> P2D
        P2C --> P2D
        P2D --> P2E
    end
    
    Phase2 --> Phase3
    
    subgraph Phase3["📈 Business Logic Boosts"]
        direction TB
        P3A[Popularity Boost<br/>+30% based on sold/views]
        P3B[Rating Boost<br/>+20% for high ratings]
        P3C[Discount Boost<br/>+10% if seeking deals]
        P3D[Category/Tag Match<br/>+15% each]
        P3E[Freshness<br/>+5% if recent]
        
        P3A --> P3F[Combined Score]
        P3B --> P3F
        P3C --> P3F
        P3D --> P3F
        P3E --> P3F
    end
    
    Phase3 --> Phase4
    
    subgraph Phase4["🎯 Reranking + Diversification"]
        direction TB
        P4A{Use LLM<br/>Rerank?}
        P4B[LLM Reranking<br/>GPT-4.1-mini evaluates<br/>intent match]
        P4C[Heuristic Reranking<br/>Fast rule-based<br/>scoring]
        P4D[Diversify Results<br/>Max 2 per category<br/>Max 3 per price band]
        P4E[Final Top-K Selection<br/>Default: 5 products]
        
        P4A -->|Yes - High quality| P4B
        P4A -->|No - Low latency| P4C
        P4B --> P4D
        P4C --> P4D
        P4D --> P4E
    end
    
    Phase4 --> Output[["📦 Final Results<br/>+ Slots<br/>+ Reasoning"]]
    
    style Phase1 fill:#e1f5ff
    style Phase2 fill:#fff3e0
    style Phase3 fill:#f3e5f5
    style Phase4 fill:#e8f5e9
    style Output fill:#fff9c4
```

---

## Data Preparation Pipeline

```mermaid
flowchart LR
    Mongo[(MongoDB<br/>Products + Categories + Tags)] --> Prepare[prepare.ts<br/>Fetch & Transform]
    Prepare --> Dataset[product_dataset.json<br/>5,735 products]
    Dataset --> Index[index-products.ts<br/>Batch insert]
    Index --> Chroma[(ChromaDB<br/>Vector Index)]
    
    style Mongo fill:#e3f2fd
    style Prepare fill:#fff3e0
    style Dataset fill:#f1f8e9
    style Index fill:#fce4ec
    style Chroma fill:#e8eaf6
```

## Module Architecture

### Core Modules

| Module | Purpose | Key Functions |
|--------|---------|---------------|
| `query-understanding.ts` | Extract structured slots from natural language | `extractQuerySlots()`, `slotsToFilters()` |
| `clarification.ts` | Generate smart follow-up questions | `generateClarificationQuestions()` |
| `hybrid-search.ts` | Vector + keyword search with filters | `hybridSearch()`, `applyBusinessBoosts()` |
| `reranker.ts` | LLM and heuristic reranking | `llmRerank()`, `heuristicRerank()`, `diversifyResults()` |
| `complete-search.ts` | End-to-end search pipeline | `searchProducts()` |

### Data Preparation

| Module | Purpose |
|--------|---------|
| `prepare.ts` | Fetch from MongoDB, prepare embeddings, save to JSON |
| `index-products.ts` | Load JSON, batch insert to ChromaDB |

### Test Files

- `test-query-understanding.ts` - Test slot extraction
- `test-hybrid-search.ts` - Test hybrid retrieval
- `test-reranker.ts` - Compare reranking strategies
- `test-conversation.ts` - Test clarification flow

---
        
        V1 --> V2
        V2 --> V3
        V3 --> V4
    end
    
    BuildWhere --> KeywordSearch
    
    subgraph KeywordSearch[" Keyword Search (BM25) "]
        direction TB
        K1[Load product_dataset.json]
        K2[Tokenize Query & Documents]
        K3[Calculate BM25 Score<br/>k1=1.5, b=0.75]
        K4[Filter: score > 0.5]
        K5[Apply metadata filters]
        K6[Select top 5 keyword matches]
        
        K1 --> K2
        K2 --> K3
        K3 --> K4
        K4 --> K5
        K5 --> K6
    end
    
    VectorSearch --> Combine
    KeywordSearch --> Combine
    
    subgraph Combine[" Combine & Score "]
        direction TB
        C1[Normalize Vector Scores<br/>score = 1 - distance]
        C2[Normalize Keyword Scores<br/>score / 5, cap at 1]
        C3[Hybrid Score<br/>= 0.7 × vector + 0.3 × keyword]
        C4[Merge Results<br/>Remove duplicates]
        C5[Sort by Score Descending]
        
        C1 --> C3
        C2 --> C3
        C3 --> C4
        C4 --> C5
    end
    
    Combine --> Results[Top 30 Hybrid Results]
    Results --> End([Return to Boosting Phase])
    
    style Start fill:#e1f5ff
    style End fill:#e7f9e7
    style VectorSearch fill:#e3f2fd
    style KeywordSearch fill:#fff3e0
    style Combine fill:#f3e5f5
```

## 5. Business Logic Boosting System

```mermaid
flowchart TD
    Start([Hybrid Search Results]) --> Iterate[For Each Product]
    
    Iterate --> PopBoost[Popularity Boost]
    
    subgraph PopBoost[" Popularity Boost "]
        direction TB
        P1[Calculate:<br/>normalized_sold × 0.7<br/>+ normalized_views × 0.3]
        P2[Boost: +0% to +30%<br/>based on popularity score]
    end
    
    PopBoost --> RatingBoost[Rating Boost]
    
    subgraph RatingBoost[" Rating Boost "]
        direction TB
        R1[Rating: 0-100 scale]
        R2[Boost: +0% to +20%<br/>boost = rating / 100 × 0.2]
    end
    
    RatingBoost --> DiscountBoost[Discount Boost]
    
    subgraph DiscountBoost[" Discount Boost "]
        direction TB
        D1{isDiscount = true<br/>AND query mentions<br/>cheap/sale/discount?}
        D2[Boost: +10%]
        D3[Boost: +0%]
        D1 -->|Yes| D2
        D1 -->|No| D3
    end
    
    DiscountBoost --> FreshBoost[Freshness Boost]
    
    subgraph FreshBoost[" Freshness Boost "]
        direction TB
        F1[Calculate days since<br/>product creation]
        F2{Age < 30 days?}
        F3[Boost: +5%]
        F4[Boost: +0%]
        F1 --> F2
        F2 -->|Yes| F3
        F2 -->|No| F4
    end
    
    FreshBoost --> CategoryBoost[Category Match Boost]
    
    subgraph CategoryBoost[" Category Match Boost "]
        direction TB
        CA1{Product category matches<br/>user's preferred categories?}
        CA2[Boost: +15%]
        CA3[Boost: +0%]
        CA1 -->|Yes| CA2
        CA1 -->|No| CA3
    end
    
    CategoryBoost --> TagBoost[Tag Match Boost]
    
    subgraph TagBoost[" Tag Match Boost "]
        direction TB
        T1{Product tags match<br/>user's preferred hashtags?}
        T2[Boost: +15%]
        T3[Boost: +0%]
        T1 -->|Yes| T2
        T1 -->|No| T3
    end
    
    TagBoost --> Calculate[Calculate Final Score]
    
    subgraph Calculate[" Final Score Calculation "]
        direction TB
        CS1[Sum all boosts<br/>total_boost = 1.0 + Σ boosts]
        CS2[final_score = hybrid_score × total_boost]
    end
    
    Calculate --> Sort[Sort All Results<br/>by final_score DESC]
    
    Sort --> End([Return Boosted Results])
    
    style Start fill:#e1f5ff
    style End fill:#e7f9e7
    style PopBoost fill:#e8f5e9
    style RatingBoost fill:#fff3e0
    style DiscountBoost fill:#fce4ec
    style FreshBoost fill:#e1bee7
    style CategoryBoost fill:#c5cae9
    style TagBoost fill:#b2dfdb
    style Calculate fill:#ffccbc
```

## 6. Reranking & Diversification

```mermaid
flowchart TD
    Start([Boosted Results]) --> Choice{Use LLM<br/>Reranking?}
    
    Choice -->|Yes| LLMRerank[LLM Reranking]
    Choice -->|No| HeuristicRerank[Heuristic Reranking]
    
    subgraph LLMRerank[" LLM Reranking (GPT-4.1-mini) "]
        direction TB
        L1[Select Top 20 Products]
        L2[Build Context:<br/>- User query<br/>- User slots<br/>- Product details]
        L3[Prompt GPT-4.1-mini:<br/>Evaluate relevance<br/>for user intent]
        L4[Receive Rankings:<br/>index, score, reason]
        L5[Blend Scores:<br/>60% LLM + 40% Hybrid]
        L6[Add Unranked Products<br/>with penalty]
        
        L1 --> L2
        L2 --> L3
        L3 --> L4
        L4 --> L5
        L5 --> L6
    end
    
    subgraph HeuristicRerank[" Heuristic Reranking "]
        direction TB
        H1[Category Match: +25%]
        H2[Tag Match: +20%]
        H3[Budget Appropriateness:<br/>+15% if near mid-range]
        H4[Urgency Penalty:<br/>×0.7 if slow prep]
        H5[Quality Signals:<br/>+10% for rating > 50<br/>+10% for sold > 10]
        H6[Apply All Boosts]
        
        H1 --> H6
        H2 --> H6
        H3 --> H6
        H4 --> H6
        H5 --> H6
    end
    
    LLMRerank --> Diversify
    HeuristicRerank --> Diversify
    
    subgraph Diversify[" Result Diversification "]
        direction TB
        DV1[Initialize Counters:<br/>- per category<br/>- per price band]
        DV2[For Each Product:]
        DV3{Category count<br/>< maxPerCategory<br/>AND<br/>Price band count<br/>< maxPerPriceBand?}
        DV4[Add to Final Results]
        DV5[Skip Product]
        DV6[Fill to Minimum 5<br/>if needed]
        
        DV1 --> DV2
        DV2 --> DV3
        DV3 -->|Yes| DV4
        DV3 -->|No| DV5
        DV4 --> DV2
        DV5 --> DV2
        DV2 --> DV6
    end
    
    Diversify --> Final[Select Top K Results<br/>Default: 5 products]
    
    Final --> End([Return Final Results])
    
    style Start fill:#e1f5ff
    style End fill:#e7f9e7
    style LLMRerank fill:#fce4ec
    style HeuristicRerank fill:#fff3e0
    style Diversify fill:#e8f5e9
```

## 7. Complete System Architecture

```mermaid
graph TB
    subgraph External[" External Services "]
        OpenAI[OpenAI API<br/>- text-embedding-3-small<br/>- GPT-4.1-mini<br/>- GPT-4.1-mini]
        MongoDB[(MongoDB<br/>- Products<br/>- Categories<br/>- Hashtags)]
    end
    
    subgraph DataPrep[" Data Preparation Layer "]
        PrepareTS[prepare.ts<br/>Data extraction<br/>& normalization]
        Dataset[product_dataset.json<br/>13MB, 5,735 products]
    end
    
    subgraph Indexing[" Indexing Layer "]
        IndexTS[index-products.ts<br/>Batch embedding<br/>& storage]
        ChromaDB[(ChromaDB<br/>500MB<br/>Vector index)]
    end
    
    subgraph SearchEngine[" Search Engine Layer "]
        QueryUnderstand[query-understanding.ts<br/>Slot extraction<br/>Intent detection]
        HybridSearch[hybrid-search.ts<br/>Vector + Keyword<br/>BM25 scoring]
        Reranker[reranker.ts<br/>LLM/Heuristic reranking<br/>Diversification]
    end
    
    subgraph Application[" Application Layer "]
        CompleteSearch[complete-search.ts<br/>End-to-end pipeline]
        TestFiles[Test Files:<br/>- test-query-understanding.ts<br/>- test-hybrid-search.ts<br/>- test-reranker.ts<br/>- test-enhanced-search.ts]
    end
    
    subgraph UserInterface[" User Interface "]
        UserQuery([User Query Input])
        Results([Ranked Product Results])
    end
    
    MongoDB -->|Extract| PrepareTS
    OpenAI -->|Embeddings| PrepareTS
    PrepareTS -->|Generate| Dataset
    Dataset -->|Load| IndexTS
    IndexTS -->|Store| ChromaDB
    OpenAI -->|Embeddings| IndexTS
    
    UserQuery -->|Query| CompleteSearch
    CompleteSearch -->|Extract Slots| QueryUnderstand
    OpenAI -->|Structured Output| QueryUnderstand
    QueryUnderstand -->|Filters + Query| HybridSearch
    HybridSearch -->|Search| ChromaDB
    OpenAI -->|Embeddings| HybridSearch
    HybridSearch -->|Candidates| Reranker
    OpenAI -->|Evaluation| Reranker
    Reranker -->|Final Results| CompleteSearch
    CompleteSearch -->|Return| Results
    
    TestFiles -.->|Test| SearchEngine
    
    style External fill:#e3f2fd
    style DataPrep fill:#fff3e0
    style Indexing fill:#f1f8e9
    style SearchEngine fill:#fce4ec
    style Application fill:#e8eaf6
    style UserInterface fill:#c8e6c9
```

## 8. Performance & Latency Breakdown

```mermaid
gantt
    title Search Query Latency Timeline (Typical Request)
    dateFormat X
    axisFormat %L ms
    
    section Query Understanding
    OpenAI API Call (GPT-4.1-mini)    :a1, 0, 50
    Slot Extraction & Parsing         :a2, after a1, 10
    
    section Hybrid Search
    Build Filters                     :b1, after a2, 5
    Vector Search (ChromaDB + OpenAI) :b2, after b1, 70
    Keyword Search (BM25)             :b3, after b1, 15
    Combine Results                   :b4, after b2, 10
    
    section Business Boosts
    Apply All Boosts                  :c1, after b4, 15
    Sort Results                      :c2, after c1, 5
    
    section Reranking
    Heuristic Rerank                  :d1, after c2, 10
    Diversification                   :d2, after d1, 5
    
    section Response
    Format JSON                       :e1, after d2, 10
    Return to User                    :e2, after e1, 5
```

**Average Latencies:**
- **Query Understanding:** 60ms (50ms OpenAI + 10ms processing)
- **Hybrid Search:** 100ms (70ms vector + 15ms keyword + 15ms combine)
- **Business Boosts:** 20ms
- **Reranking (Heuristic):** 15ms
- **Response Formatting:** 15ms
- **Total (without LLM rerank):** ~210ms
- **Total (with LLM rerank):** ~700ms (adds 500ms for GPT-4.1-mini call)

## 9. Data Flow Summary

```mermaid
sequenceDiagram
    participant User
    participant System
    participant OpenAI
    participant ChromaDB
    participant Dataset
    
    Note over User,Dataset: Search Phase (Runtime)
    
    User->>System: Enter Query (e.g., "roses for girlfriend urgent")
    
    System->>OpenAI: Extract Query Slots (GPT-4.1-mini)
    OpenAI-->>System: QuerySlots {intent, recipient, urgent, etc.}
    
    System->>System: Build ChromaDB Filters
    
    par Vector Search
        System->>OpenAI: Generate Query Embedding
        OpenAI-->>System: Embedding Vector
        System->>ChromaDB: Query with Filters
        ChromaDB-->>System: Vector Results (30)
    and Keyword Search
        System->>Dataset: Load Product Data
        Dataset-->>System: All Products
        System->>System: BM25 Keyword Matching
    end
    
    System->>System: Combine Hybrid Scores (70% vector + 30% keyword)
    System->>System: Apply Business Boosts (popularity, rating, etc.)
    
    alt Use LLM Reranking
        System->>OpenAI: Evaluate Top 20 Products (GPT-4.1-mini)
        OpenAI-->>System: Rankings with Reasons
        System->>System: Blend Scores (60% LLM + 40% Hybrid)
    else Use Heuristic Reranking
        System->>System: Apply Rule-based Boosts
    end
    
    System->>System: Diversify Results (max per category/price band)
    System->>System: Select Top K (default 5)
    
    System-->>User: Return Ranked Products with Metadata
```

## 10. File Structure & Dependencies

```mermaid
graph LR
    subgraph Core[" Core Modules "]
        QU[query-understanding.ts<br/>QuerySlots extraction]
        HS[hybrid-search.ts<br/>Vector + Keyword search]
        RR[reranker.ts<br/>LLM & Heuristic reranking]
        CS[complete-search.ts<br/>Full pipeline]
    end
    
    subgraph Data[" Data Pipeline "]
        IT[index.ts<br/>MongoDB connector]
        PT[prepare.ts<br/>Data preparation]
        IP[index-products.ts<br/>ChromaDB indexing]
    end
    
    subgraph Tests[" Test Suites "]
        TQU[test-query-understanding.ts]
        THS[test-hybrid-search.ts]
        TRR[test-reranker.ts]
        TES[test-enhanced-search.ts]
        TS[test-search.ts]
    end
    
    subgraph Storage[" Data Storage "]
        PD[product_dataset.json<br/>13MB]
        CD[(ChromaDB<br/>500MB)]
    end
    
    subgraph External[" External APIs "]
        OAI[OpenAI API]
        MDB[(MongoDB)]
    end
    
    IT -->|Extract| MDB
    IT -->|Use| OAI
    PT -->|Extract| MDB
    PT -->|Generate| PD
    PT -->|Embed| OAI
    
    PD -->|Load| IP
    IP -->|Store| CD
    IP -->|Embed| OAI
    
    QU -->|Call| OAI
    HS -->|Query| CD
    HS -->|Load| PD
    HS -->|Embed| OAI
    RR -->|Call| OAI
    
    CS -->|Use| QU
    CS -->|Use| HS
    CS -->|Use| RR
    
    TQU -.->|Test| QU
    THS -.->|Test| HS
    TRR -.->|Test| RR
    TES -.->|Test| CS
    TS -.->|Test| HS
    
    style Core fill:#e8f5e9
    style Data fill:#fff3e0
    style Tests fill:#e1f5fe
    style Storage fill:#f3e5f5
    style External fill:#fce4ec
```

## Key Features Highlighted

### 1. **Multi-language Support**
- English, Russian, Uzbek query understanding
- Multilingual product metadata (en, ru, uz)

### 2. **Intelligent Query Understanding**
- Intent detection (search/buy/compare/recommend)
- Context extraction (occasion, recipient, budget)
- Automatic clarification questions

### 3. **Hybrid Search**
- **Vector Search:** Semantic similarity using OpenAI embeddings
- **Keyword Search:** BM25 algorithm for exact matches
- **Weighted Combination:** 70% vector + 30% keyword

### 4. **Business Logic**
- Popularity boost (sold + views)
- Rating-based ranking
- Discount and freshness boosts
- Category and tag matching

### 5. **Advanced Reranking**
- **LLM Reranking:** GPT-4.1-mini evaluates relevance
- **Heuristic Reranking:** Fast rule-based scoring
- **Diversification:** Prevents result monotony

### 6. **Performance Optimization**
- Batch embedding generation
- HNSW vector index in ChromaDB
- Strategic result count (30 candidates → 5 final)
- Sub-second query latency

### 7. **Filter Capabilities**
- Price range filtering
- Urgency-based preparation time
- Discount-seeking queries
- Active product status

## Technology Stack

- **Runtime:** Bun
- **Language:** TypeScript
- **Vector DB:** ChromaDB with HNSW index
- **Embeddings:** OpenAI text-embedding-3-small (1536 dimensions)
- **LLM:** GPT-4.1-mini (understanding), GPT-4.1-mini (reranking)
- **Source DB:** MongoDB
- **Search Algorithm:** Hybrid (Vector + BM25)
- **Dataset Size:** 5,735 products

