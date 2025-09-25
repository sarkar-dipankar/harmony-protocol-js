/**
 * HarmonyParser - Parses Harmony-formatted responses from gpt-oss models
 */
import { HarmonyTokens, Role, Channel } from './constants.js';
import { Message } from './message.js';

export class HarmonyParser {
  constructor(config = {}) {
    this.config = {
      strictMode: false,
      preserveFormatting: true,
      ...config
    };
  }

  /**
   * Parse a complete Harmony-formatted response
   * @param {string} response - The raw response from the model
   * @returns {Object} Parsed response with channels and metadata
   */
  parse(response) {
    const result = {
      channels: {},
      metadata: {
        totalLength: response.length,
        parseTime: Date.now()
      },
      raw: response
    };

    try {
      // Split response into tokens and content
      const segments = this.tokenize(response);

      // Parse each segment
      for (const segment of segments) {
        this.parseSegment(segment, result);
      }

      // Ensure we have at least a final channel
      if (Object.keys(result.channels).length === 0) {
        result.channels.final = response.trim();
      }

      result.metadata.parseTime = Date.now() - result.metadata.parseTime;
      result.success = true;

    } catch (error) {
      result.success = false;
      result.error = error.message;
      result.channels.final = response; // Fallback to treating as final output
    }

    return result;
  }

  /**
   * Tokenize the response into segments
   */
  tokenize(response) {
    const segments = [];
    let currentPos = 0;
    let currentChannel = Channel.FINAL;
    let inChannel = false;

    const tokenPattern = /<\|([^|]+)\|>/g;
    let match;

    while ((match = tokenPattern.exec(response)) !== null) {
      const tokenType = match[1];
      const tokenStart = match.index;
      const tokenEnd = tokenStart + match[0].length;

      // Add content before this token
      if (tokenStart > currentPos) {
        const content = response.substring(currentPos, tokenStart);
        if (content.trim()) {
          segments.push({
            type: 'content',
            channel: currentChannel,
            content: content,
            position: currentPos
          });
        }
      }

      // Process the token
      const tokenSegment = this.processToken(tokenType, tokenStart, response);
      if (tokenSegment) {
        segments.push(tokenSegment);
        if (tokenSegment.channel) {
          currentChannel = tokenSegment.channel;
          inChannel = true;
        }
      }

      currentPos = tokenEnd;
    }

    // Add remaining content
    if (currentPos < response.length) {
      const content = response.substring(currentPos);
      if (content.trim()) {
        segments.push({
          type: 'content',
          channel: currentChannel,
          content: content,
          position: currentPos
        });
      }
    }

    return segments;
  }

  /**
   * Process individual tokens
   */
  processToken(tokenType, position, fullResponse) {
    switch (tokenType) {
      case 'start':
        return { type: 'start', position };

      case 'end':
        return { type: 'end', position };

      case 'message':
        return { type: 'message', position };

      case 'channel':
        // Look ahead to get channel name
        const channelMatch = fullResponse.substring(position).match(/<\|channel\|>(\w+)<\|message\|>/);
        if (channelMatch) {
          return {
            type: 'channel_start',
            channel: channelMatch[1],
            position
          };
        }
        break;

      case 'reasoning':
        const reasoningMatch = fullResponse.substring(position).match(/<\|reasoning\|>(\w+)<\|message\|>/);
        if (reasoningMatch) {
          return {
            type: 'reasoning',
            level: reasoningMatch[1],
            position
          };
        }
        break;

      case 'tool_call':
        return { type: 'tool_call', position };

      case 'tool_result':
        return { type: 'tool_result', position };

      default:
        // Handle role tokens
        if (Object.values(Role).includes(tokenType)) {
          return {
            type: 'role',
            role: tokenType,
            position
          };
        }

        // Handle channel names directly
        if (Object.values(Channel).includes(tokenType)) {
          return {
            type: 'channel_start',
            channel: tokenType,
            position
          };
        }
    }

    return null;
  }

  /**
   * Parse individual segments
   */
  parseSegment(segment, result) {
    switch (segment.type) {
      case 'content':
        this.addChannelContent(result, segment.channel, segment.content);
        break;

      case 'channel_start':
        // Channel switching handled in tokenization
        break;

      case 'reasoning':
        result.metadata.reasoningLevel = segment.level;
        break;

      case 'tool_call':
        this.parseToolCall(segment, result);
        break;

      case 'tool_result':
        this.parseToolResult(segment, result);
        break;
    }
  }

  /**
   * Add content to a specific channel
   */
  addChannelContent(result, channel, content) {
    if (!result.channels[channel]) {
      result.channels[channel] = '';
    }

    // Clean up content if not preserving formatting
    if (!this.config.preserveFormatting) {
      content = content.trim();
    }

    result.channels[channel] += content;
  }

  /**
   * Parse tool calls
   */
  parseToolCall(segment, result) {
    if (!result.metadata.toolCalls) {
      result.metadata.toolCalls = [];
    }

    // This would be expanded based on actual tool call format
    result.metadata.toolCalls.push({
      type: 'tool_call',
      position: segment.position
    });
  }

  /**
   * Parse tool results
   */
  parseToolResult(segment, result) {
    if (!result.metadata.toolResults) {
      result.metadata.toolResults = [];
    }

    result.metadata.toolResults.push({
      type: 'tool_result',
      position: segment.position
    });
  }

  /**
   * Get the final user-facing response
   */
  getFinalResponse(parsedResponse) {
    return parsedResponse.channels.final ||
           parsedResponse.channels[Channel.FINAL] ||
           '';
  }

  /**
   * Get reasoning/analysis content
   */
  getAnalysis(parsedResponse) {
    return parsedResponse.channels.analysis ||
           parsedResponse.channels[Channel.ANALYSIS] ||
           '';
  }

  /**
   * Get commentary content
   */
  getCommentary(parsedResponse) {
    return parsedResponse.channels.commentary ||
           parsedResponse.channels[Channel.COMMENTARY] ||
           '';
  }

  /**
   * Convert parsed response to Message object
   */
  toMessage(parsedResponse) {
    const content = this.getFinalResponse(parsedResponse);
    const metadata = {
      channels: parsedResponse.channels,
      ...parsedResponse.metadata
    };

    return Message.assistant(content, metadata);
  }
}

/**
 * StreamingHarmonyParser - For parsing streaming responses
 */
export class StreamingHarmonyParser extends HarmonyParser {
  constructor(config = {}) {
    super(config);
    this.buffer = '';
    this.currentResult = {
      channels: {},
      metadata: {},
      partial: true
    };
  }

  /**
   * Process a chunk of streaming data
   */
  parseChunk(chunk) {
    this.buffer += chunk;

    // Try to parse complete tokens
    const segments = this.tokenize(this.buffer);

    // Update current result
    for (const segment of segments) {
      this.parseSegment(segment, this.currentResult);
    }

    return {
      ...this.currentResult,
      buffer: this.buffer
    };
  }

  /**
   * Finalize the streaming parse
   */
  finalize() {
    const finalResult = this.parse(this.buffer);
    this.reset();
    return finalResult;
  }

  /**
   * Reset the streaming parser
   */
  reset() {
    this.buffer = '';
    this.currentResult = {
      channels: {},
      metadata: {},
      partial: true
    };
  }

  /**
   * Get current state
   */
  getCurrentState() {
    return {
      ...this.currentResult,
      bufferLength: this.buffer.length
    };
  }
}