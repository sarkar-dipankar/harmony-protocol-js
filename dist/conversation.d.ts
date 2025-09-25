/**
 * Conversation class for managing Harmony Protocol conversations
 */
import { Message } from './message.js';
import { Role, Channel, SystemContent } from './types.js';
export declare class Conversation {
    messages: Message[];
    constructor(messages?: Message[]);
    /**
     * Create a conversation from messages
     */
    static fromMessages(messages: Message[]): Conversation;
    /**
     * Add a message to the conversation
     */
    addMessage(message: Message): Conversation;
    /**
     * Add multiple messages to the conversation
     */
    addMessages(messages: Message[]): Conversation;
    /**
     * Add a system message
     */
    addSystemMessage(content: SystemContent | string): Conversation;
    /**
     * Add a user message
     */
    addUserMessage(content: string): Conversation;
    /**
     * Add an assistant message
     */
    addAssistantMessage(content: string, channel?: Channel): Conversation;
    /**
     * Add a developer message
     */
    addDeveloperMessage(content: string): Conversation;
    /**
     * Add a tool message
     */
    addToolMessage(content: string, toolCallId?: string): Conversation;
    /**
     * Get messages by role
     */
    getMessagesByRole(role: Role): Message[];
    /**
     * Get messages by channel
     */
    getMessagesByChannel(channel: Channel): Message[];
    /**
     * Get the last message
     */
    getLastMessage(): Message | undefined;
    /**
     * Get the last message by role
     */
    getLastMessageByRole(role: Role): Message | undefined;
    /**
     * Get the system message (if any)
     */
    getSystemMessage(): Message | undefined;
    /**
     * Remove messages by role
     */
    removeMessagesByRole(role: Role): Conversation;
    /**
     * Clear all messages
     */
    clear(): Conversation;
    /**
     * Get the length of the conversation
     */
    length(): number;
    /**
     * Check if the conversation is empty
     */
    isEmpty(): boolean;
    /**
     * Validate the conversation structure
     */
    validate(): {
        isValid: boolean;
        errors: string[];
    };
    /**
     * Sort messages by role priority
     */
    sortByRolePriority(): Conversation;
    /**
     * Filter messages by a predicate
     */
    filter(predicate: (message: Message) => boolean): Conversation;
    /**
     * Map over messages
     */
    map(mapper: (message: Message) => Message): Conversation;
    /**
     * Clone the conversation
     */
    clone(): Conversation;
    /**
     * Convert to JSON
     */
    toJSON(): any;
    /**
     * Create from JSON
     */
    static fromJSON(data: any): Conversation;
    /**
     * Get conversation statistics
     */
    getStats(): {
        totalMessages: number;
        messagesByRole: Record<Role, number>;
        messagesByChannel: Record<Channel, number>;
        hasSystemMessage: boolean;
    };
    /**
     * Iterator support
     */
    [Symbol.iterator](): Generator<Message, void, unknown>;
}
