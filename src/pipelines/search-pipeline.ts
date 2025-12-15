import { extractQuerySlots } from '../services/query';
import { hybridSearch, applyBusinessBoosts } from '../services/search';
import { rerankResults } from '../services/ranking';

/**
 * Complete search pipeline combining all components
 */
export async function searchProducts(
	query: string,
	options: {
		useLLMRerank?: boolean;
		diversify?: boolean;
		topK?: number;
	} = {},
) {
	const { useLLMRerank = false, diversify = true, topK = 5 } = options;

	// Step 1: Understand query
	const slots = await extractQuerySlots(query);

	// Step 2: Hybrid search with filters
	let results = await hybridSearch(query, slots, {
		nResults: 30,
		vectorWeight: 0.7,
		keywordWeight: 0.3,
	});

	// Step 3: Apply business boosts
	results = applyBusinessBoosts(results, slots);
	results.sort((a, b) => b.score - a.score);

	// Step 4: Rerank and diversify
	results = await rerankResults(query, slots, results, {
		useLLM: useLLMRerank,
		diversify,
		topK,
	});

	return {
		query,
		slots,
		results,
		metadata: {
			totalCandidates: results.length,
			usedLLMRerank: useLLMRerank,
			diversified: diversify,
		},
	};
}

// Test the complete pipeline
async function demo() {
	console.log('🚀 Complete AI E-commerce Search Demo\n');
	console.log('='.repeat(80));

	const queries = [
		"yangi yil sovg'asi qizim uchun 200k",
		'roses for girlfriend urgent',
		'элегантный подарок маме до 300k',
	];

	for (const query of queries) {
		console.log(`\n\n📱 User Query: "${query}"`);
		console.log('='.repeat(80));

		try {
			const result = await searchProducts(query, {
				useLLMRerank: true,
				diversify: true,
				topK: 5,
			});

			console.log(`\n💡 Understood Intent: ${result.slots.intent}`);
			if (result.slots.recipient) console.log(`   Recipient: ${result.slots.recipient}`);
			if (result.slots.occasion) console.log(`   Occasion: ${result.slots.occasion}`);
			if (result.slots.urgent) console.log(`   🚨 Urgent: YES`);

			console.log(`\n🎯 Top ${result.results.length} Products:\n`);

			result.results.forEach((product: any, idx) => {
				console.log(`${idx + 1}. ${product.metadata.name}`);
				console.log(
					`   💰 ${product.metadata.price.toLocaleString()} UZS ${product.metadata.isDiscount ? '(🔥 Discount!)' : ''}`,
				);
				console.log(`   📦 ${product.metadata.categories}`);
				console.log(`   ⭐ Rating: ${product.metadata.rating} | Sold: ${product.metadata.sold}`);
				console.log(`   ⏱️  Prep: ${product.metadata.preparationTime} min`);
				if (product.llmReason) {
					console.log(`   🤖 Why: ${product.llmReason}`);
				}
				console.log();
			});
		} catch (error: any) {
			console.error('❌ Error:', error.message);
		}
	}
}

demo();
