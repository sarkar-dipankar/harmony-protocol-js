/**
 * Message class for the Harmony Protocol
 */
import { Role, VALID_ROLES } from './constants.js';

export class Message {
  constructor(role, content, metadata = {}) {
    this.validateRole(role);
    this.role = role;
    this.content = content;
    this.metadata = {
      timestamp: new Date().toISOString(),
      ...metadata
    };
  }

  validateRole(role) {
    if (!VALID_ROLES.includes(role)) {
      throw new Error(`Invalid role: ${role}. Must be one of: ${VALID_ROLES.join(', ')}`);
    }
  }

  // Static factory methods for convenience
  static system(content, metadata = {}) {
    return new Message(Role.SYSTEM, content, {
      ...metadata,
      knowledgeCutoff: '2024-04-01',
      reasoningCapability: 'high',
      validChannels: ['final', 'analysis', 'commentary']
    });
  }

  static developer(content, metadata = {}) {
    return new Message(Role.DEVELOPER, content, {
      ...metadata,
      instructions: true,
      tools: metadata.tools || []
    });
  }

  static user(content, metadata = {}) {
    return new Message(Role.USER, content, metadata);
  }

  static assistant(content, metadata = {}) {
    return new Message(Role.ASSISTANT, content, {
      ...metadata,
      channels: metadata.channels || ['final']
    });
  }

  static tool(content, metadata = {}) {
    return new Message(Role.TOOL, content, {
      ...metadata,
      toolName: metadata.toolName || 'unknown',
      toolCallId: metadata.toolCallId
    });
  }

  // Helper methods
  isSystem() { return this.role === Role.SYSTEM; }
  isDeveloper() { return this.role === Role.DEVELOPER; }
  isUser() { return this.role === Role.USER; }
  isAssistant() { return this.role === Role.ASSISTANT; }
  isTool() { return this.role === Role.TOOL; }

  // Get role priority for ordering
  getRolePriority() {
    const priorities = {
      [Role.SYSTEM]: 1,
      [Role.DEVELOPER]: 2,
      [Role.USER]: 3,
      [Role.ASSISTANT]: 4,
      [Role.TOOL]: 5
    };
    return priorities[this.role] || 99;
  }

  // Serialize to JSON
  toJSON() {
    return {
      role: this.role,
      content: this.content,
      metadata: this.metadata
    };
  }

  // Create from JSON
  static fromJSON(json) {
    return new Message(json.role, json.content, json.metadata || {});
  }

  // Clone message
  clone() {
    return new Message(this.role, this.content, { ...this.metadata });
  }

  // Update content
  withContent(newContent) {
    const cloned = this.clone();
    cloned.content = newContent;
    return cloned;
  }

  // Add metadata
  withMetadata(additionalMetadata) {
    const cloned = this.clone();
    cloned.metadata = { ...cloned.metadata, ...additionalMetadata };
    return cloned;
  }

  toString() {
    return `Message(${this.role}): ${this.content.substring(0, 100)}${this.content.length > 100 ? '...' : ''}`;
  }
}