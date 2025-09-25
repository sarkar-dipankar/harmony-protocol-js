/**
 * Harmony Protocol for Node.js
 *
 * A complete TypeScript/JavaScript implementation of OpenAI's Harmony response format
 * for structured conversational AI interactions.
 */
export { Role, Channel, ReasoningEffort, HarmonyEncodingName, HARMONY_TOKENS, SPECIAL_TOKENS, HarmonyError, ParseError, RenderError, ValidationError } from './types.js';
export { Message } from './message.js';
export { Conversation } from './conversation.js';
export { HarmonyEncoding, loadHarmonyEncoding, DEFAULT_HARMONY_ENCODING } from './encoding.js';
export { StreamableParser } from './streaming.js';
export { createToolDescription, createToolNamespace, createBrowserToolNamespace, createPythonToolNamespace, createCommonFunctionTools, createSystemContent, SystemContentBuilder, createToolCalls, ToolCallBuilder, validateToolDescription, validateToolNamespace } from './tools.js';
export type { Content, TextContent, ToolCall, ToolCallContent, ToolResultContent, Author, SystemContent, ToolDescription, ToolNamespaceConfig, MessageData, RenderOptions, ParsedMessage, StreamingState } from './types.js';
export { get_encoding, Tiktoken } from 'tiktoken';
/**
 * Default exports for common usage patterns
 */
declare const harmonyProtocol: {
    Message: any;
    Conversation: any;
    HarmonyEncoding: any;
    StreamableParser: any;
    loadHarmonyEncoding: any;
    createSystemContent: any;
    createToolDescription: any;
    createToolNamespace: any;
    Role: any;
    Channel: any;
    ReasoningEffort: any;
    HarmonyEncodingName: any;
    HARMONY_TOKENS: any;
    SPECIAL_TOKENS: any;
};
export default harmonyProtocol;
/**
 * Version information
 */
export declare const VERSION = "0.1.0";
/**
 * Library metadata
 */
export declare const LIBRARY_INFO: {
    readonly name: "@harmony-protocol/core";
    readonly version: "0.1.0";
    readonly description: "Node.js implementation of OpenAI's Harmony response format";
    readonly author: "Dipankar Sarkar <me@dipankar.name>";
    readonly license: "Apache-2.0";
    readonly repository: "https://github.com/terraprompt/harmony-protocol-js";
};
