/**
 * HarmonyValidator - Validates conversations and messages for Harmony format compliance
 */
import { Role, ReasoningLevel, Channel, VALID_ROLES, VALID_REASONING_LEVELS, VALID_CHANNELS } from './constants.js';

export class HarmonyValidator {
  constructor(config = {}) {
    this.config = {
      strictRoleOrdering: true,
      requireSystemMessage: true,
      maxMessageLength: 32000,
      ...config
    };
  }

  /**
   * Validate a complete conversation
   * @param {Conversation} conversation - The conversation to validate
   * @returns {Object} Validation result with errors and warnings
   */
  validateConversation(conversation) {
    const errors = [];
    const warnings = [];

    // Check if conversation exists and has messages
    if (!conversation || !conversation.messages || conversation.messages.length === 0) {
      errors.push('Conversation must contain at least one message');
      return { isValid: false, errors, warnings };
    }

    // Validate individual messages
    for (let i = 0; i < conversation.messages.length; i++) {
      const messageValidation = this.validateMessage(conversation.messages[i], i);
      errors.push(...messageValidation.errors);
      warnings.push(...messageValidation.warnings);
    }

    // Validate conversation structure
    this.validateConversationStructure(conversation, errors, warnings);

    // Validate role ordering
    if (this.config.strictRoleOrdering) {
      this.validateRoleOrdering(conversation, errors, warnings);
    }

    // Validate system message requirement
    if (this.config.requireSystemMessage) {
      this.validateSystemMessage(conversation, errors, warnings);
    }

    // Validate conversation length
    this.validateConversationLength(conversation, errors, warnings);

    return {
      isValid: errors.length === 0,
      errors: errors.filter(Boolean),
      warnings: warnings.filter(Boolean)
    };
  }

  /**
   * Validate an individual message
   */
  validateMessage(message, index = -1) {
    const errors = [];
    const warnings = [];
    const prefix = index >= 0 ? `Message ${index}: ` : '';

    // Check message structure
    if (!message) {
      errors.push(`${prefix}Message is null or undefined`);
      return { errors, warnings };
    }

    // Validate role
    if (!message.role) {
      errors.push(`${prefix}Message must have a role`);
    } else if (!VALID_ROLES.includes(message.role)) {
      errors.push(`${prefix}Invalid role '${message.role}'. Must be one of: ${VALID_ROLES.join(', ')}`);
    }

    // Validate content
    if (message.content === undefined || message.content === null) {
      errors.push(`${prefix}Message must have content`);
    } else if (typeof message.content !== 'string') {
      errors.push(`${prefix}Message content must be a string`);
    } else {
      // Check content length
      if (message.content.length === 0) {
        warnings.push(`${prefix}Message content is empty`);
      } else if (message.content.length > this.config.maxMessageLength) {
        errors.push(`${prefix}Message content exceeds maximum length of ${this.config.maxMessageLength} characters`);
      }

      // Check for potentially problematic content
      this.validateMessageContent(message, errors, warnings, prefix);
    }

    // Validate metadata
    if (message.metadata) {
      this.validateMessageMetadata(message, errors, warnings, prefix);
    }

    return { errors, warnings };
  }

  /**
   * Validate message content for potential issues
   */
  validateMessageContent(message, errors, warnings, prefix) {
    const content = message.content;

    // Check for unescaped harmony tokens
    const harmonyTokenPattern = /<\|[^|]*\|>/g;
    const matches = content.match(harmonyTokenPattern);
    if (matches) {
      warnings.push(`${prefix}Content contains harmony-like tokens that may interfere with parsing: ${matches.join(', ')}`);
    }

    // Check for very long lines
    const lines = content.split('\n');
    const longLines = lines.filter(line => line.length > 1000);
    if (longLines.length > 0) {
      warnings.push(`${prefix}Content contains ${longLines.length} very long line(s) which may affect parsing`);
    }

    // Role-specific content validation
    switch (message.role) {
      case Role.SYSTEM:
        this.validateSystemContent(content, errors, warnings, prefix);
        break;
      case Role.DEVELOPER:
        this.validateDeveloperContent(content, errors, warnings, prefix);
        break;
      case Role.USER:
        this.validateUserContent(content, errors, warnings, prefix);
        break;
      case Role.ASSISTANT:
        this.validateAssistantContent(content, errors, warnings, prefix);
        break;
      case Role.TOOL:
        this.validateToolContent(content, errors, warnings, prefix);
        break;
    }
  }

  /**
   * Validate system message content
   */
  validateSystemContent(content, errors, warnings, prefix) {
    if (content.length < 10) {
      warnings.push(`${prefix}System message is very short and may not provide sufficient context`);
    }

    // Check for common required elements
    const hasIdentity = /you are|assistant|AI/i.test(content);
    if (!hasIdentity) {
      warnings.push(`${prefix}System message should establish AI identity`);
    }
  }

  /**
   * Validate developer message content
   */
  validateDeveloperContent(content, errors, warnings, prefix) {
    // Developer messages should contain instructions
    if (content.length < 5) {
      warnings.push(`${prefix}Developer message is very short`);
    }
  }

  /**
   * Validate user message content
   */
  validateUserContent(content, errors, warnings, prefix) {
    // Basic validation for user messages
    if (content.trim().length === 0) {
      errors.push(`${prefix}User message cannot be empty`);
    }
  }

  /**
   * Validate assistant message content
   */
  validateAssistantContent(content, errors, warnings, prefix) {
    // Assistant messages should provide helpful responses
    if (content.trim().length === 0) {
      errors.push(`${prefix}Assistant message cannot be empty`);
    }
  }

  /**
   * Validate tool message content
   */
  validateToolContent(content, errors, warnings, prefix) {
    // Tool messages should contain results
    if (content.trim().length === 0) {
      warnings.push(`${prefix}Tool message is empty`);
    }
  }

  /**
   * Validate message metadata
   */
  validateMessageMetadata(message, errors, warnings, prefix) {
    const metadata = message.metadata;

    // Validate channels for assistant messages
    if (message.role === Role.ASSISTANT && metadata.channels) {
      for (const [channel, content] of Object.entries(metadata.channels)) {
        if (!VALID_CHANNELS.includes(channel)) {
          errors.push(`${prefix}Invalid channel '${channel}'. Must be one of: ${VALID_CHANNELS.join(', ')}`);
        }
        if (typeof content !== 'string') {
          errors.push(`${prefix}Channel '${channel}' content must be a string`);
        }
      }
    }

    // Validate tools for developer messages
    if (message.role === Role.DEVELOPER && metadata.tools) {
      if (!Array.isArray(metadata.tools)) {
        errors.push(`${prefix}Tools metadata must be an array`);
      } else {
        metadata.tools.forEach((tool, toolIndex) => {
          if (!tool.name) {
            errors.push(`${prefix}Tool ${toolIndex} must have a name`);
          }
          if (!tool.description) {
            warnings.push(`${prefix}Tool ${toolIndex} should have a description`);
          }
        });
      }
    }

    // Validate reasoning level
    if (metadata.reasoningLevel && !VALID_REASONING_LEVELS.includes(metadata.reasoningLevel)) {
      errors.push(`${prefix}Invalid reasoning level '${metadata.reasoningLevel}'. Must be one of: ${VALID_REASONING_LEVELS.join(', ')}`);
    }
  }

  /**
   * Validate conversation structure
   */
  validateConversationStructure(conversation, errors, warnings) {
    const messages = conversation.messages;

    // Check for alternating user/assistant pattern in main conversation
    let conversationStarted = false;
    let lastRole = null;

    for (let i = 0; i < messages.length; i++) {
      const message = messages[i];

      if (message.role === Role.USER || message.role === Role.ASSISTANT) {
        if (!conversationStarted) {
          conversationStarted = true;
          if (message.role !== Role.USER) {
            warnings.push('Conversation should typically start with a user message');
          }
        } else {
          // Check alternating pattern
          if (lastRole === message.role && lastRole !== Role.TOOL) {
            warnings.push(`Messages ${i-1} and ${i}: Consider alternating user/assistant messages for better conversation flow`);
          }
        }
        lastRole = message.role;
      }
    }

    // Check for orphaned tool messages
    for (let i = 0; i < messages.length; i++) {
      const message = messages[i];
      if (message.role === Role.TOOL) {
        // Look for associated assistant message with tool call
        const hasAssociatedCall = messages.slice(0, i).some(m =>
          m.role === Role.ASSISTANT && m.metadata.toolCalls
        );
        if (!hasAssociatedCall) {
          warnings.push(`Message ${i}: Tool message without associated tool call`);
        }
      }
    }
  }

  /**
   * Validate role ordering
   */
  validateRoleOrdering(conversation, errors, warnings) {
    const messages = conversation.messages;
    let systemPhase = true;
    let conversationPhase = false;

    for (let i = 0; i < messages.length; i++) {
      const message = messages[i];

      switch (message.role) {
        case Role.SYSTEM:
        case Role.DEVELOPER:
          if (conversationPhase) {
            errors.push(`Message ${i}: System/Developer messages should come before user/assistant conversation`);
          }
          break;

        case Role.USER:
        case Role.ASSISTANT:
          systemPhase = false;
          conversationPhase = true;
          break;

        case Role.TOOL:
          // Tool messages can appear anywhere in conversation
          if (systemPhase) {
            warnings.push(`Message ${i}: Tool message in system phase is unusual`);
          }
          break;
      }
    }
  }

  /**
   * Validate system message requirement
   */
  validateSystemMessage(conversation, errors, warnings) {
    const hasSystemMessage = conversation.messages.some(m => m.role === Role.SYSTEM);
    if (!hasSystemMessage) {
      errors.push('Conversation must contain at least one system message');
    }
  }

  /**
   * Validate conversation length
   */
  validateConversationLength(conversation, errors, warnings) {
    const tokenCount = conversation.getApproximateTokenCount();

    if (tokenCount > 100000) {
      errors.push(`Conversation is very long (~${tokenCount} tokens) and may exceed model limits`);
    } else if (tokenCount > 50000) {
      warnings.push(`Conversation is long (~${tokenCount} tokens) and may be slow to process`);
    }

    // Check message count
    if (conversation.messages.length > 1000) {
      warnings.push(`Conversation has ${conversation.messages.length} messages which may impact performance`);
    }
  }

  /**
   * Validate encoding options
   */
  validateEncodingOptions(options) {
    const errors = [];
    const warnings = [];

    if (options.reasoning && !VALID_REASONING_LEVELS.includes(options.reasoning)) {
      errors.push(`Invalid reasoning level '${options.reasoning}'. Must be one of: ${VALID_REASONING_LEVELS.join(', ')}`);
    }

    if (options.channels) {
      if (!Array.isArray(options.channels)) {
        errors.push('Channels must be an array');
      } else {
        for (const channel of options.channels) {
          if (!VALID_CHANNELS.includes(channel)) {
            errors.push(`Invalid channel '${channel}'. Must be one of: ${VALID_CHANNELS.join(', ')}`);
          }
        }
      }
    }

    if (options.maxTokens && (typeof options.maxTokens !== 'number' || options.maxTokens <= 0)) {
      errors.push('maxTokens must be a positive number');
    }

    if (options.temperature && (typeof options.temperature !== 'number' || options.temperature < 0 || options.temperature > 2)) {
      errors.push('temperature must be a number between 0 and 2');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  /**
   * Quick validation for common use cases
   */
  quickValidate(conversation) {
    if (!conversation || !conversation.messages || conversation.messages.length === 0) {
      return { isValid: false, error: 'Empty conversation' };
    }

    const hasSystemMessage = conversation.messages.some(m => m.role === Role.SYSTEM);
    if (!hasSystemMessage) {
      return { isValid: false, error: 'Missing system message' };
    }

    const hasUserMessage = conversation.messages.some(m => m.role === Role.USER);
    if (!hasUserMessage) {
      return { isValid: false, error: 'Missing user message' };
    }

    return { isValid: true };
  }
}