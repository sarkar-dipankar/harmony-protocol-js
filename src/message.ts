/**
 * Message class for Harmony Protocol conversations
 */
import { Role, Channel, Content, Author, MessageData, TextContent, SystemContent } from './types.js';

export class Message {
  public role: Role;
  public content: Content;
  public author?: Author;
  public channel?: Channel;
  public recipient?: string;

  constructor(data: MessageData) {
    this.role = data.role;
    this.content = data.content;
    this.author = data.author;
    this.channel = data.channel;
    this.recipient = data.recipient;
  }

  /**
   * Create a message from role and content
   */
  static fromRoleAndContent(role: Role, content: Content): Message {
    return new Message({ role, content });
  }

  /**
   * Create a system message
   */
  static system(content: SystemContent | string): Message {
    return new Message({
      role: Role.SYSTEM,
      content: content as Content
    });
  }

  /**
   * Create a user message
   */
  static user(content: string): Message {
    return new Message({ role: Role.USER, content });
  }

  /**
   * Create an assistant message
   */
  static assistant(content: string): Message {
    return new Message({ role: Role.ASSISTANT, content });
  }

  /**
   * Create a developer message
   */
  static developer(content: string): Message {
    return new Message({ role: Role.DEVELOPER, content });
  }

  /**
   * Create a tool message
   */
  static tool(content: string, toolCallId?: string): Message {
    const message = new Message({ role: Role.TOOL, content });
    if (toolCallId) {
      message.recipient = toolCallId;
    }
    return message;
  }

  /**
   * Set the channel for this message
   */
  withChannel(channel: Channel): Message {
    this.channel = channel;
    return this;
  }

  /**
   * Set the author for this message
   */
  withAuthor(author: Author): Message {
    this.author = author;
    return this;
  }

  /**
   * Set the recipient for this message
   */
  withRecipient(recipient: string): Message {
    this.recipient = recipient;
    return this;
  }

  /**
   * Get the text content of the message
   */
  getTextContent(): string {
    if (typeof this.content === 'string') {
      return this.content;
    }

    if (typeof this.content === 'object' && this.content.type === 'text') {
      return (this.content as TextContent).text;
    }

    // For system content, stringify it
    if (this.role === Role.SYSTEM && typeof this.content === 'object') {
      return this.formatSystemContent(this.content as SystemContent);
    }

    return JSON.stringify(this.content);
  }

  /**
   * Format system content as a string
   */
  private formatSystemContent(content: SystemContent): string {
    let formatted = '';

    if (content.identity) {
      formatted += content.identity + '\n';
    }

    if (content.reasoning_effort) {
      formatted += `Reasoning: ${content.reasoning_effort}\n`;
    }

    if (content.required_channels && content.required_channels.length > 0) {
      formatted += `\n# Valid channels: ${content.required_channels.join(', ')}. Channel must be included for every message.\n`;
    }

    if (content.browser_tool) {
      formatted += '\nBrowser tools are available.\n';
    }

    if (content.python_tool) {
      formatted += '\nPython execution environment is available.\n';
    }

    if (content.tools && content.tools.length > 0) {
      formatted += '\nAvailable tools:\n';
      for (const toolNamespace of content.tools) {
        formatted += `\n## ${toolNamespace.namespace}\n`;
        if (toolNamespace.description) {
          formatted += `${toolNamespace.description}\n`;
        }
        for (const tool of toolNamespace.tools) {
          formatted += `- ${tool.name}: ${tool.description}\n`;
        }
      }
    }

    return formatted.trim();
  }

  /**
   * Get the role priority for sorting
   */
  getRolePriority(): number {
    const priorities = {
      [Role.SYSTEM]: 0,
      [Role.DEVELOPER]: 1,
      [Role.USER]: 2,
      [Role.ASSISTANT]: 3,
      [Role.TOOL]: 4
    };
    return priorities[this.role] || 999;
  }

  /**
   * Clone this message
   */
  clone(): Message {
    return new Message({
      role: this.role,
      content: this.content,
      author: this.author ? { ...this.author } : undefined,
      channel: this.channel,
      recipient: this.recipient
    });
  }

  /**
   * Convert to JSON
   */
  toJSON(): MessageData {
    return {
      role: this.role,
      content: this.content,
      author: this.author,
      channel: this.channel,
      recipient: this.recipient
    };
  }

  /**
   * Create from JSON
   */
  static fromJSON(data: MessageData): Message {
    return new Message(data);
  }
}