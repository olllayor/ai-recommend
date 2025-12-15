import { extractQuerySlots } from '../../src/services/query';
import { hybridSearch, applyBusinessBoosts } from '../../src/services/search';
import { rerankResults } from '../../src/services/ranking';

async function testReranking() {
	const testQuery = "yangi yil sovg'asi qizim uchun, budget 200k";

	console.log('='.repeat(80));
	console.log(`🔍 Query: "${testQuery}"`);
	console.log('='.repeat(80));

	try {
		// Step 1: Extract slots
		console.log('\n📊 Step 1: Query Understanding...');
		const slots = await extractQuerySlots(testQuery);
		console.log(`   Intent: ${slots.intent}`);
		console.log(`   Semantic: "${slots.semanticQuery}"`);
		if (slots.budgetMin || slots.budgetMax) {
			console.log(`   Budget: ${slots.budgetMin || 0} - ${slots.budgetMax || '∞'}`);
		}

		// Step 2: Hybrid search
		console.log('\n🔎 Step 2: Hybrid Search...');
		let results = await hybridSearch(testQuery, slots, {
			nResults: 30,
		});
		console.log(`   Retrieved ${results.length} candidates`);

		// Step 3: Business boosts
		console.log('\n📈 Step 3: Business Boosts...');
		results = applyBusinessBoosts(results, slots);
		results.sort((a: any, b: any) => b.score - a.score);

		// Show top 10 before reranking
		console.log('\n📋 Top 10 BEFORE Reranking:');
		results.slice(0, 10).forEach((r: any, i: number) => {
			console.log(
				`   ${i + 1}. ${r.metadata.name} | ${r.metadata.price.toLocaleString()} | ${
					r.metadata.categories
				} | Score: ${r.score.toFixed(4)}`,
			);
		});

		// Step 4: Heuristic reranking
		console.log('\n🔄 Step 4a: Heuristic Reranking...');
		const heuristicResults = await rerankResults(testQuery, slots, results, {
			useLLM: false,
			diversify: true,
			topK: 10,
		});

		console.log('\n🏆 Top 10 AFTER Heuristic Rerank + Diversify:');
		heuristicResults.forEach((r: any, i: number) => {
			console.log(
				`   ${i + 1}. ${r.metadata.name} | ${r.metadata.price.toLocaleString()} UZS | ${r.metadata.categories}`,
			);
			console.log(`      Score: ${r.score.toFixed(4)} | Rating: ${r.metadata.rating} | Sold: ${r.metadata.sold}`);
		});

		// Step 5: LLM reranking (optional - costs more)
		console.log('\n🤖 Step 4b: LLM-based Reranking...');
		const llmResults = await rerankResults(testQuery, slots, results, {
			useLLM: true,
			diversify: true,
			topK: 5,
		});

		console.log('\n🌟 Top 5 AFTER LLM Rerank + Diversify:');
		llmResults.forEach((r: any, i) => {
			console.log(
				`   ${i + 1}. ${r.metadata.name} | ${r.metadata.price.toLocaleString()} UZS | ${r.metadata.categories}`,
			);
			console.log(`      Score: ${r.score.toFixed(4)}`);
			if (r.llmReason) console.log(`      AI Reasoning: ${r.llmReason}`);
		});

		// Comparison summary
		console.log('\n' + '='.repeat(80));
		console.log('📊 COMPARISON SUMMARY');
		console.log('='.repeat(80));
		console.log(
			'Original top 3 categories:',
			[...new Set(results.slice(0, 10).map((r) => r.metadata.categories))].join(', '),
		);
		console.log(
			'Heuristic top 3 categories:',
			[...new Set(heuristicResults.slice(0, 10).map((r) => r.metadata.categories))].join(', '),
		);
		console.log(
			'LLM top 3 categories:',
			[...new Set(llmResults.slice(0, 5).map((r) => r.metadata.categories))].join(', '),
		);
	} catch (error: any) {
		console.error('❌ Error:', error.message);
	}
}

testReranking();
