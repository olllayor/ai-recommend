import { extractQuerySlots } from './query-understanding';
import { hybridSearch, applyBusinessBoosts } from './hybrid-search';
import { rerankResults } from './reranker';
import { generateSmartClarifications, shouldAskClarification, formatClarificationUI } from './clarification';

/**
 * Complete conversation flow with clarification
 */
async function conversationalSearchDemo() {
	console.log('🤖 AI Shopping Assistant Demo\n');
	console.log('='.repeat(80));

	// Simulate conversation turns
	const conversations = [
		{
			turn: 1,
			userMessage: 'I need a gift',
			description: 'Very vague query',
		},
		{
			turn: 2,
			userMessage: 'подарок коллеге',
			description: 'Missing occasion and budget (Russian)',
		},
		{
			turn: 3,
			userMessage: 'cute gift for girlfriend',
			description: 'Missing budget and occasion',
		},
	];

	for (const conv of conversations) {
		console.log(`\n\n💬 User Turn ${conv.turn}: "${conv.userMessage}"`);
		console.log(`   Context: ${conv.description}`);
		console.log('='.repeat(80));

		try {
			// Step 1: Understand query
			console.log('\n🧠 Understanding query...');
			const slots = await extractQuerySlots(conv.userMessage);
			console.log(`   Intent: ${slots.intent}`);
			if (slots.recipient) console.log(`   Recipient: ${slots.recipient}`);
			if (slots.occasion) console.log(`   Occasion: ${slots.occasion}`);
			if (slots.budgetMin || slots.budgetMax) {
				console.log(`   Budget: ${slots.budgetMin || 0} - ${slots.budgetMax || '∞'}`);
			}

			// Step 2: Search
			console.log('\n🔍 Searching products...');
			let results: any = await hybridSearch(conv.userMessage, slots, {
				nResults: 20,
			});
			results = applyBusinessBoosts(results, slots);
			results.sort((a: any, b: any) => b.score - a.score);

			// Step 3: Check if clarification needed
			console.log('\n🤔 Checking if clarification needed...');
			const needsClarification = shouldAskClarification(slots, results, 0.5);
			console.log(`   Needs clarification: ${needsClarification ? 'YES' : 'NO'}`);
			if (results.length > 0) {
				console.log(`   Top result score: ${results[0].score.toFixed(4)}`);
			}

			if (needsClarification) {
				// Generate smart questions
				console.log('\n❓ Generating clarification questions...');
				const questions = await generateSmartClarifications(conv.userMessage, slots, results);

				console.log(formatClarificationUI(questions));

				console.log('\n📋 Meanwhile, here are some initial suggestions:');
				results.slice(0, 3).forEach((r: any, idx: any) => {
					console.log(
						`   ${idx + 1}. ${r.metadata.name} - ${r.metadata.price.toLocaleString()} UZS (${r.metadata.categories})`,
					);
				});
			} else {
				// Show final results
				console.log('\n✅ Query is clear enough. Top results:');
				const finalResults = await rerankResults(conv.userMessage, slots, results, {
					useLLM: false,
					topK: 5,
				});

				finalResults.forEach((r, idx) => {
					console.log(
						`   ${idx + 1}. ${r.metadata.name} - ${r.metadata.price.toLocaleString()} UZS (${r.metadata.categories})`,
					);
				});
			}
		} catch (error: any) {
			console.error('❌ Error:', error.message);
		}
	}

	// Example of refined query after clarification
	console.log('\n\n' + '='.repeat(80));
	console.log('💬 User Turn 4: "colleague birthday gift, budget 200k"');
	console.log('   Context: After clarification, user provided budget');
	console.log('='.repeat(80));

	try {
		const slots = await extractQuerySlots('colleague birthday gift, budget 200k');
		console.log('\n🧠 Understanding refined query...');
		console.log(`   Intent: ${slots.intent}`);
		console.log(`   Recipient: ${slots.recipient}`);
		console.log(`   Occasion: ${slots.occasion}`);
		console.log(`   Budget: ${slots.budgetMin || 0} - ${slots.budgetMax || '∞'}`);

		let results: any = await hybridSearch('colleague birthday gift, budget 200k', slots, {
			nResults: 20,
		});
		results = applyBusinessBoosts(results, slots);
		results.sort((a: any, b: any) => b.score - a.score);

		const needsClarification = shouldAskClarification(slots, results, 0.5);
		console.log(`\n✅ Clarification needed: ${needsClarification ? 'YES' : 'NO'}`);
		console.log(`   Top result score: ${results[0].score.toFixed(4)}`);

		console.log('\n🎯 Final recommendations:');
		const finalResults = await rerankResults('colleague birthday gift, budget 200k', slots, results, {
			useLLM: true,
			topK: 5,
		});

		finalResults.forEach((r: any, idx) => {
			console.log(`\n   ${idx + 1}. ${r.metadata.name}`);
			console.log(`\n   ID:${r.id}`);

			console.log(`      💰 ${r.metadata.price.toLocaleString()} UZS`);
			console.log(`      📦 ${r.metadata.categories}`);
			console.log(`      ⭐ Rating: ${r.metadata.rating} | Sold: ${r.metadata.sold}`);
			if (r.llmReason) console.log(`      🤖 ${r.llmReason}`);
		});
	} catch (error: any) {
		console.error('❌ Error:', error.message);
	}
}

conversationalSearchDemo();
