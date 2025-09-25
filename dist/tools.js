/**
 * Tool integration for Harmony Protocol
 */
import { Channel, ReasoningEffort } from './types.js';
/**
 * Create a tool description
 */
export function createToolDescription(name, description, parameters) {
    return {
        name,
        description,
        parameters
    };
}
/**
 * Create a tool namespace configuration
 */
export function createToolNamespace(namespace, description, tools = []) {
    return {
        namespace,
        description,
        tools
    };
}
/**
 * Browser tools namespace
 */
export function createBrowserToolNamespace() {
    return createToolNamespace('browser', 'Web browsing and content extraction tools', [
        createToolDescription('search', 'Search the web for information', {
            type: 'object',
            properties: {
                query: { type: 'string', description: 'Search query' },
                max_results: { type: 'number', description: 'Maximum number of results' }
            },
            required: ['query']
        }),
        createToolDescription('navigate', 'Navigate to a specific URL', {
            type: 'object',
            properties: {
                url: { type: 'string', description: 'URL to navigate to' }
            },
            required: ['url']
        }),
        createToolDescription('extract_content', 'Extract text content from a webpage', {
            type: 'object',
            properties: {
                url: { type: 'string', description: 'URL to extract content from' },
                selector: { type: 'string', description: 'CSS selector for specific content' }
            },
            required: ['url']
        })
    ]);
}
/**
 * Python tools namespace
 */
export function createPythonToolNamespace() {
    return createToolNamespace('python', 'Python code execution environment', [
        createToolDescription('execute', 'Execute Python code', {
            type: 'object',
            properties: {
                code: { type: 'string', description: 'Python code to execute' },
                timeout: { type: 'number', description: 'Execution timeout in seconds' }
            },
            required: ['code']
        }),
        createToolDescription('install_package', 'Install a Python package', {
            type: 'object',
            properties: {
                package: { type: 'string', description: 'Package name to install' },
                version: { type: 'string', description: 'Specific version to install' }
            },
            required: ['package']
        })
    ]);
}
/**
 * Common function tools
 */
export function createCommonFunctionTools() {
    return [
        createToolDescription('calculate', 'Perform mathematical calculations', {
            type: 'object',
            properties: {
                expression: { type: 'string', description: 'Mathematical expression to evaluate' }
            },
            required: ['expression']
        }),
        createToolDescription('date_time', 'Get current date and time information', {
            type: 'object',
            properties: {
                format: { type: 'string', description: 'Date format (ISO, locale, etc.)' },
                timezone: { type: 'string', description: 'Timezone identifier' }
            }
        }),
        createToolDescription('file_operations', 'Perform file system operations', {
            type: 'object',
            properties: {
                operation: { type: 'string', enum: ['read', 'write', 'list', 'delete'] },
                path: { type: 'string', description: 'File or directory path' },
                content: { type: 'string', description: 'Content to write (for write operation)' }
            },
            required: ['operation', 'path']
        })
    ];
}
/**
 * System content builder with tool support
 */
export class SystemContentBuilder {
    content = {};
    /**
     * Set the model identity
     */
    withIdentity(identity) {
        this.content.identity = identity;
        return this;
    }
    /**
     * Set required channels
     */
    withRequiredChannels(channels) {
        this.content.required_channels = channels.map(ch => {
            switch (ch.toLowerCase()) {
                case 'final': return Channel.FINAL;
                case 'analysis': return Channel.ANALYSIS;
                case 'commentary': return Channel.COMMENTARY;
                default: throw new Error(`Unknown channel: ${ch}`);
            }
        });
        return this;
    }
    /**
     * Set reasoning effort
     */
    withReasoningEffort(effort) {
        this.content.reasoning_effort = effort === 'low' ? ReasoningEffort.LOW :
            effort === 'medium' ? ReasoningEffort.MEDIUM :
                ReasoningEffort.HIGH;
        return this;
    }
    /**
     * Enable browser tools
     */
    withBrowserTool() {
        this.content.browser_tool = true;
        return this;
    }
    /**
     * Enable Python tools
     */
    withPythonTool() {
        this.content.python_tool = true;
        return this;
    }
    /**
     * Add a tool namespace
     */
    withTools(toolNamespace) {
        if (!this.content.tools) {
            this.content.tools = [];
        }
        this.content.tools.push(toolNamespace);
        return this;
    }
    /**
     * Add multiple tool namespaces
     */
    withToolNamespaces(toolNamespaces) {
        if (!this.content.tools) {
            this.content.tools = [];
        }
        this.content.tools.push(...toolNamespaces);
        return this;
    }
    /**
     * Add function tools with a custom namespace
     */
    withFunctionTools(tools, namespace = 'functions') {
        const functionNamespace = createToolNamespace(namespace, 'Custom function tools', tools);
        return this.withTools(functionNamespace);
    }
    /**
     * Add common function tools
     */
    withCommonFunctionTools() {
        const commonTools = createCommonFunctionTools();
        return this.withFunctionTools(commonTools, 'functions');
    }
    /**
     * Build the system content
     */
    build() {
        return { ...this.content };
    }
}
/**
 * Create a system content builder
 */
export function createSystemContent() {
    return new SystemContentBuilder();
}
/**
 * Tool call utilities
 */
export class ToolCallBuilder {
    toolCalls = [];
    /**
     * Add a tool call
     */
    addCall(id, name, args) {
        this.toolCalls.push({ id, name, arguments: args });
        return this;
    }
    /**
     * Add a calculation tool call
     */
    addCalculation(id, expression) {
        return this.addCall(id, 'calculate', { expression });
    }
    /**
     * Add a search tool call
     */
    addSearch(id, query, maxResults) {
        const args = { query };
        if (maxResults !== undefined) {
            args.max_results = maxResults;
        }
        return this.addCall(id, 'search', args);
    }
    /**
     * Add a Python execution call
     */
    addPythonExecution(id, code, timeout) {
        const args = { code };
        if (timeout !== undefined) {
            args.timeout = timeout;
        }
        return this.addCall(id, 'execute', args);
    }
    /**
     * Build the tool calls
     */
    build() {
        return [...this.toolCalls];
    }
}
/**
 * Create a tool call builder
 */
export function createToolCalls() {
    return new ToolCallBuilder();
}
/**
 * Validate tool description
 */
export function validateToolDescription(tool) {
    const errors = [];
    if (!tool.name || tool.name.trim() === '') {
        errors.push('Tool name is required');
    }
    if (!tool.description || tool.description.trim() === '') {
        errors.push('Tool description is required');
    }
    if (tool.name && !/^[a-zA-Z][a-zA-Z0-9_]*$/.test(tool.name)) {
        errors.push('Tool name must start with a letter and contain only letters, numbers, and underscores');
    }
    return {
        isValid: errors.length === 0,
        errors
    };
}
/**
 * Validate tool namespace
 */
export function validateToolNamespace(namespace) {
    const errors = [];
    if (!namespace.namespace || namespace.namespace.trim() === '') {
        errors.push('Namespace name is required');
    }
    if (namespace.namespace && !/^[a-zA-Z][a-zA-Z0-9_]*$/.test(namespace.namespace)) {
        errors.push('Namespace name must start with a letter and contain only letters, numbers, and underscores');
    }
    for (const tool of namespace.tools) {
        const toolValidation = validateToolDescription(tool);
        if (!toolValidation.isValid) {
            errors.push(...toolValidation.errors.map(err => `Tool ${tool.name}: ${err}`));
        }
    }
    return {
        isValid: errors.length === 0,
        errors
    };
}
