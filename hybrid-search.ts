import { ChromaClient } from 'chromadb';
import { OpenAIEmbeddingFunction } from '@chroma-core/openai';
import { type QuerySlots } from './query-understanding';
import * as fs from 'fs';

// Initialize ChromaDB Client
const client = new ChromaClient();
const embedder = new OpenAIEmbeddingFunction({
	modelName: 'text-embedding-3-small',
});

export interface ProductMetadata {
	name: string;
	price: number;
	rating: number;
	popularity: number;
	categories: string;
	tags: string;
	sold: number;
	views: number;
	type: string;
	status: string;
	slug: string;
	isDiscount: boolean;
	discountCost: number;
	preparationTime: number;
	createdAt: string;
}

export interface SearchResult {
	id: string;
	document: string;
	metadata: ProductMetadata;
	score: number; // Combined score from vector + keyword + filters
	matchType: 'vector' | 'keyword' | 'hybrid';
}

/**
 * BM25 keyword scoring (simplified version)
 * Scores based on term frequency and document length
 */
function bm25Score(query: string, document: string, k1: number = 1.5, b: number = 0.75): number {
	const queryTerms = query.toLowerCase().split(/\s+/);
	const docTerms = document.toLowerCase().split(/\s+/);
	const docLength = docTerms.length;
	const avgDocLength = 100; // Approximate average for our products

	let score = 0;
	for (const term of queryTerms) {
		const termFreq = docTerms.filter((t) => t.includes(term) || term.includes(t)).length;
		if (termFreq > 0) {
			const idf = Math.log(1 + 1 / (termFreq + 1)); // Simplified IDF
			const numerator = termFreq * (k1 + 1);
			const denominator = termFreq + k1 * (1 - b + (b * docLength) / avgDocLength);
			score += idf * (numerator / denominator);
		}
	}
	return score;
}

/**
 * Check if product matches metadata filters
 */
function matchesFilters(metadata: ProductMetadata, filters: Record<string, any>): boolean {
	for (const [key, condition] of Object.entries(filters)) {
		const value = (metadata as any)[key];

		if (typeof condition === 'object') {
			// Handle comparison operators
			if ('$eq' in condition && value !== condition.$eq) return false;
			if ('$ne' in condition && value === condition.$ne) return false;
			if ('$gt' in condition && value <= condition.$gt) return false;
			if ('$gte' in condition && value < condition.$gte) return false;
			if ('$lt' in condition && value >= condition.$lt) return false;
			if ('$lte' in condition && value > condition.$lte) return false;
			if ('$in' in condition && !condition.$in.includes(value)) return false;
		} else {
			// Direct equality
			if (value !== condition) return false;
		}
	}
	return true;
}

/**
 * Hybrid search combining vector similarity, keyword matching, and metadata filters
 */
export async function hybridSearch(
	query: string,
	slots: QuerySlots,
	options: {
		nResults?: number;
		vectorWeight?: number; // 0-1, weight for vector similarity
		keywordWeight?: number; // 0-1, weight for keyword matching
		applyFilters?: boolean;
	} = {},
): Promise<SearchResult[]> {
	const {
		nResults = 30, // Retrieve more for reranking later
		vectorWeight = 0.7,
		keywordWeight = 0.3,
		applyFilters = true,
	} = options;

	// Get collection
	const collection = await client.getCollection({
		name: 'products_v2',
		embeddingFunction: embedder,
	});

	// Build ChromaDB where clause from slots
	const conditions: Record<string, any>[] = [];

	// Always filter for ACTIVE products
	conditions.push({ status: { $eq: 'ACTIVE' } });

	// Budget filters (split into separate conditions for ChromaDB)
	if (slots.budgetMin !== null) {
		conditions.push({ price: { $gte: slots.budgetMin } });
	}
	if (slots.budgetMax !== null) {
		conditions.push({ price: { $lte: slots.budgetMax } });
	}

	// Urgent delivery filter
	if (slots.urgent) {
		conditions.push({ preparationTime: { $lte: 120 } });
	}

	// Discount filter (if looking for deals)
	if (slots.semanticQuery.match(/sale|discount|cheap|deal|скидка|арзон/i)) {
		conditions.push({ isDiscount: { $eq: true } });
	}

	// Combine all conditions with $and if multiple filters
	const whereClause: any = conditions.length === 1 ? conditions[0] : { $and: conditions };

	console.log('🔍 Chroma where clause:', JSON.stringify(whereClause, null, 2));

	// 1. Vector search with filters
	const vectorResults: any = await collection.query({
		queryTexts: [slots.semanticQuery],
		nResults: nResults * 2, // Get extra to account for filtering
		where: applyFilters ? whereClause : undefined,
	});

	// 2. Load all products for keyword matching (if needed)
	const allProducts = JSON.parse(fs.readFileSync('product_dataset.json', 'utf-8'));

	// 3. Compute hybrid scores
	const hybridResults: SearchResult[] = [];
	const seenIds = new Set<string>();

	// Process vector results
	if (vectorResults.ids[0]) {
		for (let i = 0; i < vectorResults.ids[0].length; i++) {
			const id = vectorResults.ids[0][i];
			const metadata = vectorResults.metadatas[0][i] as ProductMetadata;
			const document = vectorResults.documents[0][i] as string;
			const distance = vectorResults.distances ? vectorResults.distances[0][i] : 0;

			// Apply additional filters if needed
			if (applyFilters && !matchesFilters(metadata, whereClause)) {
				continue;
			}

			// Convert distance to similarity score (0-1, higher is better)
			const vectorScore = Math.max(0, 1 - distance);

			// Compute keyword score
			const keywordScore = bm25Score(slots.semanticQuery, document);
			const normalizedKeywordScore = Math.min(1, keywordScore / 5); // Normalize to 0-1

			// Combined score
			const combinedScore = vectorWeight * vectorScore + keywordWeight * normalizedKeywordScore;

			hybridResults.push({
				id,
				document,
				metadata,
				score: combinedScore,
				matchType: 'hybrid',
			});
			seenIds.add(id);
		}
	}

	// 4. Add top keyword matches that weren't in vector results (optional)
	const keywordCandidates = allProducts
		.filter((p: any) => !seenIds.has(p.id))
		.map((p: any) => ({
			...p,
			keywordScore: bm25Score(slots.semanticQuery, p.document),
		}))
		.filter((p: any) => p.keywordScore > 0.5) // Only strong keyword matches
		.filter((p: any) => applyFilters && matchesFilters(p.metadata, whereClause))
		.sort((a: any, b: any) => b.keywordScore - a.keywordScore)
		.slice(0, 5); // Top 5 keyword-only matches

	for (const product of keywordCandidates) {
		hybridResults.push({
			id: product.id,
			document: product.document,
			metadata: product.metadata,
			score: keywordWeight * Math.min(1, product.keywordScore / 5),
			matchType: 'keyword',
		});
	}

	// 5. Sort by combined score and return top N
	hybridResults.sort((a, b) => b.score - a.score);
	return hybridResults.slice(0, nResults);
}

/**
 * Apply business logic boosts to search results
 * Boosts based on popularity, rating, discounts, etc.
 */
export function applyBusinessBoosts(results: SearchResult[], slots: QuerySlots): SearchResult[] {
	return results.map((result) => {
		let boost = 1.0;

		// Popularity boost (10-30% based on popularity score)
		boost += result.metadata.popularity * 0.3;

		// Rating boost (up to 20% for high ratings)
		boost += Math.min(0.2, result.metadata.rating / 100);

		// Discount boost (10% if looking for deals)
		if (result.metadata.isDiscount && slots.semanticQuery.match(/cheap|sale|discount/i)) {
			boost += 0.1;
		}

		// Freshness boost (5% for recent products)
		const daysSinceCreation = (Date.now() - new Date(result.metadata.createdAt).getTime()) / (1000 * 60 * 60 * 24);
		if (daysSinceCreation < 30) {
			boost += 0.05;
		}

		// Category match boost (15% if matches preferred categories)
		if (slots.categories && slots.categories.length > 0) {
			const hasMatchingCategory = slots.categories.some((cat) =>
				result.metadata.categories.toLowerCase().includes(cat.toLowerCase()),
			);
			if (hasMatchingCategory) boost += 0.15;
		}

		// Tag match boost (15% if matches preferred tags)
		if (slots.hashtags && slots.hashtags.length > 0) {
			const hasMatchingTag = slots.hashtags.some((tag) =>
				result.metadata.tags.toLowerCase().includes(tag.toLowerCase()),
			);
			if (hasMatchingTag) boost += 0.15;
		}

		return {
			...result,
			score: result.score * boost,
		};
	});
}
