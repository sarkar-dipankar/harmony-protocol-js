# Harmony Protocol API Reference

Complete TypeScript API documentation for `@harmony-protocol/core`.

## Table of Contents

- [Core Classes](#core-classes)
- [Rendering System](#rendering-system)
- [Tool System](#tool-system)
- [Factory Functions](#factory-functions)
- [Type Definitions](#type-definitions)
- [Enums](#enums)
- [Constants](#constants)
- [Error Classes](#error-classes)

## Core Classes

### Message

Represents an individual conversation message with role, content, and metadata.

```typescript
class Message {
  public role: Role;
  public content: Content;
  public author?: Author;
  public channel?: Channel;
  public recipient?: string;

  constructor(data: MessageData);
}
```

**Properties:**
- `role: Role` - Message role (system, user, assistant, etc.)
- `content: Content` - Message content (string, tool calls, etc.)
- `author?: Author` - Optional message author information
- `channel?: Channel` - Optional channel for assistant messages
- `recipient?: string` - Optional recipient identifier

#### Static Methods

**`Message.system(content: SystemContent | string): Message`**
- Creates a system message with configuration or plain text
- **Parameters**: `content` - System content configuration or string
- **Returns**: New Message instance with Role.SYSTEM
- **Example**: `Message.system('You are a helpful assistant')`

**`Message.user(content: string): Message`**
- Creates a user message with text content
- **Parameters**: `content` - User's message text
- **Returns**: New Message instance with Role.USER
- **Example**: `Message.user('What is the weather today?')`

**`Message.assistant(content: string): Message`**
- Creates an assistant message with text content
- **Parameters**: `content` - Assistant's response text
- **Returns**: New Message instance with Role.ASSISTANT
- **Example**: `Message.assistant('I can help you with that')`

**`Message.developer(content: string): Message`**
- Creates a developer message with instructions
- **Parameters**: `content` - Developer instruction text
- **Returns**: New Message instance with Role.DEVELOPER
- **Example**: `Message.developer('Use structured output format')`

**`Message.tool(content: string, toolCallId?: string): Message`**
- Creates a tool result message
- **Parameters**:
  - `content` - Tool execution result
  - `toolCallId` - Optional tool call identifier
- **Returns**: New Message instance with Role.TOOL
- **Example**: `Message.tool('{"result": 42}', 'calc_001')`

**`Message.fromRoleAndContent(role: Role, content: Content): Message`**
- Generic message creation with any role
- **Parameters**:
  - `role` - Message role
  - `content` - Message content
- **Returns**: New Message instance
- **Example**: `Message.fromRoleAndContent(Role.USER, 'Hello')`

#### Instance Methods

- `withChannel(channel: Channel): Message` - Set message channel
- `withAuthor(author: Author): Message` - Set message author
- `withRecipient(recipient: string): Message` - Set message recipient
- `getTextContent(): string` - Get text content
- `getRolePriority(): number` - Get role sorting priority
- `clone(): Message` - Create message copy
- `toJSON(): MessageData` - Serialize to JSON

### Conversation

Collection of messages with validation and utility methods.

```typescript
class Conversation {
  messages: Message[];
}
```

#### Static Methods

- `Conversation.fromMessages(messages: Message[]): Conversation` - Create from message array

#### Instance Methods

- `addMessage(message: Message): Conversation` - Add single message
- `addMessages(messages: Message[]): Conversation` - Add multiple messages
- `addSystemMessage(content: SystemContent | string): Conversation` - Add system message
- `addUserMessage(content: string): Conversation` - Add user message
- `addAssistantMessage(content: string, channel?: Channel): Conversation` - Add assistant message
- `getMessagesByRole(role: Role): Message[]` - Filter by role
- `getMessagesByChannel(channel: Channel): Message[]` - Filter by channel
- `getLastMessage(): Message | undefined` - Get last message
- `getSystemMessage(): Message | undefined` - Get system message
- `validate(): { isValid: boolean; errors: string[] }` - Validate conversation
- `getStats()` - Get conversation statistics
- `clone(): Conversation` - Create conversation copy

### HarmonyEncoding

Token encoding/decoding with special token support.

```typescript
class HarmonyEncoding {
  constructor(encodingName: string = 'o200k_base');
}
```

#### Methods

- `renderConversation(conversation: Conversation, options?: RenderOptions): number[]` - Render to tokens
- `renderConversationForCompletion(conversation: Conversation, role: Role, options?: RenderOptions): number[]` - Render for completion
- `renderConversationForTraining(conversation: Conversation, options?: RenderOptions): number[]` - Render for training
- `parseMessagesFromCompletionTokens(tokens: number[], expectedRole?: Role): Message[]` - Parse completion
- `parseMessagesFromText(text: string, expectedRole?: Role): Message[]` - Parse text
- `countTokens(text: string): number` - Count tokens
- `encode(text: string): number[]` - Encode to tokens
- `decode(tokens: number[]): string` - Decode to text
- `getName(): string` - Get encoding name
- `getTokenizerName(): string` - Get tokenizer name

### StreamableParser

Real-time parsing of streaming token responses.

```typescript
class StreamableParser {
  constructor(encoding: HarmonyEncoding, expectedRole?: Role);
}
```

#### Methods

- `process(token: number): void` - Process single token
- `processTokens(tokens: number[]): void` - Process multiple tokens
- `processText(text: string): void` - Process text directly
- `getLastContentDelta(): string | null` - Get content delta for streaming UI
- `getMessages(): ParsedMessage[]` - Get parsed messages
- `intoMessages(): Message[]` - Convert to Message objects
- `getStats()` - Get parsing statistics
- `reset(): void` - Reset parser state

## Rendering System

The rendering system provides comprehensive output formatting for conversations in multiple formats.

### HarmonyRenderer

Main renderer class for flexible output formatting.

```typescript
class HarmonyRenderer {
  constructor(options?: RenderOptions);
}
```

#### Constructor Options

```typescript
interface RenderOptions {
  showChannels?: boolean;              // Show channel labels (default: true)
  showRoles?: boolean;                 // Show role labels (default: true)
  channelLabels?: Record<string, string>; // Custom channel labels
  roleLabels?: Record<string, string>;    // Custom role labels
  maxContentLength?: number;           // Truncate content length
  truncationSuffix?: string;           // Suffix for truncated content
  includeTimestamps?: boolean;         // Add timestamps to messages
}
```

#### Methods

**`renderConversation(conversation: Conversation): RenderedOutput`**
- Renders conversation in all available formats
- **Parameters**: `conversation` - Conversation to render
- **Returns**: `RenderedOutput` with text, markdown, html, and structured data
- **Example**:
```typescript
const renderer = new HarmonyRenderer();
const output = renderer.renderConversation(conversation);
console.log(output.text);      // Plain text
console.log(output.markdown);  // Markdown format
console.log(output.html);      // HTML format
```

**`renderByChannel(conversation: Conversation): Record<string, ChannelOutput>`**
- Renders conversation organized by channels
- **Parameters**: `conversation` - Conversation to render
- **Returns**: Object mapping channel names to channel outputs
- **Example**:
```typescript
const channelOutputs = renderer.renderByChannel(conversation);
console.log(channelOutputs.final.combinedContent);
```

**`renderDiff(oldConv: Conversation, newConv: Conversation): ConversationDiff`**
- Compares two conversations and shows differences
- **Parameters**:
  - `oldConv` - Original conversation
  - `newConv` - Updated conversation
- **Returns**: Diff object with added, modified, and unchanged messages

**`renderSummary(conversation: Conversation): ConversationSummary`**
- Generates detailed conversation statistics and summary
- **Parameters**: `conversation` - Conversation to summarize
- **Returns**: Summary with overview, channel stats, and role distribution

### StreamingRenderer

Specialized renderer for real-time streaming interfaces.

```typescript
class StreamingRenderer {
  constructor(options?: RenderOptions);
}
```

#### Methods

**`renderIncremental(conversation: Conversation): StreamingRenderResult`**
- Renders incremental updates for streaming UIs
- **Parameters**: `conversation` - Updated conversation state
- **Returns**: Result with change detection and new content
- **Example**:
```typescript
const streamRenderer = new StreamingRenderer();
const result = streamRenderer.renderIncremental(newConversation);

if (result.hasChanges) {
  result.newContent.forEach(msg => updateUI(msg));
}
```

### Convenience Functions

**`renderToText(conversation: Conversation, options?: RenderOptions): string`**
- Quick plain text rendering
- **Returns**: Formatted text string

**`renderToMarkdown(conversation: Conversation, options?: RenderOptions): string`**
- Quick Markdown rendering
- **Returns**: Markdown formatted string

**`renderToHTML(conversation: Conversation, options?: RenderOptions): string`**
- Quick HTML rendering with CSS classes
- **Returns**: HTML formatted string

**`renderFinalOnly(conversation: Conversation, options?: RenderOptions): RenderedOutput`**
- Renders only user messages and final assistant responses
- **Returns**: Clean output suitable for chat interfaces

**`renderSummary(conversation: Conversation): string`**
- Quick conversation summary
- **Returns**: Brief text summary

**`renderChannel(conversation: Conversation, channel: Channel): string`**
- Renders only messages from a specific channel
- **Parameters**:
  - `conversation` - Source conversation
  - `channel` - Channel to extract
- **Returns**: Combined content from the specified channel

### Rendering Types

```typescript
interface RenderedOutput {
  text: string;              // Plain text format
  markdown: string;          // Markdown format
  html: string;             // HTML format with CSS classes
  structured: StructuredOutput; // Structured data for analysis
}

interface StructuredOutput {
  messages: RenderedMessage[];           // All rendered messages
  totalMessages: number;                 // Total message count
  totalChannels: number;                 // Number of channels used
  roles: Record<string, RenderedMessage[]>;    // Messages by role
  channels: Record<string, RenderedMessage[]>; // Messages by channel
}

interface RenderedMessage {
  role: string;              // Message role
  channel?: string;          // Message channel (if any)
  content: string;           // Rendered content
  originalLength: number;    // Original content length
  truncated: boolean;        // Whether content was truncated
}

interface ChannelOutput {
  messageCount: number;      // Number of messages in channel
  combinedContent: string;   // All channel content combined
  messages: RenderedMessage[]; // Individual messages
}

interface StreamingRenderResult {
  hasChanges: boolean;       // Whether conversation changed
  newContent: RenderedMessage[]; // New messages since last call
  fullOutput: RenderedOutput;    // Complete rendered output
}

interface ConversationDiff {
  added: RenderedMessage[];     // Newly added messages
  modified: RenderedMessage[];  // Modified messages
  unchanged: RenderedMessage[]; // Unchanged messages
}

interface ConversationSummary {
  overview: string;          // General conversation overview
  channelSummary: string;    // Channel usage statistics
  roleSummary: string;       // Role distribution summary
}
```

## Tool System

### Tool Creation Functions

- `createToolDescription(name: string, description: string, parameters?: object): ToolDescription` - Create tool
- `createToolNamespace(namespace: string, description?: string, tools: ToolDescription[]): ToolNamespaceConfig` - Create namespace
- `createBrowserToolNamespace(): ToolNamespaceConfig` - Browser tools
- `createPythonToolNamespace(): ToolNamespaceConfig` - Python tools
- `createCommonFunctionTools(): ToolDescription[]` - Common utility tools

### System Content Builder

```typescript
class SystemContentBuilder {
  withIdentity(identity: string): SystemContentBuilder;
  withRequiredChannels(channels: string[]): SystemContentBuilder;
  withReasoningEffort(effort: 'low' | 'medium' | 'high'): SystemContentBuilder;
  withBrowserTool(): SystemContentBuilder;
  withPythonTool(): SystemContentBuilder;
  withTools(toolNamespace: ToolNamespaceConfig): SystemContentBuilder;
  withFunctionTools(tools: ToolDescription[], namespace?: string): SystemContentBuilder;
  build(): SystemContent;
}
```

### Tool Call Builder

```typescript
class ToolCallBuilder {
  addCall(id: string, name: string, args: object): ToolCallBuilder;
  addCalculation(id: string, expression: string): ToolCallBuilder;
  addSearch(id: string, query: string, maxResults?: number): ToolCallBuilder;
  addPythonExecution(id: string, code: string, timeout?: number): ToolCallBuilder;
  build(): ToolCall[];
}
```

## Types and Enums

### Role Enum

```typescript
enum Role {
  SYSTEM = 'system',
  DEVELOPER = 'developer',
  USER = 'user',
  ASSISTANT = 'assistant',
  TOOL = 'tool'
}
```

### Channel Enum

```typescript
enum Channel {
  FINAL = 'final',
  ANALYSIS = 'analysis',
  COMMENTARY = 'commentary'
}
```

### ReasoningEffort Enum

```typescript
enum ReasoningEffort {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high'
}
```

### Content Types

```typescript
interface TextContent {
  type: 'text';
  text: string;
}

interface ToolCallContent {
  type: 'tool_call';
  tool_calls: ToolCall[];
}

interface ToolResultContent {
  type: 'tool_result';
  tool_call_id: string;
  result: any;
  error?: string;
}

type Content = TextContent | ToolCallContent | ToolResultContent | string;
```

### System Content

```typescript
interface SystemContent {
  identity?: string;
  required_channels?: Channel[];
  reasoning_effort?: ReasoningEffort;
  tools?: ToolNamespaceConfig[];
  browser_tool?: boolean;
  python_tool?: boolean;
}
```

### Tool Interfaces

```typescript
interface ToolDescription {
  name: string;
  description: string;
  parameters?: Record<string, any>;
}

interface ToolNamespaceConfig {
  namespace: string;
  description?: string;
  tools: ToolDescription[];
}
```

### Render Options

```typescript
interface RenderOptions {
  reasoning_effort?: ReasoningEffort;
  drop_analysis_when_final_present?: boolean;
  include_final_assistant_turn?: boolean;
}
```

## Constants

### Special Tokens

```typescript
const SPECIAL_TOKENS = {
  START: 200006,
  MESSAGE: 200008,
  END: 200007,
  CHANNEL: 200005,
  CALL: 200012,
  RETURN: 200002,
  CONSTRAIN: 200003
} as const;
```

### Harmony Tokens

```typescript
const HARMONY_TOKENS = {
  START: '<|start|>',
  END: '<|end|>',
  MESSAGE: '<|message|>',
  CHANNEL: '<|channel|>',
  CALL: '<|call|>',
  RETURN: '<|return|>',
  CONSTRAIN: '<|constrain|>'
} as const;
```

## Factory Functions

- `loadHarmonyEncoding(encodingName?: string): HarmonyEncoding` - Load encoding
- `createSystemContent(): SystemContentBuilder` - Create system content builder
- `createToolCalls(): ToolCallBuilder` - Create tool call builder

## Error Classes

```typescript
class HarmonyError extends Error
class ParseError extends HarmonyError
class RenderError extends HarmonyError
class ValidationError extends HarmonyError
```