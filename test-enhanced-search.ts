import { ChromaClient } from 'chromadb';
import { OpenAIEmbeddingFunction } from '@chroma-core/openai';
import OpenAI from 'openai';
import * as dotenv from 'dotenv';

dotenv.config();

const client = new ChromaClient();
const embedder = new OpenAIEmbeddingFunction({
	modelName: 'text-embedding-3-small',
});

const openai = new OpenAI({
	apiKey: process.env.OPENAI_API_KEY,
});

async function expandQuery(originalQuery: string): Promise<string> {
	const completion: any = await openai.chat.completions.create({
		model: 'gpt-4.1-nano-2025-04-14',
		messages: [
			{
				role: 'system',
				content:
					"You are a helpful search assistant for a flower and gift shop. Your goal is to rewrite the user's search query to be more descriptive and multilingual (English, Russian, Uzbek) to match product descriptions better. Include synonyms, related terms, and context. Keep it under 50 words.",
			},
			{
				role: 'user',
				content: `Rewrite this search query: "${originalQuery}"`,
			},
		],
	});

	return completion.choices[0].message.content || originalQuery;
}

async function testEnhancedSearch() {
	try {
		const collection = await client.getCollection({
			name: 'products_v2',
			embeddingFunction: embedder,
		});

		// The query that failed previously
		const rawQuery = 'arzon, chiroyli onam uchun gullar';

		console.log('🔴 1. Raw Search');
		console.log(`Query: "${rawQuery}"`);

		const rawResults = await collection.query({
			queryTexts: [rawQuery],
			nResults: 3,
		});

		printResults(rawResults);

		console.log('\n' + '='.repeat(50) + '\n');

		console.log('🟢 2. AI Enhanced Search');
		console.log('Expanding query with AI...');

		const expandedQuery = await expandQuery(rawQuery);
		console.log(`Expanded Query: "${expandedQuery}"`);

		const enhancedResults = await collection.query({
			queryTexts: [expandedQuery],
			nResults: 3,
		});

		printResults(enhancedResults);
	} catch (error) {
		console.error('Error:', error);
	}
}

function printResults(results: any) {
	if (results.ids.length > 0) {
		for (let i = 0; i < results.ids[0].length; i++) {
			const metadata = results.metadatas[0][i] as any;
			const distance = results.distances ? results.distances[0][i] : 'N/A';
			console.log(`   ${i + 1}. [${metadata.name}]`);
			console.log(`      Price: ${metadata.price}`);
			console.log(`      Categories: ${metadata.categories ? metadata.categories.substring(0, 40) + '...' : 'N/A'}`);
			console.log(`      Distance: ${distance}`);
		}
	} else {
		console.log('   No results found.');
	}
}

testEnhancedSearch();
