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
export { HarmonyRenderer, StreamingRenderer, renderToText, renderToMarkdown, renderToHTML, renderFinalOnly, renderSummary, renderChannel } from './renderers.js';
export type { Content, TextContent, ToolCall, ToolCallContent, ToolResultContent, Author, SystemContent, ToolDescription, ToolNamespaceConfig, MessageData, ParsedMessage, StreamingState } from './types.js';
export type { RenderOptions, RenderedOutput, StructuredOutput, RenderedMessage, ChannelOutput } from './renderers.js';
export { get_encoding, Tiktoken } from 'tiktoken';
import { Message } from './message.js';
import { Conversation } from './conversation.js';
import { HarmonyEncoding, loadHarmonyEncoding } from './encoding.js';
import { StreamableParser } from './streaming.js';
import { createSystemContent, createToolDescription, createToolNamespace } from './tools.js';
import { Role, Channel, ReasoningEffort, HarmonyEncodingName } from './types.js';
/**
 * Default exports for common usage patterns
 */
declare const harmonyProtocol: {
    Message: typeof Message;
    Conversation: typeof Conversation;
    HarmonyEncoding: typeof HarmonyEncoding;
    StreamableParser: typeof StreamableParser;
    loadHarmonyEncoding: typeof loadHarmonyEncoding;
    createSystemContent: typeof createSystemContent;
    createToolDescription: typeof createToolDescription;
    createToolNamespace: typeof createToolNamespace;
    Role: typeof Role;
    Channel: typeof Channel;
    ReasoningEffort: typeof ReasoningEffort;
    HarmonyEncodingName: typeof HarmonyEncodingName;
    HARMONY_TOKENS: {
        readonly START: "<|start|>";
        readonly END: "<|end|>";
        readonly MESSAGE: "<|message|>";
        readonly CHANNEL: "<|channel|>";
        readonly CALL: "<|call|>";
        readonly RETURN: "<|return|>";
        readonly CONSTRAIN: "<|constrain|>";
    };
    SPECIAL_TOKENS: {
        readonly START: 200006;
        readonly MESSAGE: 200008;
        readonly END: 200007;
        readonly CHANNEL: 200005;
        readonly CALL: 200012;
        readonly RETURN: 200002;
        readonly CONSTRAIN: 200003;
    };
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
    readonly name: "harmony-protocol-js";
    readonly version: "0.1.0";
    readonly description: "Node.js implementation of OpenAI's Harmony response format";
    readonly author: "Dipankar Sarkar <25072+dipankar@users.noreply.github.com>";
    readonly license: "Apache-2.0";
    readonly repository: "https://github.com/terraprompt/harmony-protocol-js";
};
