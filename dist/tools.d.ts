/**
 * Tool integration for Harmony Protocol
 */
import { ToolDescription, ToolNamespaceConfig, SystemContent } from './types.js';
/**
 * Create a tool description
 */
export declare function createToolDescription(name: string, description: string, parameters?: Record<string, any>): ToolDescription;
/**
 * Create a tool namespace configuration
 */
export declare function createToolNamespace(namespace: string, description?: string, tools?: ToolDescription[]): ToolNamespaceConfig;
/**
 * Browser tools namespace
 */
export declare function createBrowserToolNamespace(): ToolNamespaceConfig;
/**
 * Python tools namespace
 */
export declare function createPythonToolNamespace(): ToolNamespaceConfig;
/**
 * Common function tools
 */
export declare function createCommonFunctionTools(): ToolDescription[];
/**
 * System content builder with tool support
 */
export declare class SystemContentBuilder {
    private content;
    /**
     * Set the model identity
     */
    withIdentity(identity: string): SystemContentBuilder;
    /**
     * Set required channels
     */
    withRequiredChannels(channels: string[]): SystemContentBuilder;
    /**
     * Set reasoning effort
     */
    withReasoningEffort(effort: 'low' | 'medium' | 'high'): SystemContentBuilder;
    /**
     * Enable browser tools
     */
    withBrowserTool(): SystemContentBuilder;
    /**
     * Enable Python tools
     */
    withPythonTool(): SystemContentBuilder;
    /**
     * Add a tool namespace
     */
    withTools(toolNamespace: ToolNamespaceConfig): SystemContentBuilder;
    /**
     * Add multiple tool namespaces
     */
    withToolNamespaces(toolNamespaces: ToolNamespaceConfig[]): SystemContentBuilder;
    /**
     * Add function tools with a custom namespace
     */
    withFunctionTools(tools: ToolDescription[], namespace?: string): SystemContentBuilder;
    /**
     * Add common function tools
     */
    withCommonFunctionTools(): SystemContentBuilder;
    /**
     * Build the system content
     */
    build(): SystemContent;
}
/**
 * Create a system content builder
 */
export declare function createSystemContent(): SystemContentBuilder;
/**
 * Tool call utilities
 */
export declare class ToolCallBuilder {
    private toolCalls;
    /**
     * Add a tool call
     */
    addCall(id: string, name: string, args: Record<string, any>): ToolCallBuilder;
    /**
     * Add a calculation tool call
     */
    addCalculation(id: string, expression: string): ToolCallBuilder;
    /**
     * Add a search tool call
     */
    addSearch(id: string, query: string, maxResults?: number): ToolCallBuilder;
    /**
     * Add a Python execution call
     */
    addPythonExecution(id: string, code: string, timeout?: number): ToolCallBuilder;
    /**
     * Build the tool calls
     */
    build(): Array<{
        id: string;
        name: string;
        arguments: Record<string, any>;
    }>;
}
/**
 * Create a tool call builder
 */
export declare function createToolCalls(): ToolCallBuilder;
/**
 * Validate tool description
 */
export declare function validateToolDescription(tool: ToolDescription): {
    isValid: boolean;
    errors: string[];
};
/**
 * Validate tool namespace
 */
export declare function validateToolNamespace(namespace: ToolNamespaceConfig): {
    isValid: boolean;
    errors: string[];
};
