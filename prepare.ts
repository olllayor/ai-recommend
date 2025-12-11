import { MongoClient, ObjectId } from 'mongodb';
import * as dotenv from 'dotenv';
import * as fs from 'fs';

dotenv.config();

// Interfaces
interface LocalizedString {
	uz: string;
	ru: string;
	en: string;
}

interface Category {
	_id: ObjectId | string;
	nameUz: string;
	nameRu: string;
	nameEn: string;
	description?: LocalizedString;
}

interface Hashtag {
	_id: ObjectId | string;
	nameUz: string;
	nameRu: string;
	nameEn: string;
	description?: LocalizedString;
}

interface ProductAttribute {
	key: string;
	value: string;
}

interface Product {
	_id: ObjectId | string;
	name: string;
	description: string;
	cost: number;
	categories: string[];
	hashtag: string[];
	attributes?: ProductAttribute[];
	brand?: string;
	isDeleted?: boolean;
	sold?: number;
	views?: number;
	ratingScore?: number;
	averageRating?: number;
	slug?: string;
	type?: string;
	status?: string;
	isDiscount?: boolean;
	discountCost?: number;
	preparationTime?: number;
	createdAt?: Date;
}

interface ProcessedProduct {
	id: string;
	document: string;
	metadata: {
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
	};
}

// Helper to normalize scores (0-1 range)
function normalize(value: number, min: number, max: number): number {
	if (max === min) return 0;
	return (value - min) / (max - min);
}

// Function to prepare text for embedding
function prepareProductText(
	product: Product,
	categories: Map<string, Category>,
	hashtags: Map<string, Hashtag>,
): { text: string; categoryNames: string; tagNames: string } {
	let embeddingText = `Product: ${product.name}\n`;
	if (product.description) {
		embeddingText += `Description: ${product.description}\n`;
	}
	embeddingText += `Price: ${product.cost}\n`;

	// Enhanced Context
	if (product.type) {
		embeddingText += `Type: ${product.type}\n`;
	}
	if (product.status) {
		embeddingText += `Status: ${product.status}\n`;
	}
	if (product.isDiscount) {
		embeddingText += `Discount: Available (Price: ${product.discountCost})\n`;
	}

	let categoryNames = '';
	if (product.categories && product.categories.length > 0) {
		const productCategories = product.categories
			.map((id) => categories.get(id.toString()))
			.filter(Boolean) as Category[];

		if (productCategories.length > 0) {
			categoryNames = productCategories.map((c) => c.nameEn).join(', ');
			const catString = productCategories.map((c) => `${c.nameEn} / ${c.nameRu} / ${c.nameUz}`).join(', ');
			embeddingText += `Categories: ${catString}\n`;
		}
	}

	let tagNames = '';
	if (product.hashtag && product.hashtag.length > 0) {
		const productHashtags = product.hashtag.map((id) => hashtags.get(id.toString())).filter(Boolean) as Hashtag[];

		if (productHashtags.length > 0) {
			tagNames = productHashtags.map((t) => t.nameEn).join(', ');
			const tagString = productHashtags.map((t) => `${t.nameEn} / ${t.nameRu} / ${t.nameUz}`).join(', ');
			embeddingText += `Tags: ${tagString}\n`;
		}
	}

	if (product.attributes && product.attributes.length > 0) {
		const attributes = product.attributes.map((a) => `${a.key}: ${a.value}`).join(', ');
		embeddingText += `Attributes: ${attributes}\n`;
	}

	return { text: embeddingText, categoryNames, tagNames };
}

async function main() {
	const uri = 'mongodb://adminUser:thaez5pai1aiYa6@mongo-01:27017,mongo-02:27017,mongo-03:27017';
	const client = new MongoClient(uri, {
		serverSelectionTimeoutMS: 5000,
		readPreference: 'primary',
	});

	try {
		console.log('Connecting to MongoDB...');
		await client.connect();
		const database = client.db('buchet-test');

		// Fetch Data
		console.log('Fetching metadata...');
		const categories = await database.collection<Category>('categories').find({}).toArray();
		const hashtags = await database.collection<Hashtag>('hashtags').find({}).toArray();

		const categoryMap = new Map(categories.map((c) => [c._id.toString(), c]));
		const hashtagMap = new Map(hashtags.map((h) => [h._id.toString(), h]));

		console.log('Fetching products...');
		const products = await database
			.collection<Product>('products')
			.find({ isDeleted: false, status: 'ACTIVE' })
			// .limit(100) // Remove limit for full run
			.toArray();

		console.log(`Processing ${products.length} products...`);

		// Calculate stats for normalization
		const maxSold = Math.max(...products.map((p) => p.sold || 0));
		const maxViews = Math.max(...products.map((p) => p.views || 0));

		const processedProducts: ProcessedProduct[] = [];

		for (const product of products) {
			const { text, categoryNames, tagNames } = prepareProductText(product, categoryMap, hashtagMap);

			// Normalize popularity score (simple weighted average of sold and views)
			const normalizedSold = normalize(product.sold || 0, 0, maxSold);
			const normalizedViews = normalize(product.views || 0, 0, maxViews);
			const popularity = normalizedSold * 0.7 + normalizedViews * 0.3;

			processedProducts.push({
				id: product._id.toString(),
				document: text,
				metadata: {
					name: product.name,
					price: product.cost,
					rating: product.averageRating || 0,
					popularity: parseFloat(popularity.toFixed(4)),
					categories: categoryNames,
					tags: tagNames,
					sold: product.sold || 0,
					views: product.views || 0,
					type: product.type || 'unknown',
					status: product.status || 'unknown',
					slug: product.slug || '',
					isDiscount: product.isDiscount || false,
					discountCost: product.discountCost || 0,
					preparationTime: product.preparationTime || 0,
					createdAt: product.createdAt ? new Date(product.createdAt).toISOString() : new Date().toISOString(),
				},
			});
		}

		// Save to file
		console.log('Saving to product_dataset.json...');
		fs.writeFileSync('product_dataset.json', JSON.stringify(processedProducts, null, 2));
		console.log(`Successfully saved ${processedProducts.length} products.`);
		console.log('Ready for indexing with ChromaDB OpenAI integration.');
	} catch (error) {
		console.error('Error:', error);
	} finally {
		await client.close();
	}
}

main();
