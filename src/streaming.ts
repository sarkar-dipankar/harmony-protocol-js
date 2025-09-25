/**
 * Streaming Parser for real-time Harmony Protocol parsing
 */
import {
  Role,
  Channel,
  HARMONY_TOKENS,
  SPECIAL_TOKENS,
  ParsedMessage,
  StreamingState,
  ParseError
} from './types.js';
import { HarmonyEncoding } from './encoding.js';
import { Message } from './message.js';

export class StreamableParser {
  private encoding: HarmonyEncoding;
  private state: StreamingState;
  private expectedRole?: Role;
  private lastDelta: string = '';

  constructor(encoding: HarmonyEncoding, expectedRole?: Role) {
    this.encoding = encoding;
    this.expectedRole = expectedRole;
    this.state = {
      buffer: '',
      messages: [],
      in_message: false
    };
  }

  /**
   * Process a single token
   */
  process(token: number): void {
    // Decode the token to text
    const tokenText = this.encoding.decode([token]);
    this.state.buffer += tokenText;

    // Try to parse any complete messages
    this.parseBuffer();
  }

  /**
   * Process multiple tokens
   */
  processTokens(tokens: number[]): void {
    const text = this.encoding.decode(tokens);
    this.state.buffer += text;
    this.parseBuffer();
  }

  /**
   * Process text directly
   */
  processText(text: string): void {
    this.state.buffer += text;
    this.parseBuffer();
  }

  /**
   * Parse any complete messages from the buffer
   */
  private parseBuffer(): void {
    let buffer = this.state.buffer;

    // Look for complete message patterns
    while (true) {
      const startIndex = buffer.indexOf(HARMONY_TOKENS.START);
      if (startIndex === -1) break;

      const endIndex = buffer.indexOf(HARMONY_TOKENS.END, startIndex);
      if (endIndex === -1) break; // Incomplete message, wait for more tokens

      // Extract complete message
      const messageText = buffer.substring(startIndex, endIndex + HARMONY_TOKENS.END.length);

      try {
        const message = this.parseCompleteMessage(messageText);
        if (message) {
          this.state.messages.push(message);
        }
      } catch (error) {
        console.warn('Failed to parse streaming message:', error);
      }

      // Remove parsed message from buffer
      buffer = buffer.substring(endIndex + HARMONY_TOKENS.END.length);
    }

    // Update buffer and check for partial content
    this.state.buffer = buffer;
    this.updateDelta();
  }

  /**
   * Parse a complete message from text
   */
  private parseCompleteMessage(messageText: string): ParsedMessage | null {
    // Remove start and end tokens
    let content = messageText;
    if (content.startsWith(HARMONY_TOKENS.START)) {
      content = content.substring(HARMONY_TOKENS.START.length);
    }
    if (content.endsWith(HARMONY_TOKENS.END)) {
      content = content.substring(0, content.length - HARMONY_TOKENS.END.length);
    }

    // Split by message token
    const messageIndex = content.indexOf(HARMONY_TOKENS.MESSAGE);
    if (messageIndex === -1) return null;

    const headerPart = content.substring(0, messageIndex);
    const contentPart = content.substring(messageIndex + HARMONY_TOKENS.MESSAGE.length);

    // Parse role
    const roleMatch = headerPart.match(/^([^<]+)/);
    if (!roleMatch) return null;

    const roleStr = roleMatch[1].trim();
    let role: Role;

    try {
      role = this.parseRole(roleStr);
    } catch {
      if (this.expectedRole) {
        role = this.expectedRole;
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

    return {
      role,
      content: contentPart.trim(),
      channel
    };
  }

  /**
   * Update the content delta for streaming display
   */
  private updateDelta(): void {
    // Look for partial content in the current buffer
    const startIndex = this.state.buffer.lastIndexOf(HARMONY_TOKENS.START);
    if (startIndex === -1) {
      this.lastDelta = '';
      return;
    }

    const messageIndex = this.state.buffer.indexOf(HARMONY_TOKENS.MESSAGE, startIndex);
    if (messageIndex === -1) {
      this.lastDelta = '';
      return;
    }

    const partialContent = this.state.buffer.substring(messageIndex + HARMONY_TOKENS.MESSAGE.length);

    // Don't include end tokens in delta
    let cleanContent = partialContent;
    const endIndex = cleanContent.indexOf(HARMONY_TOKENS.END);
    if (endIndex !== -1) {
      cleanContent = cleanContent.substring(0, endIndex);
    }

    this.lastDelta = cleanContent;
  }

  /**
   * Get the last content delta (for real-time streaming display)
   */
  getLastContentDelta(): string | null {
    return this.lastDelta || null;
  }

  /**
   * Get the current parsing state
   */
  getState(): StreamingState {
    return { ...this.state };
  }

  /**
   * Get all parsed messages
   */
  getMessages(): ParsedMessage[] {
    return [...this.state.messages];
  }

  /**
   * Convert parsed messages to Message objects
   */
  intoMessages(): Message[] {
    return this.state.messages.map(parsed =>
      new Message({
        role: parsed.role,
        content: parsed.content,
        channel: parsed.channel,
        author: parsed.author,
        recipient: parsed.recipient
      })
    );
  }

  /**
   * Check if currently inside a message
   */
  isInMessage(): boolean {
    return this.state.in_message;
  }

  /**
   * Reset the parser state
   */
  reset(): void {
    this.state = {
      buffer: '',
      messages: [],
      in_message: false
    };
    this.lastDelta = '';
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
   * Get parsing statistics
   */
  getStats(): {
    totalMessages: number;
    bufferLength: number;
    isInMessage: boolean;
    lastRole?: Role;
    lastChannel?: Channel;
  } {
    const lastMessage = this.state.messages[this.state.messages.length - 1];

    return {
      totalMessages: this.state.messages.length,
      bufferLength: this.state.buffer.length,
      isInMessage: this.state.in_message,
      lastRole: lastMessage?.role,
      lastChannel: lastMessage?.channel
    };
  }

  /**
   * Dispose of resources
   */
  dispose(): void {
    this.reset();
  }
}