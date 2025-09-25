/**
 * Core types for the Harmony Protocol
 */

// Role hierarchy (ordered by priority)
export enum Role {
  SYSTEM = 'system',
  DEVELOPER = 'developer',
  USER = 'user',
  ASSISTANT = 'assistant',
  TOOL = 'tool'
}

// Reasoning effort levels
export enum ReasoningEffort {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high'
}

// Output channels
export enum Channel {
  FINAL = 'final',
  ANALYSIS = 'analysis',
  COMMENTARY = 'commentary'
}

// Harmony encoding names
export enum HarmonyEncodingName {
  HARMONY_GPT_OSS = 'harmony_gpt_oss'
}

// Harmony protocol tokens
export const HARMONY_TOKENS = {
  START: '<|start|>',
  END: '<|end|>',
  MESSAGE: '<|message|>',
  CHANNEL: '<|channel|>',
  CALL: '<|call|>',
  RETURN: '<|return|>',
  CONSTRAIN: '<|constrain|>'
} as const;

// Special token IDs (matching Rust implementation)
export const SPECIAL_TOKENS = {
  START: 200006,
  MESSAGE: 200008,
  END: 200007,
  CHANNEL: 200005,
  CALL: 200012,
  RETURN: 200002,
  CONSTRAIN: 200003
} as const;

// Content type interfaces
export interface TextContent {
  type: 'text';
  text: string;
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, any>;
}

export interface ToolCallContent {
  type: 'tool_call';
  tool_calls: ToolCall[];
}

export interface ToolResultContent {
  type: 'tool_result';
  tool_call_id: string;
  result: any;
  error?: string;
}

export type Content = TextContent | ToolCallContent | ToolResultContent | string;

export interface Author {
  role: Role;
  name?: string;
}

// System content configuration
export interface SystemContent {
  identity?: string;
  required_channels?: Channel[];
  reasoning_effort?: ReasoningEffort;
  tools?: ToolNamespaceConfig[];
  browser_tool?: boolean;
  python_tool?: boolean;
}

// Tool configuration
export interface ToolDescription {
  name: string;
  description: string;
  parameters?: Record<string, any>;
}

export interface ToolNamespaceConfig {
  namespace: string;
  description?: string;
  tools: ToolDescription[];
}

// Message interface
export interface MessageData {
  role: Role;
  content: Content;
  author?: Author;
  channel?: Channel;
  recipient?: string;
}

// Conversation configuration
export interface RenderOptions {
  reasoning_effort?: ReasoningEffort;
  drop_analysis_when_final_present?: boolean;
  include_final_assistant_turn?: boolean;
}

// Parsing results
export interface ParsedMessage {
  role: Role;
  content: Content;
  channel?: Channel;
  author?: Author;
  recipient?: string;
}

// Streaming parser state
export interface StreamingState {
  current_message?: Partial<ParsedMessage>;
  buffer: string;
  messages: ParsedMessage[];
  in_message: boolean;
  current_role?: Role;
  current_channel?: Channel;
}

// Error types
export class HarmonyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'HarmonyError';
  }
}

export class ParseError extends HarmonyError {
  constructor(message: string) {
    super(message);
    this.name = 'ParseError';
  }
}

export class RenderError extends HarmonyError {
  constructor(message: string) {
    super(message);
    this.name = 'RenderError';
  }
}

export class ValidationError extends HarmonyError {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}