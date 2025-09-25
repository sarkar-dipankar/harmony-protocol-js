import { Role, SPECIAL_TOKENS, RenderOptions } from './types.js';
import { Message } from './message.js';
import { Conversation } from './conversation.js';
export declare class HarmonyEncoding {
    private tokenizer;
    private readonly name;
    private readonly maxContextTokens;
    private readonly maxMessageTokens;
    constructor(encodingName?: string);
    /**
     * Get the encoding name
     */
    getName(): string;
    /**
     * Get the tokenizer name
     */
    getTokenizerName(): string;
    /**
     * Get max message tokens
     */
    getMaxMessageTokens(): number;
    /**
     * Get max context tokens
     */
    getMaxContextTokens(): number;
    /**
     * Render a conversation to tokens
     */
    renderConversation(conversation: Conversation, options?: RenderOptions): number[];
    /**
     * Render a conversation for completion by adding assistant start token
     */
    renderConversationForCompletion(conversation: Conversation, role: Role, options?: RenderOptions): number[];
    /**
     * Render a conversation for training by adding return token
     */
    renderConversationForTraining(conversation: Conversation, options?: RenderOptions): number[];
    /**
     * Render a single message to tokens
     */
    renderMessage(message: Message, options?: RenderOptions): number[];
    /**
     * Parse messages from completion tokens
     */
    parseMessagesFromCompletionTokens(tokens: number[], expectedRole?: Role): Message[];
    /**
     * Parse messages from text using harmony format
     */
    parseMessagesFromText(text: string, expectedRole?: Role): Message[];
    /**
     * Parse a single message part
     */
    private parseMessagePart;
    /**
     * Parse a role string
     */
    private parseRole;
    /**
     * Parse a channel string
     */
    private parseChannel;
    /**
     * Count tokens in text
     */
    countTokens(text: string): number;
    /**
     * Encode text to tokens
     */
    encode(text: string): number[];
    /**
     * Decode tokens to text
     */
    decode(tokens: number[]): string;
    /**
     * Get special token ID
     */
    getSpecialToken(tokenName: keyof typeof SPECIAL_TOKENS): number;
    /**
     * Check if analysis should be dropped when final is present
     */
    private shouldDropAnalysis;
    /**
     * Filter messages based on options
     */
    private filterMessages;
    /**
     * Dispose of the tokenizer resources
     */
    dispose(): void;
}
/**
 * Load a harmony encoding by name
 */
export declare function loadHarmonyEncoding(encodingName?: string): HarmonyEncoding;
/**
 * Default harmony encoding
 */
export declare const DEFAULT_HARMONY_ENCODING: HarmonyEncoding;
