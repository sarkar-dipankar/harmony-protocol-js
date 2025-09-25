/**
 * Output rendering helpers for Harmony Protocol
 *
 * This module provides helper functions to render Harmony Protocol messages
 * and conversations in various formats for different use cases.
 */

import { Message } from './message.js';
import { Conversation } from './conversation.js';
import { Role, Channel, Content } from './types.js';

// Re-export for convenience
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
 * Default rendering options
 */
const DEFAULT_RENDER_OPTIONS: Required<RenderOptions> = {
  showChannels: true,
  showRoles: true,
  includeTimestamps: false,
  channelLabels: {
    [Channel.ANALYSIS]: 'Analysis',
    [Channel.COMMENTARY]: 'Commentary',
    [Channel.FINAL]: 'Response'
  },
  roleLabels: {
    [Role.SYSTEM]: 'System',
    [Role.DEVELOPER]: 'Developer',
    [Role.USER]: 'User',
    [Role.ASSISTANT]: 'Assistant',
    [Role.TOOL]: 'Tool'
  },
  maxContentLength: Number.MAX_SAFE_INTEGER,
  truncationSuffix: '...'
};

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
export class HarmonyRenderer {
  private options: Required<RenderOptions>;

  constructor(options: RenderOptions = {}) {
    this.options = { ...DEFAULT_RENDER_OPTIONS, ...options };
  }

  /**
   * Render a complete conversation in multiple formats
   */
  renderConversation(conversation: Conversation): RenderedOutput {
    const rendered = this.renderMessages(conversation.messages);

    return {
      text: this.toPlainText(rendered),
      markdown: this.toMarkdown(rendered),
      html: this.toHTML(rendered),
      structured: this.toStructured(rendered, conversation)
    };
  }

  /**
   * Render only final channel responses (user-facing content)
   */
  renderFinalOnly(conversation: Conversation): RenderedOutput {
    const finalMessages = conversation.messages.filter(msg =>
      msg.role !== Role.ASSISTANT || msg.channel === Channel.FINAL
    );

    return this.renderConversation(new Conversation(finalMessages));
  }

  /**
   * Render conversation by channel
   */
  renderByChannel(conversation: Conversation): Record<Channel, ChannelOutput> {
    const result: Partial<Record<Channel, ChannelOutput>> = {};

    for (const channel of Object.values(Channel)) {
      const channelMessages = conversation.getMessagesByChannel(channel);
      if (channelMessages.length > 0) {
        const rendered = this.renderMessages(channelMessages);
        result[channel] = {
          channel,
          messages: rendered,
          combinedContent: rendered.map(m => m.content).join('\n\n'),
          messageCount: rendered.length
        };
      }
    }

    return result as Record<Channel, ChannelOutput>;
  }

  /**
   * Render a conversation summary
   */
  renderSummary(conversation: Conversation): {
    overview: string;
    channelSummary: string;
    roleSummary: string;
    statistics: ConversationStats;
  } {
    const stats = this.getConversationStats(conversation);

    return {
      overview: this.generateOverview(stats),
      channelSummary: this.generateChannelSummary(stats),
      roleSummary: this.generateRoleSummary(stats),
      statistics: stats
    };
  }

  /**
   * Render individual message with full formatting options
   */
  renderMessage(message: Message, includeMetadata: boolean = true): RenderedMessage {
    const content = this.processContent(message.getTextContent());

    return {
      id: this.generateMessageId(message),
      role: message.role,
      content: content.text,
      channel: message.channel,
      timestamp: this.options.includeTimestamps ? new Date().toISOString() : undefined,
      truncated: content.truncated,
      originalLength: content.originalLength
    };
  }

  /**
   * Create a diff between two conversation states (useful for streaming)
   */
  renderDiff(oldConversation: Conversation, newConversation: Conversation): {
    added: RenderedMessage[];
    modified: RenderedMessage[];
    unchanged: RenderedMessage[];
  } {
    const oldMessages = this.renderMessages(oldConversation.messages);
    const newMessages = this.renderMessages(newConversation.messages);

    const added: RenderedMessage[] = [];
    const modified: RenderedMessage[] = [];
    const unchanged: RenderedMessage[] = [];

    // Simple diff algorithm (could be enhanced)
    const oldMap = new Map(oldMessages.map(m => [m.id, m]));

    for (const newMsg of newMessages) {
      const oldMsg = oldMap.get(newMsg.id);

      if (!oldMsg) {
        added.push(newMsg);
      } else if (oldMsg.content !== newMsg.content) {
        modified.push(newMsg);
      } else {
        unchanged.push(newMsg);
      }
    }

    return { added, modified, unchanged };
  }

  // Private helper methods

  private renderMessages(messages: Message[]): RenderedMessage[] {
    return messages.map(msg => this.renderMessage(msg));
  }

  private processContent(content: string): { text: string; truncated: boolean; originalLength: number } {
    const originalLength = content.length;

    if (originalLength <= this.options.maxContentLength) {
      return { text: content, truncated: false, originalLength };
    }

    const truncated = content.substring(0, this.options.maxContentLength) + this.options.truncationSuffix;
    return { text: truncated, truncated: true, originalLength };
  }

  private toPlainText(messages: RenderedMessage[]): string {
    return messages.map(msg => {
      let line = '';

      if (this.options.showRoles) {
        line += `[${this.options.roleLabels[msg.role]}]`;
      }

      if (this.options.showChannels && msg.channel) {
        line += `[${this.options.channelLabels[msg.channel]}]`;
      }

      if (this.options.includeTimestamps && msg.timestamp) {
        line += `[${msg.timestamp}]`;
      }

      line += line ? `: ${msg.content}` : msg.content;

      if (msg.truncated) {
        line += ` (truncated from ${msg.originalLength} chars)`;
      }

      return line;
    }).join('\n\n');
  }

  private toMarkdown(messages: RenderedMessage[]): string {
    return messages.map(msg => {
      let md = '';

      // Header with role and channel
      const headers = [];
      if (this.options.showRoles) {
        headers.push(`**${this.options.roleLabels[msg.role]}**`);
      }
      if (this.options.showChannels && msg.channel) {
        headers.push(`*${this.options.channelLabels[msg.channel]}*`);
      }

      if (headers.length > 0) {
        md += headers.join(' | ') + '\n\n';
      }

      // Content
      md += msg.content;

      // Metadata
      if (msg.truncated || this.options.includeTimestamps) {
        md += '\n\n';
        const metadata = [];

        if (msg.truncated) {
          metadata.push(`*Truncated from ${msg.originalLength} characters*`);
        }

        if (this.options.includeTimestamps && msg.timestamp) {
          metadata.push(`*${msg.timestamp}*`);
        }

        md += metadata.join(' | ');
      }

      return md;
    }).join('\n\n---\n\n');
  }

  private toHTML(messages: RenderedMessage[]): string {
    const messageElements = messages.map(msg => {
      const roleClass = `role-${msg.role.toLowerCase()}`;
      const channelClass = msg.channel ? `channel-${msg.channel.toLowerCase()}` : '';

      let html = `<div class="message ${roleClass} ${channelClass}">`;

      // Header
      if (this.options.showRoles || (this.options.showChannels && msg.channel)) {
        html += '<div class="message-header">';

        if (this.options.showRoles) {
          html += `<span class="role">${this.options.roleLabels[msg.role]}</span>`;
        }

        if (this.options.showChannels && msg.channel) {
          html += `<span class="channel">${this.options.channelLabels[msg.channel]}</span>`;
        }

        if (this.options.includeTimestamps && msg.timestamp) {
          html += `<span class="timestamp">${msg.timestamp}</span>`;
        }

        html += '</div>';
      }

      // Content
      html += `<div class="message-content">${this.escapeHtml(msg.content)}</div>`;

      // Metadata
      if (msg.truncated) {
        html += `<div class="message-meta">Truncated from ${msg.originalLength} characters</div>`;
      }

      html += '</div>';

      return html;
    });

    return `<div class="harmony-conversation">\n${messageElements.join('\n')}\n</div>`;
  }

  private toStructured(messages: RenderedMessage[], conversation: Conversation): StructuredOutput {
    const channels: Partial<Record<Channel, RenderedMessage[]>> = {};
    const roles: Partial<Record<Role, RenderedMessage[]>> = {};

    for (const msg of messages) {
      // Group by channel
      if (msg.channel) {
        if (!channels[msg.channel]) {
          channels[msg.channel] = [];
        }
        channels[msg.channel]!.push(msg);
      }

      // Group by role
      if (!roles[msg.role]) {
        roles[msg.role] = [];
      }
      roles[msg.role]!.push(msg);
    }

    return {
      messages,
      channels: channels as Record<Channel, RenderedMessage[]>,
      roles: roles as Record<Role, RenderedMessage[]>,
      totalMessages: messages.length,
      totalChannels: Object.keys(channels).length
    };
  }

  private generateMessageId(message: Message): string {
    // Simple ID generation based on content hash
    const content = `${message.role}-${message.channel || 'none'}-${message.getTextContent()}`;
    return btoa(content).substring(0, 8);
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  private getConversationStats(conversation: Conversation): ConversationStats {
    const stats = conversation.getStats();
    const messages = conversation.messages;

    const totalWords = messages.reduce((acc, msg) =>
      acc + msg.getTextContent().split(/\s+/).length, 0
    );

    const totalCharacters = messages.reduce((acc, msg) =>
      acc + msg.getTextContent().length, 0
    );

    const usedChannels = Object.values(stats.messagesByChannel).filter(count => count > 0).length;

    return {
      ...stats,
      totalWords,
      totalCharacters,
      averageMessageLength: Math.round(totalCharacters / messages.length),
      longestMessage: Math.max(...messages.map(m => m.getTextContent().length)),
      shortestMessage: Math.min(...messages.map(m => m.getTextContent().length)),
      totalChannels: usedChannels
    };
  }

  private generateOverview(stats: ConversationStats): string {
    return `Conversation contains ${stats.totalMessages} messages across ${stats.totalChannels} channels. ` +
           `Total content: ${stats.totalWords} words (${stats.totalCharacters} characters).`;
  }

  private generateChannelSummary(stats: ConversationStats): string {
    const channelCounts = Object.entries(stats.messagesByChannel)
      .filter(([_, count]) => count > 0)
      .map(([channel, count]) => `${channel}: ${count}`)
      .join(', ');

    return `Channel distribution: ${channelCounts}`;
  }

  private generateRoleSummary(stats: ConversationStats): string {
    const roleCounts = Object.entries(stats.messagesByRole)
      .filter(([_, count]) => count > 0)
      .map(([role, count]) => `${role}: ${count}`)
      .join(', ');

    return `Role distribution: ${roleCounts}`;
  }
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

// Convenience functions for common use cases

/**
 * Quick render to plain text
 */
export function renderToText(conversation: Conversation, options?: RenderOptions): string {
  const renderer = new HarmonyRenderer(options);
  return renderer.renderConversation(conversation).text;
}

/**
 * Quick render to Markdown
 */
export function renderToMarkdown(conversation: Conversation, options?: RenderOptions): string {
  const renderer = new HarmonyRenderer(options);
  return renderer.renderConversation(conversation).markdown;
}

/**
 * Quick render to HTML
 */
export function renderToHTML(conversation: Conversation, options?: RenderOptions): string {
  const renderer = new HarmonyRenderer(options);
  return renderer.renderConversation(conversation).html;
}

/**
 * Render only final responses (user-facing content)
 */
export function renderFinalOnly(conversation: Conversation, options?: RenderOptions): RenderedOutput {
  const renderer = new HarmonyRenderer(options);
  return renderer.renderFinalOnly(conversation);
}

/**
 * Create a summary of the conversation
 */
export function renderSummary(conversation: Conversation): string {
  const renderer = new HarmonyRenderer();
  const summary = renderer.renderSummary(conversation);
  return `${summary.overview}\n${summary.channelSummary}\n${summary.roleSummary}`;
}

/**
 * Render channel-specific content
 */
export function renderChannel(conversation: Conversation, channel: Channel, options?: RenderOptions): string {
  const renderer = new HarmonyRenderer(options);
  const channelOutput = renderer.renderByChannel(conversation);
  return channelOutput[channel]?.combinedContent || '';
}

/**
 * Create a streaming diff renderer for real-time updates
 */
export class StreamingRenderer {
  private renderer: HarmonyRenderer;
  private lastConversation: Conversation;

  constructor(options?: RenderOptions) {
    this.renderer = new HarmonyRenderer(options);
    this.lastConversation = new Conversation([]);
  }

  /**
   * Get incremental changes since last render
   */
  renderIncremental(newConversation: Conversation): {
    newContent: RenderedMessage[];
    fullOutput: RenderedOutput;
    hasChanges: boolean;
  } {
    const diff = this.renderer.renderDiff(this.lastConversation, newConversation);
    const fullOutput = this.renderer.renderConversation(newConversation);

    this.lastConversation = newConversation.clone();

    return {
      newContent: [...diff.added, ...diff.modified],
      fullOutput,
      hasChanges: diff.added.length > 0 || diff.modified.length > 0
    };
  }

  /**
   * Reset the baseline for incremental rendering
   */
  reset(): void {
    this.lastConversation = new Conversation([]);
  }
}