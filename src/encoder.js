/**
 * HarmonyEncoder - Encodes conversations into Harmony format for gpt-oss models
 */
import { HarmonyTokens, Role, ReasoningLevel, Channel, DEFAULT_CONFIG } from './constants.js';
import { HarmonyValidator } from './validator.js';

export class HarmonyEncoder {
  constructor(config = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.validator = new HarmonyValidator();
  }

  /**
   * Encode a conversation for completion by a gpt-oss model
   * @param {Conversation} conversation - The conversation to encode
   * @param {Object} options - Encoding options
   * @returns {string} Harmony-formatted string ready for model input
   */
  encodeConversation(conversation, options = {}) {
    const opts = { ...this.config, ...options };

    // Validate conversation
    const validation = this.validator.validateConversation(conversation);
    if (!validation.isValid) {
      throw new Error(`Invalid conversation: ${validation.errors.join(', ')}`);
    }

    let encoded = '';

    // Sort messages by role priority
    const sortedMessages = [...conversation.messages].sort((a, b) =>
      a.getRolePriority() - b.getRolePriority()
    );

    // Encode each message
    for (const message of sortedMessages) {
      encoded += this.encodeMessage(message, opts);
    }

    // Add assistant start token for completion
    encoded += this.startAssistantMessage(opts);

    return encoded;
  }

  /**
   * Encode a single message
   * @param {Message} message - The message to encode
   * @param {Object} options - Encoding options
   * @returns {string} Encoded message
   */
  encodeMessage(message, options = {}) {
    let encoded = '';

    // Start message
    encoded += `${HarmonyTokens.START}${message.role}${HarmonyTokens.MESSAGE}\n`;

    // Add role-specific content
    switch (message.role) {
      case Role.SYSTEM:
        encoded += this.encodeSystemMessage(message, options);
        break;
      case Role.DEVELOPER:
        encoded += this.encodeDeveloperMessage(message, options);
        break;
      case Role.USER:
        encoded += this.encodeUserMessage(message, options);
        break;
      case Role.ASSISTANT:
        encoded += this.encodeAssistantMessage(message, options);
        break;
      case Role.TOOL:
        encoded += this.encodeToolMessage(message, options);
        break;
      default:
        encoded += message.content;
    }

    // End message
    encoded += `\n${HarmonyTokens.END}\n\n`;

    return encoded;
  }

  /**
   * Encode system message with context and capabilities
   */
  encodeSystemMessage(message, options) {
    let content = message.content;

    // Add reasoning capability information
    if (options.reasoning && options.reasoning !== ReasoningLevel.LOW) {
      content += `\n\nReasoning Mode: ${options.reasoning}`;
      content += '\nYou have access to advanced reasoning capabilities.';
    }

    // Add channel information
    if (options.channels && options.channels.length > 1) {
      content += `\n\nValid Output Channels: ${options.channels.join(', ')}`;
      content += '\n- final: User-facing response';
      content += '\n- analysis: Internal reasoning and chain-of-thought';
      content += '\n- commentary: Tool usage and metadata';
    }

    // Add knowledge cutoff
    if (message.metadata.knowledgeCutoff) {
      content += `\n\nKnowledge cutoff: ${message.metadata.knowledgeCutoff}`;
    }

    return content;
  }

  /**
   * Encode developer message with instructions and tools
   */
  encodeDeveloperMessage(message, options) {
    let content = message.content;

    // Add tool definitions
    if (message.metadata.tools && message.metadata.tools.length > 0) {
      content += '\n\nAvailable tools:';
      for (const tool of message.metadata.tools) {
        content += `\n- ${tool.name}: ${tool.description}`;
        if (tool.parameters) {
          content += `\n  Parameters: ${JSON.stringify(tool.parameters)}`;
        }
      }
    }

    // Add structured output instructions
    if (options.channels && options.channels.length > 1) {
      content += '\n\nOutput Structure:';
      content += '\nUse multiple channels to organize your response:';

      if (options.channels.includes(Channel.ANALYSIS)) {
        content += '\n- Show detailed reasoning in the analysis channel';
      }
      if (options.channels.includes(Channel.COMMENTARY)) {
        content += '\n- Include tool usage and verification in commentary channel';
      }
      if (options.channels.includes(Channel.FINAL)) {
        content += '\n- Provide clean, final answer in final channel';
      }
    }

    return content;
  }

  /**
   * Encode user message
   */
  encodeUserMessage(message, options) {
    return message.content;
  }

  /**
   * Encode assistant message with channel support
   */
  encodeAssistantMessage(message, options) {
    let content = '';

    // Handle multi-channel output
    if (message.metadata.channels) {
      for (const [channel, channelContent] of Object.entries(message.metadata.channels)) {
        content += `${HarmonyTokens.CHANNEL}${channel}${HarmonyTokens.MESSAGE}\n`;
        content += channelContent;
        content += `\n${HarmonyTokens.END}\n`;
      }
    } else {
      // Single channel (final)
      content = message.content;
    }

    return content;
  }

  /**
   * Encode tool message
   */
  encodeToolMessage(message, options) {
    let content = '';

    if (message.metadata.toolCallId) {
      content += `${HarmonyTokens.TOOL_RESULT}${message.metadata.toolCallId}${HarmonyTokens.MESSAGE}\n`;
    }

    content += message.content;

    return content;
  }

  /**
   * Start assistant message for completion
   */
  startAssistantMessage(options) {
    let start = `${HarmonyTokens.START}${Role.ASSISTANT}${HarmonyTokens.MESSAGE}\n`;

    // Add reasoning instruction if high reasoning is requested
    if (options.reasoning === ReasoningLevel.HIGH) {
      start += `${HarmonyTokens.REASONING}high${HarmonyTokens.MESSAGE}\n`;
    }

    return start;
  }

  /**
   * Encode for streaming (progressive generation)
   */
  encodeForStreaming(conversation, options = {}) {
    // Same as regular encoding but with streaming hints
    const opts = { ...options, streaming: true };
    return this.encodeConversation(conversation, opts);
  }

  /**
   * Estimate token count for encoded conversation
   */
  estimateTokenCount(conversation, options = {}) {
    const encoded = this.encodeConversation(conversation, options);
    // Rough approximation: 4 characters per token
    return Math.ceil(encoded.length / 4);
  }

  /**
   * Validate and encode with error handling
   */
  safeEncode(conversation, options = {}) {
    try {
      return {
        success: true,
        encoded: this.encodeConversation(conversation, options),
        tokenCount: this.estimateTokenCount(conversation, options)
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        encoded: null,
        tokenCount: 0
      };
    }
  }
}