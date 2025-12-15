import { ChromaClient } from 'chromadb';
import { OpenAIEmbeddingFunction } from '@chroma-core/openai';

let chromaInstance: ChromaClient | null = null;
let embedderInstance: OpenAIEmbeddingFunction | null = null;

export function getChromaClient(): ChromaClient {
	if (!chromaInstance) {
		chromaInstance = new ChromaClient();
	}
	return chromaInstance;
}

export function getEmbedder(): OpenAIEmbeddingFunction {
	if (!embedderInstance) {
		embedderInstance = new OpenAIEmbeddingFunction({
			modelName: 'text-embedding-3-small',
		});
	}
	return embedderInstance;
}
