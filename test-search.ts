import { ChromaClient } from 'chromadb';
import { OpenAIEmbeddingFunction } from '@chroma-core/openai';

// Bun automatically loads .env files

const client = new ChromaClient();
const embedder = new OpenAIEmbeddingFunction({
	modelName: 'text-embedding-3-small',
});

async function testSearch() {
	try {
		const collection = await client.getCollection({
			name: 'products_v2',
			embeddingFunction: embedder,
		});

		const testScenarios = [
			{
				type: 'Simple Keyword',
				prompt: 'red roses',
			},
			{
				type: 'Semantic / Contextual',
				prompt: 'romantic gift for girlfriend',
			},
            {
                type: "Multilingual (Uzbek)",
                prompt: "onajon uchun tug'ilgan kun sovg'asi" // Birthday gift for mom
            },
            {
                type: "Multilingual (Uzbek - Specific)",
                prompt: "qizil atirgullar" // Red roses
            },
            {
                type: "Multilingual (Russian)",
                prompt: "бюджетный букет" // Budget bouquet
            },
            {
                type: "Multilingual (Russian - Context)",
                prompt: "подарок для мамы на день рождения" // Birthday gift for mom
            },
            {
                type: "Multilingual (Mixed/Implicit)",
                prompt: "arzon chiroyli gullar" // Cheap beautiful flowers (Uzbek)
            },
			{
				type: 'Specific Flower & Color',
				prompt: 'white tulips',
			},
			{
				type: 'Complex / Descriptive',
				prompt: 'large bouquet with mixed flowers for anniversary celebration',
			},
		];

		console.log('--- Starting Manual Search Tests ---\n');

		for (const scenario of testScenarios) {
			console.log(`📋 Type: ${scenario.type}`);
			console.log(`🔎 Query: "${scenario.prompt}"`);

			const results: any = await collection.query({
				queryTexts: [scenario.prompt],
				nResults: 3,
			});

			if (results.ids.length > 0) {
				for (let i = 0; i < results.ids[0].length; i++) {
					const metadata = results.metadatas[0][i] as any;
					const distance = results.distances ? results.distances[0][i] : 'N/A';
					console.log(`   ${i + 1}. [${metadata.name}]`);
					console.log(`     ID: ${results.ids[0][i]}`);

					console.log(`      Price: ${metadata.price}  `);
					console.log(`      Rating: ${metadata.rating}`);
					console.log(
						`      Categories: ${metadata.categories || 'N/A'}`,
					);

					console.log(`      Hashtags: ${metadata.tags || 'N/A'}`);
					console.log(`      Distance: ${distance}`);
				}
			} else {
				console.log('   No results found.');
			}
			console.log('\n' + '-'.repeat(50) + '\n');
		}
	} catch (error) {
		console.error('Error running test search:', error);
	}
}

testSearch();
