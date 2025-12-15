# AI E-Commerce Recommendation System - Complete Flow Diagram

This document contains comprehensive Mermaid flow diagrams showing how the AI recommendation system works, including all steps and details.

## 1. Complete End-to-End System Flow

```mermaid
flowchart TB
    Start([User Enters Query]) --> QueryInput["User Query<br/>(English/Russian/Uzbek)"]
    
    QueryInput --> QueryUnderstanding[Query Understanding]
    
    subgraph QueryUnderstanding[" Query Understanding Phase "]
        direction TB
        Q1[Extract Query Slots<br/>via OpenAI GPT-4.1-mini]
        Q2[Structured Output:<br/>- intent, occasion, recipient<br/>- categories, hashtags<br/>- budget range<br/>- urgency, delivery needs]
        Q3[Generate Semantic Query<br/>Clean 3-10 word summary]
        Q4[Calculate Confidence Scores]
        Q5{Needs<br/>Clarification?}
        Q6[Generate Follow-up Questions<br/>Max 2 questions]
        
        Q1 --> Q2
        Q2 --> Q3
        Q3 --> Q4
        Q4 --> Q5
        Q5 -->|Yes| Q6
        Q5 -->|No| Q7[Proceed with Search]
        Q6 --> Q7
    end
    
    QueryUnderstanding --> HybridSearch
    
    subgraph HybridSearch[" Hybrid Search Phase "]
        direction TB
        H1[Build ChromaDB Filters<br/>- Price range<br/>- Active status<br/>- Urgent delivery<br/>- Discount flag]
        H2[Vector Search<br/>OpenAI text-embedding-3-small]
        H3[Keyword Search<br/>BM25 Algorithm]
        H4[Retrieve Top 30-60<br/>Candidates]
        H5[Apply Metadata Filters]
        H6[Combine Scores<br/>70% Vector + 30% Keyword]
        
        H1 --> H2
        H1 --> H3
        H2 --> H4
        H3 --> H4
        H4 --> H5
        H5 --> H6
    end
    
    HybridSearch --> BusinessBoosts
    
    subgraph BusinessBoosts[" Business Logic Boosts "]
        direction TB
        B1[Popularity Boost<br/>+10-30% based on sold/views]
        B2[Rating Boost<br/>+0-20% for high ratings]
        B3[Discount Boost<br/>+10% if seeking deals]
        B4[Freshness Boost<br/>+5% for products < 30 days]
        B5[Category Match Boost<br/>+15% for category alignment]
        B6[Tag Match Boost<br/>+15% for hashtag alignment]
        B7[Recalculate Final Scores]
        
        B1 --> B7
        B2 --> B7
        B3 --> B7
        B4 --> B7
        B5 --> B7
        B6 --> B7
    end
    
    BusinessBoosts --> Reranking
    
    subgraph Reranking[" Reranking Phase "]
        direction TB
        R1{Use LLM<br/>Reranking?}
        R2[LLM Rerank<br/>GPT-4o-mini evaluates<br/>top 20 products]
        R3[Heuristic Rerank<br/>Fast rule-based scoring]
        R4[Blend Scores<br/>60% LLM + 40% Hybrid]
        R5[Diversify Results<br/>- Max 2 per category<br/>- Max 3 per price band]
        R6[Select Top K<br/>Default: 5 products]
        
        R1 -->|Yes| R2
        R1 -->|No| R3
        R2 --> R4
        R3 --> R5
        R4 --> R5
        R5 --> R6
    end
    
    Reranking --> Results[Final Results<br/>with Scores & Metadata]
    Results --> End([Return to User])
    
    style QueryInput fill:#e1f5ff
    style Results fill:#e7f9e7
    style QueryUnderstanding fill:#fff4e6
    style HybridSearch fill:#f3e5f5
    style BusinessBoosts fill:#e8f5e9
    style Reranking fill:#fce4ec
```

## 2. Data Preparation & Indexing Pipeline

```mermaid
flowchart LR
    subgraph MongoDB[" MongoDB Database "]
        direction TB
        M1[(Products Collection<br/>5,735 active products)]
        M2[(Categories Collection<br/>Multi-language names)]
        M3[(Hashtags Collection<br/>Multi-language tags)]
    end
    
    subgraph Prepare[" prepare.ts "]
        direction TB
        P1[Connect to MongoDB]
        P2[Fetch Products<br/>Filter: isDeleted=false<br/>status=ACTIVE]
        P3[Fetch Categories & Hashtags]
        P4[Build Lookup Maps]
        P5[For Each Product:<br/>- Generate embedding text<br/>- Add multilingual names<br/>- Calculate popularity<br/>- Normalize scores]
        P6[Save to product_dataset.json]
        
        P1 --> P2
        P1 --> P3
        P3 --> P4
        P2 --> P5
        P4 --> P5
        P5 --> P6
    end
    
    subgraph Dataset[" product_dataset.json "]
        direction TB
        D1[5,735 Products<br/>Size: ~13MB]
        D2[Each Product:<br/>- id, document text<br/>- metadata object]
        D1 --> D2
    end
    
    subgraph Index[" index-products.ts "]
        direction TB
        I1[Initialize ChromaDB Client]
        I2[Create/Get Collection<br/>'products_v2']
        I3[Configure OpenAI Embedder<br/>text-embedding-3-small]
        I4[Load product_dataset.json]
        I5[Batch Insert<br/>100 products per batch]
        I6[Generate Embeddings<br/>via OpenAI API]
        I7[Store in ChromaDB]
        
        I1 --> I2
        I2 --> I3
        I3 --> I4
        I4 --> I5
        I5 --> I6
        I6 --> I7
    end
    
    subgraph ChromaDB[" ChromaDB Storage "]
        direction TB
        C1[chroma.sqlite3<br/>~500MB]
        C2[Vector Index: HNSW]
        C3[Metadata Filters Ready]
        C1 --> C2
        C2 --> C3
    end
    
    MongoDB --> Prepare
    Prepare --> Dataset
    Dataset --> Index
    Index --> ChromaDB
    
    style MongoDB fill:#e3f2fd
    style Prepare fill:#fff3e0
    style Dataset fill:#f1f8e9
    style Index fill:#fce4ec
    style ChromaDB fill:#e8eaf6
```

## 3. Query Understanding Deep Dive

```mermaid
flowchart TD
    Start([User Query Input]) --> Parse[Parse with GPT-4.1-mini]
    
    Parse --> Structured[Structured Output Extraction]
    
    subgraph Structured[" Structured Slot Extraction "]
        direction TB
        S1[Intent Detection<br/>search/buy/compare/recommend]
        S2[Shopping Context<br/>- occasion<br/>- recipient<br/>- relationship]
        S3[Product Preferences<br/>- categories<br/>- hashtags<br/>- colors<br/>- style]
        S4[Constraints<br/>- budgetMin/Max<br/>- deliveryDate/Time<br/>- urgent flag]
        S5[Semantic Query<br/>Clean 3-10 word summary]
        
        S1 --> Result
        S2 --> Result
        S3 --> Result
        S4 --> Result
        S5 --> Result[QuerySlots Object]
    end
    
    Result --> Filters[Convert to ChromaDB Filters]
    
    subgraph Filters[" Filter Conversion "]
        direction TB
        F1[Budget → price range filter]
        F2[Urgent → preparationTime ≤ 120 min]
        F3[Discount keywords → isDiscount = true]
        F4[Status → ACTIVE only]
        F5[Combine with $and operator]
        
        F1 --> F5
        F2 --> F5
        F3 --> F5
        F4 --> F5
    end
    
    Filters --> Clarify{Needs Clarification?}
    
    Clarify -->|Yes| Questions[Generate 1-2 Questions<br/>- Budget?<br/>- Recipient age?<br/>- Delivery date?<br/>- Style preference?]
    
    Clarify -->|No| Ready[Ready for Search]
    Questions --> Ready
    
    Ready --> End([Proceed to Search])
    
    style Start fill:#e1f5ff
    style End fill:#e7f9e7
    style Structured fill:#fff9c4
    style Filters fill:#f3e5f5
```

## 4. Hybrid Search Algorithm

```mermaid
flowchart TD
    Start([Query + Slots]) --> Init[Initialize ChromaDB Client]
    
    Init --> BuildWhere[Build WHERE Clause]
    
    subgraph BuildWhere[" Build Filter Conditions "]
        direction TB
        W1[status = 'ACTIVE']
        W2[price ≥ budgetMin<br/>if specified]
        W3[price ≤ budgetMax<br/>if specified]
        W4[preparationTime ≤ 120<br/>if urgent]
        W5[isDiscount = true<br/>if seeking deals]
        W6[Combine with $and]
        
        W1 --> W6
        W2 --> W6
        W3 --> W6
        W4 --> W6
        W5 --> W6
    end
    
    BuildWhere --> VectorSearch
    
    subgraph VectorSearch[" Vector Search "]
        direction TB
        V1[Generate Query Embedding<br/>via OpenAI API]
        V2[Search ChromaDB Collection<br/>with filters]
        V3[Retrieve nResults × 2<br/>candidates]
        V4[Calculate Cosine Similarity<br/>Distance → Score]
        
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
    
    subgraph LLMRerank[" LLM Reranking (GPT-4o-mini) "]
        direction TB
        L1[Select Top 20 Products]
        L2[Build Context:<br/>- User query<br/>- User slots<br/>- Product details]
        L3[Prompt GPT-4o-mini:<br/>Evaluate relevance<br/>for user intent]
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
        OpenAI[OpenAI API<br/>- text-embedding-3-small<br/>- GPT-4.1-mini<br/>- GPT-4o-mini]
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
- **Total (with LLM rerank):** ~700ms (adds 500ms for GPT-4o-mini call)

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
        System->>OpenAI: Evaluate Top 20 Products (GPT-4o-mini)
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
- **LLM Reranking:** GPT-4o-mini evaluates relevance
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
- **LLM:** GPT-4.1-mini (understanding), GPT-4o-mini (reranking)
- **Source DB:** MongoDB
- **Search Algorithm:** Hybrid (Vector + BM25)
- **Dataset Size:** 5,735 products

