import { ChromaClient } from 'chromadb';
import { OpenAIEmbeddingFunction } from '@chroma-core/openai';
import * as fs from 'fs';

// Initialize ChromaDB Client
const client = new ChromaClient();

// Initialize OpenAI Embedding Function
const embedder = new OpenAIEmbeddingFunction({
	modelName: 'text-embedding-3-small',
});

async function main() {
	try {
		console.log('Connecting to ChromaDB...');

		// Create or Get Collection
		// We use getOrCreateCollection to avoid errors if it exists
		const collection = await client.getOrCreateCollection({
			name: 'products_v2',
			embeddingFunction: embedder,
			metadata: { description: 'Product catalog with OpenAI+Chroma embeddings' },
		});

		console.log('Loading dataset...');
		const rawData = fs.readFileSync('product_dataset.json', 'utf-8');
		const products = JSON.parse(rawData);

		console.log(`Loaded ${products.length} products to index.`);

		// Batch Insert
		const batchSize = 100;
		const totalBatches = Math.ceil(products.length / batchSize);

		for (let i = 0; i < products.length; i += batchSize) {
			const batch = products.slice(i, i + batchSize);
			console.log(`Indexing batch ${Math.floor(i / batchSize) + 1}/${totalBatches}...`);

			const ids = batch.map((p: any) => p.id);
			const documents = batch.map((p: any) => p.document);
			const metadatas = batch.map((p: any) => p.metadata);

			await collection.add({
				ids: ids,
				documents: documents,
				metadatas: metadatas,
			});
		}

		console.log('Indexing complete!');

		// Verify count
		const count = await collection.count();
		console.log(`Total documents in collection: ${count}`);
	} catch (error) {
		console.error('Error during indexing:', error);
	}
}

main();
