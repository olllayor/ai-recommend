import { extractQuerySlots, generateClarificationQuestions, slotsToFilters } from '../../src/services/query';

async function testQueryUnderstanding() {
	const testQueries = [
		"yangi yil sovg'asi qizim uchun", // "new year gift for my daughter"
		'I need roses for my girlfriend, budget around 150k',
		'срочно нужен подарок коллеге на день рождения', // "urgently need a gift for colleague's birthday"
		'cute pink bouquet under 100 thousand',
		'элегантные цветы для мамы на юбилей 200-300k', // "elegant flowers for mom's anniversary 200-300k"
	];

	for (const query of testQueries) {
		console.log('\n' + '='.repeat(60));
		console.log(`🔍 Query: "${query}"`);
		console.log('='.repeat(60));

		try {
			const slots = await extractQuerySlots(query);

			console.log('\n📊 Extracted Slots:');
			console.log(`   Intent: ${slots.intent}`);
			if (slots.occasion) console.log(`   Occasion: ${slots.occasion}`);
			if (slots.recipient) console.log(`   Recipient: ${slots.recipient}`);
			if (slots.relationship) console.log(`   Relationship: ${slots.relationship}`);
			if (slots.categories?.length) console.log(`   Categories: ${slots.categories.join(', ')}`);
			if (slots.hashtags?.length) console.log(`   Hashtags: ${slots.hashtags.join(', ')}`);
			if (slots.colors?.length) console.log(`   Colors: ${slots.colors.join(', ')}`);
			if (slots.style) console.log(`   Style: ${slots.style}`);
			if (slots.budgetMin || slots.budgetMax) {
				console.log(`   Budget: ${slots.budgetMin || 0} - ${slots.budgetMax || '∞'}`);
			}
			if (slots.urgent) console.log(`   🚨 Urgent delivery: Yes`);
			console.log(`   Semantic Query: "${slots.semanticQuery}"`);

			const clarifications = generateClarificationQuestions(slots);
			if (clarifications.length > 0) {
				console.log('\n❓ Clarification Questions:');
				clarifications.forEach((q: string, i: number) => console.log(`   ${i + 1}. ${q}`));
			}

			const filters = slotsToFilters(slots);
			console.log('\n🔧 Generated Filters:');
			console.log(JSON.stringify(filters, null, 2));
		} catch (error) {
			console.error('❌ Error:', error);
		}
	}
}

testQueryUnderstanding();
