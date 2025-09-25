/**
 * Output rendering helpers for Harmony Protocol
 *
 * This module provides helper functions to render Harmony Protocol messages
 * and conversations in various formats for different use cases.
 */
import { Message } from './message.js';
import { Conversation } from './conversation.js';
import { Role, Channel } from './types.js';
export { Message, Conversation, Role, Channel };
/**
 * Rendering options for different output formats
 */
export interface RenderOptions {
    /** Include channel labels in output */
    showChannels?: boolean;
    /** Include role labels in output */
    showRoles?: boolean;
    /** Include timestamps */
    includeTimestamps?: boolean;
    /** Custom channel labels */
    channelLabels?: Partial<Record<Channel, string>>;
    /** Custom role labels */
    roleLabels?: Partial<Record<Role, string>>;
    /** Maximum content length before truncation */
    maxContentLength?: number;
    /** Truncation suffix */
    truncationSuffix?: string;
}
/**
 * Rendered output structure
 */
export interface RenderedOutput {
    /** Plain text output */
    text: string;
    /** Markdown formatted output */
    markdown: string;
    /** HTML formatted output */
    html: string;
    /** Structured data for custom rendering */
    structured: StructuredOutput;
}
/**
 * Structured output for programmatic use
 */
export interface StructuredOutput {
    messages: RenderedMessage[];
    channels: Record<Channel, RenderedMessage[]>;
    roles: Record<Role, RenderedMessage[]>;
    totalMessages: number;
    totalChannels: number;
}
/**
 * Individual rendered message
 */
export interface RenderedMessage {
    id: string;
    role: Role;
    content: string;
    channel?: Channel;
    timestamp?: string;
    truncated: boolean;
    originalLength: number;
}
/**
 * Channel-specific rendered output
 */
export interface ChannelOutput {
    channel: Channel;
    messages: RenderedMessage[];
    combinedContent: string;
    messageCount: number;
}
/**
 * Main rendering class with helper methods
 */
export declare class HarmonyRenderer {
    private options;
    constructor(options?: RenderOptions);
    /**
     * Render a complete conversation in multiple formats
     */
    renderConversation(conversation: Conversation): RenderedOutput;
    /**
     * Render only final channel responses (user-facing content)
     */
    renderFinalOnly(conversation: Conversation): RenderedOutput;
    /**
     * Render conversation by channel
     */
    renderByChannel(conversation: Conversation): Record<Channel, ChannelOutput>;
    /**
     * Render a conversation summary
     */
    renderSummary(conversation: Conversation): {
        overview: string;
        channelSummary: string;
        roleSummary: string;
        statistics: ConversationStats;
    };
    /**
     * Render individual message with full formatting options
     */
    renderMessage(message: Message, includeMetadata?: boolean): RenderedMessage;
    /**
     * Create a diff between two conversation states (useful for streaming)
     */
    renderDiff(oldConversation: Conversation, newConversation: Conversation): {
        added: RenderedMessage[];
        modified: RenderedMessage[];
        unchanged: RenderedMessage[];
    };
    private renderMessages;
    private processContent;
    private toPlainText;
    private toMarkdown;
    private toHTML;
    private toStructured;
    private generateMessageId;
    private escapeHtml;
    private getConversationStats;
    private generateOverview;
    private generateChannelSummary;
    private generateRoleSummary;
}
/**
 * Extended conversation statistics
 */
interface ConversationStats {
    totalMessages: number;
    messagesByRole: Record<Role, number>;
    messagesByChannel: Record<Channel, number>;
    hasSystemMessage: boolean;
    totalWords: number;
    totalCharacters: number;
    averageMessageLength: number;
    longestMessage: number;
    shortestMessage: number;
    totalChannels: number;
}
/**
 * Quick render to plain text
 */
export declare function renderToText(conversation: Conversation, options?: RenderOptions): string;
/**
 * Quick render to Markdown
 */
export declare function renderToMarkdown(conversation: Conversation, options?: RenderOptions): string;
/**
 * Quick render to HTML
 */
export declare function renderToHTML(conversation: Conversation, options?: RenderOptions): string;
/**
 * Render only final responses (user-facing content)
 */
export declare function renderFinalOnly(conversation: Conversation, options?: RenderOptions): RenderedOutput;
/**
 * Create a summary of the conversation
 */
export declare function renderSummary(conversation: Conversation): string;
/**
 * Render channel-specific content
 */
export declare function renderChannel(conversation: Conversation, channel: Channel, options?: RenderOptions): string;
/**
 * Create a streaming diff renderer for real-time updates
 */
export declare class StreamingRenderer {
    private renderer;
    private lastConversation;
    constructor(options?: RenderOptions);
    /**
     * Get incremental changes since last render
     */
    renderIncremental(newConversation: Conversation): {
        newContent: RenderedMessage[];
        fullOutput: RenderedOutput;
        hasChanges: boolean;
    };
    /**
     * Reset the baseline for incremental rendering
     */
    reset(): void;
}
