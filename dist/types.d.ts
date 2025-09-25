/**
 * Core types for the Harmony Protocol
 */
export declare enum Role {
    SYSTEM = "system",
    DEVELOPER = "developer",
    USER = "user",
    ASSISTANT = "assistant",
    TOOL = "tool"
}
export declare enum ReasoningEffort {
    LOW = "low",
    MEDIUM = "medium",
    HIGH = "high"
}
export declare enum Channel {
    FINAL = "final",
    ANALYSIS = "analysis",
    COMMENTARY = "commentary"
}
export declare enum HarmonyEncodingName {
    HARMONY_GPT_OSS = "harmony_gpt_oss"
}
export declare const HARMONY_TOKENS: {
    readonly START: "<|start|>";
    readonly END: "<|end|>";
    readonly MESSAGE: "<|message|>";
    readonly CHANNEL: "<|channel|>";
    readonly CALL: "<|call|>";
    readonly RETURN: "<|return|>";
    readonly CONSTRAIN: "<|constrain|>";
};
export declare const SPECIAL_TOKENS: {
    readonly START: 200006;
    readonly MESSAGE: 200008;
    readonly END: 200007;
    readonly CHANNEL: 200005;
    readonly CALL: 200012;
    readonly RETURN: 200002;
    readonly CONSTRAIN: 200003;
};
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
export interface SystemContent {
    identity?: string;
    required_channels?: Channel[];
    reasoning_effort?: ReasoningEffort;
    tools?: ToolNamespaceConfig[];
    browser_tool?: boolean;
    python_tool?: boolean;
}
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
export interface MessageData {
    role: Role;
    content: Content;
    author?: Author;
    channel?: Channel;
    recipient?: string;
}
export interface RenderOptions {
    reasoning_effort?: ReasoningEffort;
    drop_analysis_when_final_present?: boolean;
    include_final_assistant_turn?: boolean;
}
export interface ParsedMessage {
    role: Role;
    content: Content;
    channel?: Channel;
    author?: Author;
    recipient?: string;
}
export interface StreamingState {
    current_message?: Partial<ParsedMessage>;
    buffer: string;
    messages: ParsedMessage[];
    in_message: boolean;
    current_role?: Role;
    current_channel?: Channel;
}
export declare class HarmonyError extends Error {
    constructor(message: string);
}
export declare class ParseError extends HarmonyError {
    constructor(message: string);
}
export declare class RenderError extends HarmonyError {
    constructor(message: string);
}
export declare class ValidationError extends HarmonyError {
    constructor(message: string);
}
