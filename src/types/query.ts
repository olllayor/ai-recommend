export interface QuerySlots {
	// Core intent
	intent: 'search' | 'buy' | 'compare' | 'recommend' | 'info' | 'other';

	// Shopping context
	occasion?: string; // e.g., "new year", "birthday", "anniversary", "valentine's day", "graduation"
	recipient?: string; // e.g., "niece", "mom", "girlfriend", "colleague", "myself"
	recipientAge?: string; // e.g., "child", "teen", "adult", "elderly"
	relationship?: string; // e.g., "family", "romantic", "friend", "professional"

	// Product preferences
	categories?: string[]; // e.g., ["bouquet", "gift box", "toys"]
	hashtags?: string[]; // e.g., ["romantic", "cute", "premium", "luxury"]
	colors?: string[]; // e.g., ["pink", "red", "white"]
	style?: string; // e.g., "elegant", "cute", "modern", "classic"

	// Constraints
	budgetMin?: number;
	budgetMax?: number;
	deliveryDate?: string; // ISO date or "today", "tomorrow"
	deliveryTime?: string; // e.g., "morning", "evening", "9am-12pm"
	urgent?: boolean; // same-day delivery needed

	// Semantic query (cleaned, expanded)
	semanticQuery: string;

	// Clarification needed
	needsClarification?: string[]; // fields that need follow-up questions
}
