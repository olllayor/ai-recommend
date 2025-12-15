import { MongoClient, ObjectId } from 'mongodb';

// Interfaces based on the provided schemas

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
	categories: string[]; // Array of Category IDs (usually strings in this schema)
	hashtag: string[]; // Array of Hashtag IDs
	attributes?: ProductAttribute[];
	brand?: string;
	isDeleted?: boolean;
}

// Function to prepare data for embedding
function prepareProductForEmbedding(
	product: Product,
	categories: Map<string, Category>,
	hashtags: Map<string, Hashtag>,
): string {
	// 1. Basic Info
	let embeddingText = `Product: ${product.name}\n`;
	if (product.description) {
		embeddingText += `Description: ${product.description}\n`;
	}
	embeddingText += `Price: ${product.cost}\n`;

	// 2. Categories
	if (product.categories && product.categories.length > 0) {
		const productCategories = product.categories
			.map((id) => categories.get(id.toString()))
			.filter(Boolean) as Category[];

		if (productCategories.length > 0) {
			const catNames = productCategories
				.map((c) => `[en] ${c.nameEn} | [ru] ${c.nameRu} | [uz] ${c.nameUz}`)
				.join(', ');
			embeddingText += `Categories: ${catNames}\n`;
		}
	}

	// 3. Hashtags
	if (product.hashtag && product.hashtag.length > 0) {
		const productHashtags = product.hashtag.map((id) => hashtags.get(id.toString())).filter(Boolean) as Hashtag[];

		if (productHashtags.length > 0) {
			const tagNames = productHashtags.map((t) => `[en] ${t.nameEn} | [ru] ${t.nameRu} | [uz] ${t.nameUz}`).join(', ');
			embeddingText += `Tags: ${tagNames}\n`;
		}
	}

	// 4. Attributes (if any)
	if (product.attributes && product.attributes.length > 0) {
		const attributes = product.attributes.map((a) => `${a.key}: ${a.value}`).join(', ');
		embeddingText += `Attributes: ${attributes}\n`;
	}

	return embeddingText;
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
		console.log('Connected successfully.');

		const database = client.db('buchet-test');
		const productsCollection = database.collection<Product>('products');
		const categoriesCollection = database.collection<Category>('categories');
		const hashtagsCollection = database.collection<Hashtag>('hashtags');

		// Fetch Categories
		console.log('Fetching categories...');
		const categories = await categoriesCollection.find({}).toArray();
		const categoryMap = new Map(categories.map((c) => [c._id.toString(), c]));
		console.log(`Loaded ${categoryMap.size} categories.`);

		// Fetch Hashtags
		console.log('Fetching hashtags...');
		const hashtags = await hashtagsCollection.find({}).toArray();
		const hashtagMap = new Map(hashtags.map((h) => [h._id.toString(), h]));
		console.log(`Loaded ${hashtagMap.size} hashtags.`);

		// Fetch Products (limit for testing)
		console.log('Fetching products...');
		// Filter for non-deleted products
		const products = await productsCollection.find({ isDeleted: false }).limit(5).toArray();
		console.log(`Loaded ${products.length} products.`);

		for (const product of products) {
			const embeddingData = prepareProductForEmbedding(product, categoryMap, hashtagMap);
			console.log('\n--- Product Embedding Data ---');
			console.log(embeddingData);
			console.log('------------------------------');
		}
	} catch (error) {
		console.error('Error:', error);
	} finally {
		await client.close();
	}
}

main();
