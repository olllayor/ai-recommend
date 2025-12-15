import { getOpenAIClient } from '../../clients';
import * as dotenv from 'dotenv';
import type { QuerySlots } from '../../types/query';
import type { SearchResult } from '../../types/search';

dotenv.config();

const openai = getOpenAIClient();

/**
 * LLM-based reranking: Evaluates how well products match user intent
 * More expensive but dramatically improves relevance for complex queries
 */
export async function llmRerank(
	query: string,
	slots: QuerySlots,
	results: SearchResult[],
	topK: number = 10,
): Promise<SearchResult[]> {
	if (results.length === 0) return [];

	// Build context for LLM
	const userContext = buildUserContext(slots);
	const productList = results
		.slice(0, 20) // Only rerank top 20 to save cost
		.map(
			(r, idx) => `
[${idx}] ${r.metadata.name}
Price: ${r.metadata.price} UZS ${r.metadata.isDiscount ? `(Discount: ${r.metadata.discountCost})` : ''}
Categories: ${r.metadata.categories}
Tags: ${r.metadata.tags || 'N/A'}
Rating: ${r.metadata.rating}/100 | Sold: ${r.metadata.sold} | Views: ${r.metadata.views}
Prep time: ${r.metadata.preparationTime} min
`,
		)
		.join('\n');

	const prompt = `You are a product relevance evaluator for an e-commerce gift shop.

USER QUERY: "${query}"
USER CONTEXT: ${userContext}

PRODUCTS:
${productList}

Task: Evaluate each product's relevance to the user's needs. Consider:
1. Semantic match to query intent
2. Appropriateness for recipient/occasion
3. Budget fit (if specified)
4. Urgency/delivery time (if needed)
5. Product quality indicators (rating, popularity)

Return ONLY a JSON object in this EXACT format:
{
  "rankings": [
    {"index": 0, "score": 85, "reason": "Perfect gift for daughter"},
    {"index": 2, "score": 78, "reason": "Good match but less popular"}
  ]
}

Only include products with score >= 50. Sort by score descending (highest first).`;

	try {
		const completion: any = await openai.chat.completions.create({
			model: 'gpt-4.1-nano-2025-04-14',
			messages: [{ role: 'user', content: prompt }],
			temperature: 0.1,
			response_format: { type: 'json_object' },
		});

		const content = completion.choices[0].message.content;
		if (!content) return results.slice(0, topK);

		const reranked = JSON.parse(content);

		// Handle different response formats
		let rankings: any[] = [];
		if (Array.isArray(reranked)) {
			rankings = reranked;
		} else if (reranked.rankings && Array.isArray(reranked.rankings)) {
			rankings = reranked.rankings;
		} else if (reranked.products && Array.isArray(reranked.products)) {
			rankings = reranked.products;
		}

		console.log(`   LLM returned ${rankings.length} ranked products`);

		// Apply LLM scores (blend with original score)
		const scoredResults: any[] = rankings
			.filter((r: any) => r.index < results.length)
			.map((r: any) => {
				const original = results[r.index];
				const llmScore = r.score / 100; // Normalize to 0-1
				// Blend: 60% LLM, 40% original hybrid score
				const blendedScore = llmScore * 0.6 + (original?.score ?? 0) * 0.4;
				return {
					...original,
					score: blendedScore,
					llmScore: llmScore,
					llmReason: r.reason,
				};
			});

		// Add remaining products with lower scores
		const rankedIndices = new Set(rankings.map((r: any) => r.index));
		const unranked = results
			.map((r, idx) => ({ ...r, originalIndex: idx }))
			.filter((r: any) => !rankedIndices.has(r.originalIndex))
			.map((r) => ({ ...r, score: r.score * 0.5 })); // Penalize unranked

		return [...scoredResults, ...unranked].slice(0, topK);
	} catch (error) {
		console.error('LLM rerank failed:', error);
		return results.slice(0, topK);
	}
}

/**
 * Fast reranking using heuristics instead of LLM
 * Better for latency-sensitive scenarios
 */
export function heuristicRerank(
	query: string,
	slots: QuerySlots,
	results: SearchResult[],
	topK: number = 10,
): SearchResult[] {
	return results
		.map((result) => {
			let boost = 1.0;

			// Strong category match
			if (slots.categories && slots.categories.length > 0) {
				const categoryMatch = slots.categories.some((cat) =>
					result.metadata.categories.toLowerCase().includes(cat.toLowerCase()),
				);
				if (categoryMatch) boost += 0.25;
			}

			// Strong tag match
			if (slots.hashtags && slots.hashtags.length > 0) {
				const tagMatch = slots.hashtags.some((tag) => result.metadata.tags?.toLowerCase().includes(tag.toLowerCase()));
				if (tagMatch) boost += 0.2;
			}

			// Budget appropriateness (prefer middle of range)
			if (
				slots.budgetMin !== undefined &&
				slots.budgetMin !== null &&
				slots.budgetMax !== undefined &&
				slots.budgetMax !== null
			) {
				const midBudget = (slots.budgetMin + slots.budgetMax) / 2;
				const priceDiff = Math.abs(result.metadata.price - midBudget);
				const budgetRange = slots.budgetMax - slots.budgetMin;
				if (priceDiff <= budgetRange * 0.3) {
					boost += 0.15; // Close to desired budget
				}
			}

			// Urgency penalty for slow prep
			if (slots.urgent && result.metadata.preparationTime > 60) {
				boost *= 0.7;
			}

			// Quality signals
			if (result.metadata.rating > 50) boost += 0.1;
			if (result.metadata.sold > 10) boost += 0.1;

			return {
				...result,
				score: result.score * boost,
			};
		})
		.sort((a, b) => b.score - a.score)
		.slice(0, topK);
}

/**
 * Diversify results to avoid showing too many similar products
 * Uses category/type diversity and price spread
 */
export function diversifyResults(
	results: SearchResult[],
	options: {
		maxPerCategory?: number;
		maxPerPriceBand?: number;
		ensurePriceSpread?: boolean;
	} = {},
): SearchResult[] {
	const { maxPerCategory = 2, maxPerPriceBand = 3, ensurePriceSpread = true } = options;

	const diversified: SearchResult[] = [];
	const categoryCounts = new Map<string, number>();
	const priceBandCounts = new Map<string, number>();

	for (const result of results) {
		const category = result.metadata.categories || 'unknown';
		const priceBand = getPriceBand(result.metadata.price);

		const catCount = categoryCounts.get(category) || 0;
		const bandCount = priceBandCounts.get(priceBand) || 0;

		// Skip if exceeds diversity constraints
		if (catCount >= maxPerCategory) continue;
		if (bandCount >= maxPerPriceBand) continue;

		diversified.push(result);
		categoryCounts.set(category, catCount + 1);
		priceBandCounts.set(priceBand, bandCount + 1);

		// Stop when we have enough
		if (diversified.length >= 10) break;
	}

	// If we don't have enough, add remaining without constraints
	if (diversified.length < 5) {
		const remaining = results.filter((r) => !diversified.includes(r));
		diversified.push(...remaining.slice(0, 5 - diversified.length));
	}

	return diversified;
}

/**
 * Get price band for grouping
 */
function getPriceBand(price: number): string {
	if (price < 50000) return 'budget';
	if (price < 150000) return 'low';
	if (price < 300000) return 'mid';
	if (price < 500000) return 'high';
	return 'premium';
}

/**
 * Build user context string for LLM
 */
function buildUserContext(slots: QuerySlots): string {
	const parts: string[] = [];

	if (slots.occasion) parts.push(`Occasion: ${slots.occasion}`);
	if (slots.recipient) parts.push(`For: ${slots.recipient}`);
	if (slots.relationship) parts.push(`Relationship: ${slots.relationship}`);
	if (slots.budgetMin || slots.budgetMax) {
		parts.push(`Budget: ${slots.budgetMin || 0} - ${slots.budgetMax || '∞'} UZS`);
	}
	if (slots.urgent) parts.push('URGENT: Same-day delivery needed');
	if (slots.style) parts.push(`Style: ${slots.style}`);
	if (slots.colors && slots.colors.length > 0) parts.push(`Colors: ${slots.colors.join(', ')}`);

	return parts.join(' | ') || 'General search';
}

/**
 * Main reranking pipeline: combines multiple strategies
 */
export async function rerankResults(
	query: string,
	slots: QuerySlots,
	results: SearchResult[],
	options: {
		useLLM?: boolean;
		diversify?: boolean;
		topK?: number;
	} = {},
): Promise<SearchResult[]> {
	const { useLLM = false, diversify = true, topK = 10 } = options;

	let reranked = results;

	// Step 1: Rerank (LLM or heuristic)
	if (useLLM && results.length > 0) {
		reranked = await llmRerank(query, slots, results, topK * 2);
	} else {
		reranked = heuristicRerank(query, slots, results, topK * 2);
	}

	// Step 2: Diversify
	if (diversify) {
		reranked = diversifyResults(reranked, {
			maxPerCategory: 2,
			maxPerPriceBand: 3,
		});
	}

	return reranked.slice(0, topK);
}
