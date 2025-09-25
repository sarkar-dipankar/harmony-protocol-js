/**
 * Message class for Harmony Protocol conversations
 */
import { Role, Channel, Content, Author, MessageData, SystemContent } from './types.js';
export declare class Message {
    role: Role;
    content: Content;
    author?: Author;
    channel?: Channel;
    recipient?: string;
    constructor(data: MessageData);
    /**
     * Create a message from role and content
     */
    static fromRoleAndContent(role: Role, content: Content): Message;
    /**
     * Create a system message
     */
    static system(content: SystemContent | string): Message;
    /**
     * Create a user message
     */
    static user(content: string): Message;
    /**
     * Create an assistant message
     */
    static assistant(content: string): Message;
    /**
     * Create a developer message
     */
    static developer(content: string): Message;
    /**
     * Create a tool message
     */
    static tool(content: string, toolCallId?: string): Message;
    /**
     * Set the channel for this message
     */
    withChannel(channel: Channel): Message;
    /**
     * Set the author for this message
     */
    withAuthor(author: Author): Message;
    /**
     * Set the recipient for this message
     */
    withRecipient(recipient: string): Message;
    /**
     * Get the text content of the message
     */
    getTextContent(): string;
    /**
     * Format system content as a string
     */
    private formatSystemContent;
    /**
     * Get the role priority for sorting
     */
    getRolePriority(): number;
    /**
     * Clone this message
     */
    clone(): Message;
    /**
     * Convert to JSON
     */
    toJSON(): MessageData;
    /**
     * Create from JSON
     */
    static fromJSON(data: MessageData): Message;
}
