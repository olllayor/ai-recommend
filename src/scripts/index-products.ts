import { indexProducts } from '../services/indexing';

async function main() {
	await indexProducts();
}

main();
