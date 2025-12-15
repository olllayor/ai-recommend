export interface ProductMetadata {
	name: string;
	price: number;
	rating: number;
	popularity: number;
	categories: string;
	tags: string;
	sold: number;
	views: number;
	type: string;
	status: string;
	slug: string;
	isDiscount: boolean;
	discountCost: number;
	preparationTime: number;
	createdAt: string;
}

export interface SearchResult {
	id: string;
	document: string;
	metadata: ProductMetadata;
	score: number; // Combined score from vector + keyword + filters
	matchType: 'vector' | 'keyword' | 'hybrid';
	llmScore?: number;
	llmReason?: string;
	originalIndex?: number;
}
