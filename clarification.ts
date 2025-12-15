import OpenAI from 'openai';
import * as dotenv from 'dotenv';
import { type QuerySlots } from './query-understanding';
import { type SearchResult } from './hybrid-search';

dotenv.config();

const openai = new OpenAI({
	apiKey: process.env.OPENAI_API_KEY,
});

export interface ClarificationQuestion {
	question: string;
	field: string; // Which slot it helps clarify
	options?: string[]; // Suggested options if applicable
	priority: 'high' | 'medium' | 'low';
	reason: string; // Why this question matters
}

/**
 * Generate smart clarification questions using LLM
 * Considers context and search results to ask the most helpful questions
 */
export async function generateSmartClarifications(
	query: string,
	slots: QuerySlots,
	searchResults?: SearchResult[],
): Promise<ClarificationQuestion[]> {
	// Build context about what we know and don't know
	const knownContext: string[] = [];
	const unknownContext: string[] = [];

	if (slots.occasion) knownContext.push(`Occasion: ${slots.occasion}`);
	else unknownContext.push('occasion');

	if (slots.recipient) knownContext.push(`Recipient: ${slots.recipient}`);
	else unknownContext.push('recipient');

	if (slots.budgetMin || slots.budgetMax) {
		knownContext.push(`Budget: ${slots.budgetMin || 0} - ${slots.budgetMax || '∞'}`);
	} else {
		unknownContext.push('budget');
	}

	if (slots.deliveryDate) knownContext.push(`Delivery: ${slots.deliveryDate}`);
	else if (slots.urgent) knownContext.push('Urgent delivery needed');
	else unknownContext.push('delivery timing');

	if (slots.style) knownContext.push(`Style: ${slots.style}`);
	if (slots.colors && slots.colors.length) knownContext.push(`Colors: ${slots.colors.join(', ')}`);

	// Add results diversity info if available
	let resultsContext = '';
	if (searchResults && searchResults.length > 0) {
		const categories = [...new Set(searchResults.slice(0, 5).map((r) => r.metadata.categories))];
		const priceRange = {
			min: Math.min(...searchResults.slice(0, 5).map((r) => r.metadata.price)),
			max: Math.max(...searchResults.slice(0, 5).map((r) => r.metadata.price)),
		};
		resultsContext = `\nCurrent search returned: ${categories.length} different categories, price range ${priceRange.min}-${priceRange.max} UZS`;
	}

	const prompt = `You are a helpful shopping assistant for a gift and flower shop. The user searched for: "${query}"

What we KNOW about their needs:
${knownContext.length > 0 ? knownContext.join('\n') : 'Very little - vague query'}

What we DON'T know:
${unknownContext.join(', ')}
${resultsContext}

Generate 2-3 clarification questions that would most help narrow down the perfect product. 
Questions should be:
- Natural and conversational
- Prioritize what matters most (budget > occasion > style)
- Offer specific options when helpful
- Be in the same language as the query (English/Russian/Uzbek)

Return JSON format:
{
  "questions": [
    {
      "question": "What's your budget for this gift?",
      "field": "budget",
      "options": ["Under 100k", "100-200k", "200-500k", "500k+"],
      "priority": "high",
      "reason": "Large price variance in results"
    }
  ]
}`;

	try {
		const completion: any = await openai.chat.completions.create({
			model: 'gpt-4.1-nano-2025-04-14',
			messages: [{ role: 'user', content: prompt }],
			temperature: 0.3,
			response_format: { type: 'json_object' },
		});

		const content = completion.choices[0].message.content;
		if (!content) return generateFallbackQuestions(slots);

		const response = JSON.parse(content);
		return response.questions || [];
	} catch (error) {
		console.error('Smart clarification failed:', error);
		return generateFallbackQuestions(slots);
	}
}

/**
 * Fallback questions when LLM isn't available
 */
function generateFallbackQuestions(slots: QuerySlots): ClarificationQuestion[] {
	const questions: ClarificationQuestion[] = [];

	// Budget is always high priority if missing
	if (!slots.budgetMin && !slots.budgetMax) {
		questions.push({
			question: 'What is your budget range?',
			field: 'budget',
			options: ['Under 100k', '100-200k', '200-300k', '300-500k', '500k+'],
			priority: 'high',
			reason: 'Budget significantly affects product selection',
		});
	}

	// Recipient if vague
	if (!slots.recipient || !slots.recipientAge) {
		questions.push({
			question: 'Who is this gift for?',
			field: 'recipient',
			options: ['Family member', 'Romantic partner', 'Friend', 'Colleague', 'Myself'],
			priority: 'high',
			reason: 'Helps select appropriate products',
		});
	}

	// Delivery timing if not urgent
	if (!slots.deliveryDate && !slots.urgent) {
		questions.push({
			question: 'When do you need this delivered?',
			field: 'deliveryDate',
			options: ['Today', 'Tomorrow', 'This week', 'Next week', 'Specific date'],
			priority: 'medium',
			reason: 'Affects available products',
		});
	}

	return questions.slice(0, 2);
}

/**
 * Analyze if current results are good enough or need clarification
 */
export function shouldAskClarification(slots: QuerySlots, results: SearchResult[], threshold: number = 0.5): boolean {
	// Don't ask if we have strong results
	if (results.length > 0 && (results[0]?.score ?? 0) > 0.7) {
		return false;
	}

	// Ask if missing critical info
	const missingBudget = !slots.budgetMin && !slots.budgetMax;
	const missingRecipient = !slots.recipient;
	const vagueCriteria = missingBudget && missingRecipient;

	// Ask if results are too diverse (no clear winner)
	const topScores = results.slice(0, 3).map((r) => r.score);
	const scoreVariance = topScores.length > 1 ? Math.max(...topScores) - Math.min(...topScores) : 0;
	const tooSimilar = scoreVariance < 0.05;

	return vagueCriteria || tooSimilar || (results[0]?.score ?? 0) < threshold;
}

/**
 * Format clarification questions for display
 */
export function formatClarificationUI(questions: ClarificationQuestion[]): string {
	let output = '\n💬 To help you find the perfect gift, could you tell me:\n';

	questions.forEach((q, idx) => {
		output += `\n${idx + 1}. ${q.question}`;
		if (q.options && q.options.length > 0) {
			output += `\n   Options: ${q.options.join(' | ')}`;
		}
	});

	return output;
}
