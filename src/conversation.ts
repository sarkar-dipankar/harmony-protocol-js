/**
 * Conversation class for managing Harmony Protocol conversations
 */
import { Message } from './message.js';
import { Role, Channel, SystemContent, ValidationError } from './types.js';

export class Conversation {
  public messages: Message[] = [];

  constructor(messages: Message[] = []) {
    this.messages = [...messages];
  }

  /**
   * Create a conversation from messages
   */
  static fromMessages(messages: Message[]): Conversation {
    return new Conversation(messages);
  }

  /**
   * Add a message to the conversation
   */
  addMessage(message: Message): Conversation {
    this.messages.push(message);
    return this;
  }

  /**
   * Add multiple messages to the conversation
   */
  addMessages(messages: Message[]): Conversation {
    this.messages.push(...messages);
    return this;
  }

  /**
   * Add a system message
   */
  addSystemMessage(content: SystemContent | string): Conversation {
    this.addMessage(Message.system(content));
    return this;
  }

  /**
   * Add a user message
   */
  addUserMessage(content: string): Conversation {
    this.addMessage(Message.user(content));
    return this;
  }

  /**
   * Add an assistant message
   */
  addAssistantMessage(content: string, channel?: Channel): Conversation {
    const message = Message.assistant(content);
    if (channel) {
      message.withChannel(channel);
    }
    this.addMessage(message);
    return this;
  }

  /**
   * Add a developer message
   */
  addDeveloperMessage(content: string): Conversation {
    this.addMessage(Message.developer(content));
    return this;
  }

  /**
   * Add a tool message
   */
  addToolMessage(content: string, toolCallId?: string): Conversation {
    this.addMessage(Message.tool(content, toolCallId));
    return this;
  }

  /**
   * Get messages by role
   */
  getMessagesByRole(role: Role): Message[] {
    return this.messages.filter(msg => msg.role === role);
  }

  /**
   * Get messages by channel
   */
  getMessagesByChannel(channel: Channel): Message[] {
    return this.messages.filter(msg => msg.channel === channel);
  }

  /**
   * Get the last message
   */
  getLastMessage(): Message | undefined {
    return this.messages[this.messages.length - 1];
  }

  /**
   * Get the last message by role
   */
  getLastMessageByRole(role: Role): Message | undefined {
    for (let i = this.messages.length - 1; i >= 0; i--) {
      if (this.messages[i].role === role) {
        return this.messages[i];
      }
    }
    return undefined;
  }

  /**
   * Get the system message (if any)
   */
  getSystemMessage(): Message | undefined {
    return this.messages.find(msg => msg.role === Role.SYSTEM);
  }

  /**
   * Remove messages by role
   */
  removeMessagesByRole(role: Role): Conversation {
    this.messages = this.messages.filter(msg => msg.role !== role);
    return this;
  }

  /**
   * Clear all messages
   */
  clear(): Conversation {
    this.messages = [];
    return this;
  }

  /**
   * Get the length of the conversation
   */
  length(): number {
    return this.messages.length;
  }

  /**
   * Check if the conversation is empty
   */
  isEmpty(): boolean {
    return this.messages.length === 0;
  }

  /**
   * Validate the conversation structure
   */
  validate(): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (this.messages.length === 0) {
      return { isValid: true, errors: [] }; // Empty conversation is valid
    }

    // Check for required system message in complex conversations
    const systemMessage = this.getSystemMessage();
    const hasAssistantMessages = this.messages.some(msg => msg.role === Role.ASSISTANT);

    if (hasAssistantMessages && !systemMessage) {
      errors.push('Conversations with assistant messages should have a system message');
    }

    // Check for proper role alternation (optional validation)
    let lastRole: Role | null = null;
    for (const message of this.messages) {
      if (lastRole === message.role && message.role === Role.USER) {
        errors.push('Multiple consecutive user messages detected');
      }
      lastRole = message.role;
    }

    // Check for channel consistency in assistant messages
    const assistantMessages = this.getMessagesByRole(Role.ASSISTANT);
    for (const message of assistantMessages) {
      if (!message.channel) {
        errors.push('Assistant messages should specify a channel');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Sort messages by role priority
   */
  sortByRolePriority(): Conversation {
    this.messages.sort((a, b) => a.getRolePriority() - b.getRolePriority());
    return this;
  }

  /**
   * Filter messages by a predicate
   */
  filter(predicate: (message: Message) => boolean): Conversation {
    return new Conversation(this.messages.filter(predicate));
  }

  /**
   * Map over messages
   */
  map(mapper: (message: Message) => Message): Conversation {
    return new Conversation(this.messages.map(mapper));
  }

  /**
   * Clone the conversation
   */
  clone(): Conversation {
    return new Conversation(this.messages.map(msg => msg.clone()));
  }

  /**
   * Convert to JSON
   */
  toJSON(): any {
    return {
      messages: this.messages.map(msg => msg.toJSON())
    };
  }

  /**
   * Create from JSON
   */
  static fromJSON(data: any): Conversation {
    if (!data.messages || !Array.isArray(data.messages)) {
      throw new ValidationError('Invalid conversation JSON: missing messages array');
    }

    const messages = data.messages.map((msgData: any) => Message.fromJSON(msgData));
    return new Conversation(messages);
  }

  /**
   * Get conversation statistics
   */
  getStats(): {
    totalMessages: number;
    messagesByRole: Record<Role, number>;
    messagesByChannel: Record<Channel, number>;
    hasSystemMessage: boolean;
  } {
    const stats = {
      totalMessages: this.messages.length,
      messagesByRole: {
        [Role.SYSTEM]: 0,
        [Role.DEVELOPER]: 0,
        [Role.USER]: 0,
        [Role.ASSISTANT]: 0,
        [Role.TOOL]: 0
      },
      messagesByChannel: {
        [Channel.FINAL]: 0,
        [Channel.ANALYSIS]: 0,
        [Channel.COMMENTARY]: 0
      },
      hasSystemMessage: false
    };

    for (const message of this.messages) {
      stats.messagesByRole[message.role]++;

      if (message.channel) {
        stats.messagesByChannel[message.channel]++;
      }

      if (message.role === Role.SYSTEM) {
        stats.hasSystemMessage = true;
      }
    }

    return stats;
  }

  /**
   * Iterator support
   */
  *[Symbol.iterator]() {
    for (const message of this.messages) {
      yield message;
    }
  }
}