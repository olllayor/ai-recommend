import { extractQuerySlots } from '../../src/services/query';
import { hybridSearch, applyBusinessBoosts } from '../../src/services/search';

async function testHybridSearch() {
	const testCases = [
		{
			query: "yangi yil sovg'asi qizim uchun",
			description: 'New year gift for daughter (Uzbek)',
		},
		{
			query: 'roses for girlfriend budget 150k',
			description: 'Roses with specific budget',
		},
		{
			query: 'срочно подарок коллеге',
			description: 'Urgent gift for colleague (Russian)',
		},
		{
			query: 'cute pink bouquet under 100k',
			description: 'Style + color + budget constraint',
		},
	];

	for (const testCase of testCases) {
		console.log('\n' + '='.repeat(70));
		console.log(`🔍 TEST: ${testCase.description}`);
		console.log(`Query: "${testCase.query}"`);
		console.log('='.repeat(70));

		try {
			// Step 1: Extract slots
			console.log('\n📊 Step 1: Extracting query slots...');
			const slots = await extractQuerySlots(testCase.query);
			console.log(`   Intent: ${slots.intent}`);
			console.log(`   Semantic: "${slots.semanticQuery}"`);
			if (slots.budgetMin || slots.budgetMax) {
				console.log(`   Budget: ${slots.budgetMin || 0} - ${slots.budgetMax || '∞'}`);
			}
			if (slots.urgent) console.log(`   🚨 Urgent: Yes`);

			// Step 2: Hybrid search
			console.log('\n🔎 Step 2: Hybrid search (vector + keyword + filters)...');
			let results = await hybridSearch(testCase.query, slots, {
				nResults: 10,
				vectorWeight: 0.7,
				keywordWeight: 0.3,
			});

			console.log(`   Found ${results.length} results before business boosts`);

			// Step 3: Apply business boosts
			console.log('\n📈 Step 3: Applying business logic boosts...');
			results = applyBusinessBoosts(results, slots);
			results.sort((a: any, b: any) => b.score - a.score);

			// Show top 5
			console.log('\n🏆 Top 5 Results:');
			for (let i = 0; i < Math.min(5, results.length); i++) {
				const r: any = results[i];
				const price = r.metadata.isDiscount ? r.metadata.discountCost : r.metadata.price;
				console.log(`\n   ${i + 1}. ${r.metadata.name}`);
				console.log(`      ID: ${r.id}`);
				console.log(`      Price: ${price.toLocaleString()} UZS ${r.metadata.isDiscount ? '🔥 DISCOUNT' : ''}`);
				console.log(`      Score: ${r.score.toFixed(4)} (${r.matchType})`);
				console.log(`      Rating: ${r.metadata.rating} | Sold: ${r.metadata.sold} | Views: ${r.metadata.views}`);
				console.log(`      Categories: ${r.metadata.categories}`);
				if (r.metadata.tags) console.log(`      Tags: ${r.metadata.tags.substring(0, 60)}...`);
				console.log(`      Prep Time: ${r.metadata.preparationTime} min`);
			}
		} catch (error: any) {
			console.error('❌ Error:', error.message);
		}
	}
}

testHybridSearch();
