export interface ClarificationQuestion {
	question: string;
	field: string;
	options?: string[];
	priority: 'high' | 'medium' | 'low';
	reason: string;
}
