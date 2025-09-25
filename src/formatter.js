/**
 * HarmonyFormatter - Utility functions for formatting and displaying Harmony conversations
 */
import { Role, Channel } from './constants.js';

export class HarmonyFormatter {
  constructor(config = {}) {
    this.config = {
      colors: true,
      timestamps: false,
      verbose: false,
      maxContentLength: 500,
      ...config
    };
  }

  /**
   * Format a conversation for display
   */
  formatConversation(conversation, options = {}) {
    const opts = { ...this.config, ...options };
    let output = '';

    if (opts.verbose) {
      output += this.formatConversationHeader(conversation, opts);
    }

    for (let i = 0; i < conversation.messages.length; i++) {
      output += this.formatMessage(conversation.messages[i], i, opts);
      output += '\n';
    }

    if (opts.verbose) {
      output += this.formatConversationFooter(conversation, opts);
    }

    return output;
  }

  /**
   * Format conversation header
   */
  formatConversationHeader(conversation, options) {
    const stats = conversation.getStats();
    let header = '';

    header += this.colorize('┌─ Conversation Overview ─────────────────────────────────┐\n', 'header');
    header += this.colorize(`│ Messages: ${stats.messageCount.toString().padEnd(10)} `, 'header');
    header += this.colorize(`Tokens: ~${stats.approximateTokens.toString().padEnd(8)} │\n`, 'header');
    header += this.colorize(`│ Roles: ${Object.keys(stats.roleDistribution).join(', ').padEnd(15)} `, 'header');
    header += this.colorize(`Length: ${stats.totalLength.toString().padEnd(8)} │\n`, 'header');
    header += this.colorize('└─────────────────────────────────────────────────────────┘\n\n', 'header');

    return header;
  }

  /**
   * Format conversation footer
   */
  formatConversationFooter(conversation, options) {
    const validation = conversation.validate();
    let footer = '\n';

    footer += this.colorize('┌─ Validation Status ─────────────────────────────────────┐\n', 'footer');

    if (validation.isValid) {
      footer += this.colorize('│ ✓ Conversation is valid                                  │\n', 'success');
    } else {
      footer += this.colorize('│ ✗ Validation errors found:                               │\n', 'error');
      for (const error of validation.errors.slice(0, 3)) {
        const truncated = error.length > 45 ? error.substring(0, 42) + '...' : error;
        footer += this.colorize(`│   ${truncated.padEnd(50)} │\n`, 'error');
      }
      if (validation.errors.length > 3) {
        footer += this.colorize(`│   ... and ${validation.errors.length - 3} more errors.${' '.repeat(20)} │\n`, 'error');
      }
    }

    footer += this.colorize('└─────────────────────────────────────────────────────────┘\n', 'footer');

    return footer;
  }

  /**
   * Format a single message
   */
  formatMessage(message, index = -1, options = {}) {
    const opts = { ...this.config, ...options };
    let output = '';

    // Message header
    const roleColor = this.getRoleColor(message.role);
    const indexStr = index >= 0 ? `[${index}]` : '';
    const timestampStr = opts.timestamps && message.metadata.timestamp
      ? ` ${new Date(message.metadata.timestamp).toLocaleTimeString()}`
      : '';

    output += this.colorize(`${indexStr} ${message.role.toUpperCase()}${timestampStr}`, roleColor);

    // Channel information for assistant messages
    if (message.role === Role.ASSISTANT && message.metadata.channels) {
      const channels = Object.keys(message.metadata.channels);
      output += this.colorize(` [${channels.join(', ')}]`, 'channel');
    }

    output += '\n';

    // Message content
    const content = this.formatContent(message.content, opts);
    output += this.indentContent(content, '  ');

    // Multi-channel content for assistant messages
    if (message.role === Role.ASSISTANT && message.metadata.channels) {
      for (const [channel, channelContent] of Object.entries(message.metadata.channels)) {
        if (channel !== 'final' && channelContent.trim()) {
          output += '\n';
          output += this.colorize(`  ${channel.toUpperCase()}:`, 'channel');
          output += '\n';
          const formattedChannelContent = this.formatContent(channelContent, opts);
          output += this.indentContent(formattedChannelContent, '    ');
        }
      }
    }

    // Metadata (if verbose)
    if (opts.verbose && Object.keys(message.metadata).length > 1) {
      output += '\n';
      output += this.formatMetadata(message.metadata, opts);
    }

    return output;
  }

  /**
   * Format message content
   */
  formatContent(content, options) {
    if (!content) return '';

    let formatted = content;

    // Truncate if too long
    if (options.maxContentLength && formatted.length > options.maxContentLength) {
      formatted = formatted.substring(0, options.maxContentLength) + '...';
    }

    // Add syntax highlighting for code blocks
    formatted = this.highlightCodeBlocks(formatted, options);

    return formatted;
  }

  /**
   * Highlight code blocks
   */
  highlightCodeBlocks(content, options) {
    if (!options.colors) return content;

    // Simple code block highlighting
    return content.replace(/```([^`]+)```/g, (match, code) => {
      return this.colorize('```', 'code') + this.colorize(code, 'code') + this.colorize('```', 'code');
    });
  }

  /**
   * Format metadata
   */
  formatMetadata(metadata, options) {
    let output = this.colorize('  Metadata:', 'metadata') + '\n';

    for (const [key, value] of Object.entries(metadata)) {
      if (key === 'timestamp' || key === 'channels') continue; // Already displayed

      const valueStr = typeof value === 'object'
        ? JSON.stringify(value, null, 2)
        : String(value);

      output += this.colorize(`    ${key}: `, 'metadata');
      output += this.indentContent(valueStr, '      ');
      output += '\n';
    }

    return output;
  }

  /**
   * Indent content
   */
  indentContent(content, indent) {
    return content.split('\n').map(line => indent + line).join('\n');
  }

  /**
   * Get color for role
   */
  getRoleColor(role) {
    const colors = {
      [Role.SYSTEM]: 'system',
      [Role.DEVELOPER]: 'developer',
      [Role.USER]: 'user',
      [Role.ASSISTANT]: 'assistant',
      [Role.TOOL]: 'tool'
    };
    return colors[role] || 'default';
  }

  /**
   * Apply colors (basic implementation)
   */
  colorize(text, colorType) {
    if (!this.config.colors) return text;

    const colors = {
      header: '\x1b[1;36m',     // Bright cyan
      footer: '\x1b[1;35m',     // Bright magenta
      system: '\x1b[1;34m',     // Bright blue
      developer: '\x1b[1;33m',  // Bright yellow
      user: '\x1b[1;32m',       // Bright green
      assistant: '\x1b[1;31m',  // Bright red
      tool: '\x1b[1;37m',       // Bright white
      channel: '\x1b[36m',      // Cyan
      metadata: '\x1b[90m',     // Dark gray
      code: '\x1b[43;30m',      // Yellow background, black text
      success: '\x1b[32m',      // Green
      error: '\x1b[31m',        // Red
      default: '\x1b[0m'        // Reset
    };

    const colorCode = colors[colorType] || colors.default;
    const resetCode = colors.default;

    return `${colorCode}${text}${resetCode}`;
  }

  /**
   * Format parsed response from model
   */
  formatParsedResponse(parsedResponse, options = {}) {
    const opts = { ...this.config, ...options };
    let output = '';

    if (opts.verbose) {
      output += this.colorize('┌─ Model Response ────────────────────────────────────────┐\n', 'header');
      output += this.colorize(`│ Success: ${parsedResponse.success ? '✓' : '✗'}${' '.repeat(45)} │\n`, 'header');
      output += this.colorize(`│ Channels: ${Object.keys(parsedResponse.channels).join(', ').padEnd(42)} │\n`, 'header');
      output += this.colorize('└─────────────────────────────────────────────────────────┘\n\n', 'header');
    }

    // Display channels
    for (const [channel, content] of Object.entries(parsedResponse.channels)) {
      if (content.trim()) {
        output += this.colorize(`${channel.toUpperCase()}:`, 'channel') + '\n';
        const formattedContent = this.formatContent(content, opts);
        output += this.indentContent(formattedContent, '  ') + '\n\n';
      }
    }

    // Display metadata
    if (opts.verbose && parsedResponse.metadata) {
      output += this.formatMetadata(parsedResponse.metadata, opts);
    }

    return output;
  }

  /**
   * Format for JSON output
   */
  formatAsJSON(conversation, pretty = true) {
    const data = {
      conversation: conversation.toJSON(),
      formatted_at: new Date().toISOString(),
      stats: conversation.getStats()
    };

    return pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data);
  }

  /**
   * Format for markdown output
   */
  formatAsMarkdown(conversation) {
    let output = '# Conversation\n\n';

    for (let i = 0; i < conversation.messages.length; i++) {
      const message = conversation.messages[i];

      output += `## ${message.role.charAt(0).toUpperCase() + message.role.slice(1)} Message ${i + 1}\n\n`;
      output += `${message.content}\n\n`;

      // Add channel content for assistant messages
      if (message.role === Role.ASSISTANT && message.metadata.channels) {
        for (const [channel, content] of Object.entries(message.metadata.channels)) {
          if (channel !== 'final' && content.trim()) {
            output += `### ${channel.charAt(0).toUpperCase() + channel.slice(1)} Channel\n\n`;
            output += `${content}\n\n`;
          }
        }
      }
    }

    return output;
  }
}