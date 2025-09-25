/**
 * Conversation class for managing Harmony Protocol message sequences
 */
import { Message } from './message.js';
import { Role } from './constants.js';

export class Conversation {
  constructor(messages = []) {
    this.messages = messages.map(msg =>
      msg instanceof Message ? msg : Message.fromJSON(msg)
    );
    this.metadata = {
      createdAt: new Date().toISOString(),
      version: '1.0'
    };
  }

  // Add messages
  addMessage(message) {
    if (!(message instanceof Message)) {
      throw new Error('Message must be an instance of Message class');
    }
    this.messages.push(message);
    return this;
  }

  addSystemMessage(content, metadata = {}) {
    return this.addMessage(Message.system(content, metadata));
  }

  addDeveloperMessage(content, metadata = {}) {
    return this.addMessage(Message.developer(content, metadata));
  }

  addUserMessage(content, metadata = {}) {
    return this.addMessage(Message.user(content, metadata));
  }

  addAssistantMessage(content, metadata = {}) {
    return this.addMessage(Message.assistant(content, metadata));
  }

  addToolMessage(content, metadata = {}) {
    return this.addMessage(Message.tool(content, metadata));
  }

  // Get messages by role
  getMessagesByRole(role) {
    return this.messages.filter(msg => msg.role === role);
  }

  getSystemMessages() { return this.getMessagesByRole(Role.SYSTEM); }
  getDeveloperMessages() { return this.getMessagesByRole(Role.DEVELOPER); }
  getUserMessages() { return this.getMessagesByRole(Role.USER); }
  getAssistantMessages() { return this.getMessagesByRole(Role.ASSISTANT); }
  getToolMessages() { return this.getMessagesByRole(Role.TOOL); }

  // Get last message
  getLastMessage() {
    return this.messages[this.messages.length - 1];
  }

  // Get last message by role
  getLastMessageByRole(role) {
    const messages = this.getMessagesByRole(role);
    return messages[messages.length - 1];
  }

  // Conversation validation
  validate() {
    const errors = [];

    // Check for required system message
    if (this.getSystemMessages().length === 0) {
      errors.push('Conversation must contain at least one system message');
    }

    // Check message ordering (system/developer should come before user/assistant)
    let userStarted = false;
    for (const message of this.messages) {
      if (message.isUser() || message.isAssistant()) {
        userStarted = true;
      } else if (userStarted && (message.isSystem() || message.isDeveloper())) {
        errors.push('System and developer messages should come before user/assistant messages');
        break;
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  // Sort messages by role priority and timestamp
  sortMessages() {
    this.messages.sort((a, b) => {
      const priorityDiff = a.getRolePriority() - b.getRolePriority();
      if (priorityDiff !== 0) return priorityDiff;

      // If same priority, sort by timestamp
      return new Date(a.metadata.timestamp) - new Date(b.metadata.timestamp);
    });
    return this;
  }

  // Create a copy with only specific roles
  filterByRoles(roles) {
    const filteredMessages = this.messages.filter(msg => roles.includes(msg.role));
    return new Conversation(filteredMessages);
  }

  // Get conversation length in tokens (approximate)
  getApproximateTokenCount() {
    // Simple approximation: ~4 characters per token
    const totalChars = this.messages.reduce((sum, msg) =>
      sum + msg.content.length + msg.role.length + 20, 0); // +20 for formatting
    return Math.ceil(totalChars / 4);
  }

  // Truncate conversation to fit within token limit
  truncateToTokenLimit(maxTokens) {
    let currentTokens = 0;
    const truncatedMessages = [];

    // Always include system and developer messages
    const systemMessages = this.getSystemMessages();
    const developerMessages = this.getDeveloperMessages();

    for (const msg of [...systemMessages, ...developerMessages]) {
      const msgTokens = Math.ceil((msg.content.length + msg.role.length + 20) / 4);
      if (currentTokens + msgTokens <= maxTokens) {
        truncatedMessages.push(msg);
        currentTokens += msgTokens;
      }
    }

    // Add user/assistant messages in reverse order (most recent first)
    const conversationMessages = this.messages.filter(msg =>
      !msg.isSystem() && !msg.isDeveloper()
    ).reverse();

    for (const msg of conversationMessages) {
      const msgTokens = Math.ceil((msg.content.length + msg.role.length + 20) / 4);
      if (currentTokens + msgTokens <= maxTokens) {
        truncatedMessages.unshift(msg); // Add to beginning to maintain order
        currentTokens += msgTokens;
      } else {
        break;
      }
    }

    return new Conversation(truncatedMessages);
  }

  // Export/import
  toJSON() {
    return {
      messages: this.messages.map(msg => msg.toJSON()),
      metadata: this.metadata
    };
  }

  static fromJSON(json) {
    const conversation = new Conversation();
    conversation.messages = json.messages.map(msgJson => Message.fromJSON(msgJson));
    conversation.metadata = json.metadata || {};
    return conversation;
  }

  // Clone conversation
  clone() {
    return new Conversation(this.messages.map(msg => msg.clone()));
  }

  // Statistics
  getStats() {
    const roleCount = {};
    let totalLength = 0;

    for (const message of this.messages) {
      roleCount[message.role] = (roleCount[message.role] || 0) + 1;
      totalLength += message.content.length;
    }

    return {
      messageCount: this.messages.length,
      roleDistribution: roleCount,
      averageMessageLength: Math.round(totalLength / this.messages.length),
      totalLength,
      approximateTokens: this.getApproximateTokenCount()
    };
  }

  toString() {
    return `Conversation(${this.messages.length} messages, ~${this.getApproximateTokenCount()} tokens)`;
  }
}