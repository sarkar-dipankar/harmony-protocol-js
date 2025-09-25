/**
 * Harmony Encoding - Core encoding/decoding functionality
 */
import { get_encoding, Tiktoken } from 'tiktoken';
import {
  Role,
  Channel,
  HARMONY_TOKENS,
  SPECIAL_TOKENS,
  RenderOptions,
  ParsedMessage,
  HarmonyError,
  ParseError,
  RenderError,
  ReasoningEffort
} from './types.js';
import { Message } from './message.js';
import { Conversation } from './conversation.js';

export class HarmonyEncoding {
  private tokenizer: Tiktoken;
  private readonly name: string;
  private readonly maxContextTokens: number;
  private readonly maxMessageTokens: number;

  constructor(encodingName: string = 'o200k_base') {
    this.name = encodingName;
    this.tokenizer = get_encoding(encodingName as any);
    this.maxContextTokens = 1048576; // 1M tokens
    this.maxMessageTokens = 524288; // 512K tokens
  }

  /**
   * Get the encoding name
   */
  getName(): string {
    return this.name;
  }

  /**
   * Get the tokenizer name
   */
  getTokenizerName(): string {
    return this.tokenizer.name || 'unknown';
  }

  /**
   * Get max message tokens
   */
  getMaxMessageTokens(): number {
    return this.maxMessageTokens;
  }

  /**
   * Get max context tokens
   */
  getMaxContextTokens(): number {
    return this.maxContextTokens;
  }

  /**
   * Render a conversation to tokens
   */
  renderConversation(conversation: Conversation, options?: RenderOptions): number[] {
    const tokens: number[] = [];

    // Validate conversation
    const validation = conversation.validate();
    if (!validation.isValid) {
      throw new RenderError(`Invalid conversation: ${validation.errors.join(', ')}`);
    }

    // Render each message
    for (const message of conversation.messages) {
      tokens.push(...this.renderMessage(message, options));
    }

    return tokens;
  }

  /**
   * Render a conversation for completion by adding assistant start token
   */
  renderConversationForCompletion(
    conversation: Conversation,
    role: Role,
    options?: RenderOptions
  ): number[] {
    const tokens = this.renderConversation(conversation, options);

    // Add start token for the completing role
    tokens.push(SPECIAL_TOKENS.START);
    tokens.push(...Array.from(this.tokenizer.encode(role)));
    tokens.push(SPECIAL_TOKENS.MESSAGE);

    return tokens;
  }

  /**
   * Render a conversation for training by adding return token
   */
  renderConversationForTraining(conversation: Conversation, options?: RenderOptions): number[] {
    const tokens = this.renderConversation(conversation, options);
    tokens.push(SPECIAL_TOKENS.RETURN);
    return tokens;
  }

  /**
   * Render a single message to tokens
   */
  renderMessage(message: Message, options?: RenderOptions): number[] {
    const tokens: number[] = [];

    // Start token
    tokens.push(SPECIAL_TOKENS.START);

    // Role
    tokens.push(...Array.from(this.tokenizer.encode(message.role)));

    // Channel (if present)
    if (message.channel) {
      tokens.push(SPECIAL_TOKENS.CHANNEL);
      tokens.push(...Array.from(this.tokenizer.encode(message.channel)));
    }

    // Message content start
    tokens.push(SPECIAL_TOKENS.MESSAGE);

    // Content
    const contentText = message.getTextContent();
    tokens.push(...Array.from(this.tokenizer.encode(contentText)));

    // End token
    tokens.push(SPECIAL_TOKENS.END);

    return tokens;
  }

  /**
   * Parse messages from completion tokens
   */
  parseMessagesFromCompletionTokens(
    tokens: number[],
    expectedRole?: Role
  ): Message[] {
    const decoded = this.tokenizer.decode(new Uint32Array(tokens));
    const text = new TextDecoder().decode(decoded);
    return this.parseMessagesFromText(text, expectedRole);
  }

  /**
   * Parse messages from text using harmony format
   */
  parseMessagesFromText(text: string, expectedRole?: Role): Message[] {
    const messages: Message[] = [];

    // Split by start tokens
    const parts = text.split(HARMONY_TOKENS.START);

    for (const part of parts) {
      if (!part.trim()) continue;

      try {
        const message = this.parseMessagePart(part, expectedRole);
        if (message) {
          messages.push(message);
        }
      } catch (error) {
        // Continue parsing even if one message fails
        console.warn('Failed to parse message part:', error);
      }
    }

    return messages;
  }

  /**
   * Parse a single message part
   */
  private parseMessagePart(part: string, expectedRole?: Role): Message | null {
    // Extract role
    const messageIndex = part.indexOf(HARMONY_TOKENS.MESSAGE);
    if (messageIndex === -1) return null;

    const headerPart = part.substring(0, messageIndex);
    const contentPart = part.substring(messageIndex + HARMONY_TOKENS.MESSAGE.length);

    // Parse role
    const roleMatch = headerPart.match(/^([^<]+)/);
    if (!roleMatch) return null;

    const roleStr = roleMatch[1].trim();
    let role: Role;

    try {
      role = this.parseRole(roleStr);
    } catch {
      if (expectedRole) {
        role = expectedRole;
      } else {
        return null;
      }
    }

    // Parse channel (if present)
    let channel: Channel | undefined;
    const channelMatch = headerPart.match(new RegExp(`${HARMONY_TOKENS.CHANNEL}([^<]+)`));
    if (channelMatch) {
      try {
        channel = this.parseChannel(channelMatch[1].trim());
      } catch {
        // Channel parsing failed, continue without channel
      }
    }

    // Extract content (remove end token if present)
    let content = contentPart;
    const endIndex = content.lastIndexOf(HARMONY_TOKENS.END);
    if (endIndex !== -1) {
      content = content.substring(0, endIndex);
    }

    const message = new Message({ role, content: content.trim() });
    if (channel) {
      message.withChannel(channel);
    }

    return message;
  }

  /**
   * Parse a role string
   */
  private parseRole(roleStr: string): Role {
    const normalizedRole = roleStr.toLowerCase();

    switch (normalizedRole) {
      case 'system': return Role.SYSTEM;
      case 'developer': return Role.DEVELOPER;
      case 'user': return Role.USER;
      case 'assistant': return Role.ASSISTANT;
      case 'tool': return Role.TOOL;
      default:
        throw new ParseError(`Unknown role: ${roleStr}`);
    }
  }

  /**
   * Parse a channel string
   */
  private parseChannel(channelStr: string): Channel {
    const normalizedChannel = channelStr.toLowerCase();

    switch (normalizedChannel) {
      case 'final': return Channel.FINAL;
      case 'analysis': return Channel.ANALYSIS;
      case 'commentary': return Channel.COMMENTARY;
      default:
        throw new ParseError(`Unknown channel: ${channelStr}`);
    }
  }

  /**
   * Count tokens in text
   */
  countTokens(text: string): number {
    return this.tokenizer.encode(text).length;
  }

  /**
   * Encode text to tokens
   */
  encode(text: string): number[] {
    return Array.from(this.tokenizer.encode(text));
  }

  /**
   * Decode tokens to text
   */
  decode(tokens: number[]): string {
    const decoded = this.tokenizer.decode(new Uint32Array(tokens));
    return new TextDecoder().decode(decoded);
  }

  /**
   * Get special token ID
   */
  getSpecialToken(tokenName: keyof typeof SPECIAL_TOKENS): number {
    return SPECIAL_TOKENS[tokenName];
  }

  /**
   * Check if analysis should be dropped when final is present
   */
  private shouldDropAnalysis(messages: Message[], options?: RenderOptions): boolean {
    if (options?.drop_analysis_when_final_present === false) {
      return false;
    }

    const hasFinal = messages.some(msg => msg.channel === Channel.FINAL);
    const hasAnalysis = messages.some(msg => msg.channel === Channel.ANALYSIS);

    return hasFinal && hasAnalysis;
  }

  /**
   * Filter messages based on options
   */
  private filterMessages(messages: Message[], options?: RenderOptions): Message[] {
    let filtered = [...messages];

    // Drop analysis when final is present (if enabled)
    if (this.shouldDropAnalysis(filtered, options)) {
      filtered = filtered.filter(msg => msg.channel !== Channel.ANALYSIS);
    }

    return filtered;
  }

  /**
   * Dispose of the tokenizer resources
   */
  dispose(): void {
    this.tokenizer.free();
  }
}

/**
 * Load a harmony encoding by name
 */
export function loadHarmonyEncoding(encodingName: string = 'o200k_base'): HarmonyEncoding {
  return new HarmonyEncoding(encodingName);
}

/**
 * Default harmony encoding
 */
export const DEFAULT_HARMONY_ENCODING = loadHarmonyEncoding();