/**
 * Streaming Parser for real-time Harmony Protocol parsing
 */
import { Role, Channel, ParsedMessage, StreamingState } from './types.js';
import { HarmonyEncoding } from './encoding.js';
import { Message } from './message.js';
export declare class StreamableParser {
    private encoding;
    private state;
    private expectedRole?;
    private lastDelta;
    constructor(encoding: HarmonyEncoding, expectedRole?: Role);
    /**
     * Process a single token
     */
    process(token: number): void;
    /**
     * Process multiple tokens
     */
    processTokens(tokens: number[]): void;
    /**
     * Process text directly
     */
    processText(text: string): void;
    /**
     * Parse any complete messages from the buffer
     */
    private parseBuffer;
    /**
     * Parse a complete message from text
     */
    private parseCompleteMessage;
    /**
     * Update the content delta for streaming display
     */
    private updateDelta;
    /**
     * Get the last content delta (for real-time streaming display)
     */
    getLastContentDelta(): string | null;
    /**
     * Get the current parsing state
     */
    getState(): StreamingState;
    /**
     * Get all parsed messages
     */
    getMessages(): ParsedMessage[];
    /**
     * Convert parsed messages to Message objects
     */
    intoMessages(): Message[];
    /**
     * Check if currently inside a message
     */
    isInMessage(): boolean;
    /**
     * Reset the parser state
     */
    reset(): void;
    /**
     * Parse a role string
     */
    private parseRole;
    /**
     * Parse a channel string
     */
    private parseChannel;
    /**
     * Get parsing statistics
     */
    getStats(): {
        totalMessages: number;
        bufferLength: number;
        isInMessage: boolean;
        lastRole?: Role;
        lastChannel?: Channel;
    };
    /**
     * Dispose of resources
     */
    dispose(): void;
}
