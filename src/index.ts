/**
 * Harmony Protocol for Node.js
 *
 * A complete TypeScript/JavaScript implementation of OpenAI's Harmony response format
 * for structured conversational AI interactions.
 */

// Core types and enums
export {
  Role,
  Channel,
  ReasoningEffort,
  HarmonyEncodingName,
  HARMONY_TOKENS,
  SPECIAL_TOKENS,
  HarmonyError,
  ParseError,
  RenderError,
  ValidationError
} from './types.js';

// Core classes
export { Message } from './message.js';
export { Conversation } from './conversation.js';

// Encoding and parsing
export { HarmonyEncoding, loadHarmonyEncoding, DEFAULT_HARMONY_ENCODING } from './encoding.js';
export { StreamableParser } from './streaming.js';

// Tool integration
export {
  createToolDescription,
  createToolNamespace,
  createBrowserToolNamespace,
  createPythonToolNamespace,
  createCommonFunctionTools,
  createSystemContent,
  SystemContentBuilder,
  createToolCalls,
  ToolCallBuilder,
  validateToolDescription,
  validateToolNamespace
} from './tools.js';

// Rendering helpers
export {
  HarmonyRenderer,
  StreamingRenderer,
  renderToText,
  renderToMarkdown,
  renderToHTML,
  renderFinalOnly,
  renderSummary,
  renderChannel
} from './renderers.js';

// Type exports for external use
export type {
  Content,
  TextContent,
  ToolCall,
  ToolCallContent,
  ToolResultContent,
  Author,
  SystemContent,
  ToolDescription,
  ToolNamespaceConfig,
  MessageData,
  ParsedMessage,
  StreamingState
} from './types.js';

// Rendering type exports
export type {
  RenderOptions,
  RenderedOutput,
  StructuredOutput,
  RenderedMessage,
  ChannelOutput
} from './renderers.js';

// Re-export tiktoken for convenience
export { get_encoding, Tiktoken } from 'tiktoken';

// Import the classes and functions for default export
import { Message } from './message.js';
import { Conversation } from './conversation.js';
import { HarmonyEncoding, loadHarmonyEncoding } from './encoding.js';
import { StreamableParser } from './streaming.js';
import { createSystemContent, createToolDescription, createToolNamespace } from './tools.js';
import {
  Role,
  Channel,
  ReasoningEffort,
  HarmonyEncodingName,
  HARMONY_TOKENS,
  SPECIAL_TOKENS
} from './types.js';

/**
 * Default exports for common usage patterns
 */
const harmonyProtocol = {
  // Core classes
  Message,
  Conversation,
  HarmonyEncoding,
  StreamableParser,

  // Factory functions
  loadHarmonyEncoding,
  createSystemContent,
  createToolDescription,
  createToolNamespace,

  // Enums
  Role,
  Channel,
  ReasoningEffort,
  HarmonyEncodingName,

  // Constants
  HARMONY_TOKENS,
  SPECIAL_TOKENS
};

export default harmonyProtocol;

/**
 * Version information
 */
export const VERSION = '0.1.0';

/**
 * Library metadata
 */
export const LIBRARY_INFO = {
  name: 'harmony-protocol-js',
  version: VERSION,
  description: 'Node.js implementation of OpenAI\'s Harmony response format',
  author: 'Dipankar Sarkar <25072+dipankar@users.noreply.github.com>',
  license: 'Apache-2.0',
  repository: 'https://github.com/terraprompt/harmony-protocol-js'
} as const;