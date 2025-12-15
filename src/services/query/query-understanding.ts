import { getOpenAIClient } from '../../clients';
import * as dotenv from 'dotenv';
import type { QuerySlots } from '../../types/query';

dotenv.config();

const openai = getOpenAIClient();

export async function extractQuerySlots(userQuery: string): Promise<QuerySlots> {
	const completion: any = await openai.chat.completions.create({
		model: 'gpt-4.1-nano-2025-04-14',
		messages: [
			{
				role: 'system',
				content: `You are a slot extraction assistant for an e-commerce flower and gift shop.
                  Extract structured information from user queries.

                  Languages: English, Russian, Uzbek
                  Shop offers: flowers, bouquets, gift boxes, balloons, toys, chocolates, greeting cards

                  Rules:
                  - Infer intent, occasion, recipient, and preferences when clear
                  - Extract budget ranges from phrases like "around 100k", "under 50", "200-300 thousand"
                  - Detect urgency from "today", "now", "urgent", "срочно", "bugun"
                  - Mark fields as needing clarification only if they significantly impact results
                  - Generate a clean semantic query (3-10 words) combining key concepts
                  - Use English for categories/hashtags/colors even if input is Russian/Uzbek`,
			},
			{
				role: 'user',
				content: userQuery,
			},
		],
		response_format: {
			type: 'json_schema',
			json_schema: {
				name: 'query_slots',
				strict: true,
				schema: {
					type: 'object',
					properties: {
						intent: {
							type: 'string',
							enum: ['search', 'buy', 'compare', 'recommend', 'info', 'other'],
						},
						occasion: { type: ['string', 'null'] },
						recipient: { type: ['string', 'null'] },
						recipientAge: { type: ['string', 'null'] },
						relationship: { type: ['string', 'null'] },
						categories: {
							type: ['array', 'null'],
							items: { type: 'string' },
						},
						hashtags: {
							type: ['array', 'null'],
							items: { type: 'string' },
						},
						colors: {
							type: ['array', 'null'],
							items: { type: 'string' },
						},
						style: { type: ['string', 'null'] },
						budgetMin: { type: ['number', 'null'] },
						budgetMax: { type: ['number', 'null'] },
						deliveryDate: { type: ['string', 'null'] },
						deliveryTime: { type: ['string', 'null'] },
						urgent: { type: ['boolean', 'null'] },
						semanticQuery: { type: 'string' },
						needsClarification: {
							type: ['array', 'null'],
							items: { type: 'string' },
						},
					},
					required: [
						'intent',
						'occasion',
						'recipient',
						'recipientAge',
						'relationship',
						'categories',
						'hashtags',
						'colors',
						'style',
						'budgetMin',
						'budgetMax',
						'deliveryDate',
						'deliveryTime',
						'urgent',
						'semanticQuery',
						'needsClarification',
					],
					additionalProperties: false,
				},
			},
		},
	});

	const content = completion.choices[0].message.content;
	if (!content) {
		throw new Error('No response from OpenAI');
	}

	return JSON.parse(content) as QuerySlots;
}

export function generateClarificationQuestions(slots: QuerySlots): string[] {
	const questions: string[] = [];

	if (slots.needsClarification && slots.needsClarification.length > 0) {
		for (const field of slots.needsClarification) {
			switch (field) {
				case 'budget':
					questions.push('What is your budget range? (e.g., 50-100k, under 200k)');
					break;
				case 'recipientAge':
					questions.push('How old is the recipient? (child/teen/adult)');
					break;
				case 'deliveryDate':
					questions.push('When do you need it delivered? (today/tomorrow/specific date)');
					break;
				case 'style':
					questions.push('What style do you prefer? (elegant/cute/modern/classic)');
					break;
				case 'occasion':
					questions.push('What is the occasion? (birthday/anniversary/celebration)');
					break;
			}
		}
	}

	// Limit to 2 questions max to avoid overwhelming
	return questions.slice(0, 2);
}

/**
 * Convert slots into ChromaDB where clause filters
 */
export function slotsToFilters(slots: QuerySlots): Record<string, any> {
	const filters: Record<string, any> = {
		status: { $eq: 'ACTIVE' },
	};

	// Budget filters
	if (slots.budgetMin !== undefined || slots.budgetMax !== undefined) {
		const priceFilter: Record<string, any> = {};
		if (slots.budgetMin !== undefined) {
			priceFilter.$gte = slots.budgetMin;
		}
		if (slots.budgetMax !== undefined) {
			priceFilter.$lte = slots.budgetMax;
		}
		filters.price = priceFilter;
	}

	// Category filters (if we have strong category matches)
	if (slots.categories && slots.categories.length > 0) {
		// This would require category names to be in metadata
		// For now, we'll use it in semantic search only
	}

	// Urgent delivery
	if (slots.urgent) {
		// Filter for products with preparationTime <= 2 hours or same-day flag
		filters.preparationTime = { $lte: 120 };
	}

	// Discount preference (if mentioned "sale", "discount", "cheap")
	if (slots.semanticQuery.toLowerCase().match(/sale|discount|cheap|недорого|арзон/)) {
		filters.isDiscount = { $eq: true };
	}

	return filters;
}
