# Examples Documentation

This document provides detailed explanations of all examples included with the Harmony Protocol library.

## Overview

The library includes five comprehensive examples that demonstrate different aspects of the Harmony Protocol:

| Example | Focus | Complexity | Key Concepts |
|---------|--------|------------|--------------|
| [Basic Usage](#basic-usage-example) | Core functionality | ⭐ Beginner | Messages, Conversations, Encoding |
| [Streaming Parser](#streaming-parser-example) | Real-time processing | ⭐⭐ Intermediate | Streaming, Delta updates, Error handling |
| [Tool Integration](#tool-integration-example) | Tool system | ⭐⭐⭐ Advanced | Custom tools, Namespaces, System content |
| [Channel Management](#channel-management-example) | Multi-channel workflows | ⭐⭐⭐ Advanced | Channel routing, Filtering, Analysis dropping |
| [Output Rendering](#output-rendering-example) | Rendering & formatting | ⭐⭐ Intermediate | Multiple formats, Custom styling, Export capabilities |

## Basic Usage Example

**File**: `examples/basic-usage.ts`

This example introduces the fundamental concepts of the Harmony Protocol library.

### What You'll Learn

- Creating different types of messages
- Building conversations
- Loading and using encodings
- Rendering conversations to tokens
- Basic parsing operations

### Key Code Snippets

#### Creating System Content with Builder Pattern

```typescript
const systemContent = createSystemContent()
  .withIdentity('Example Assistant')
  .withRequiredChannels(['analysis', 'commentary', 'final'])
  .withReasoningEffort(ReasoningEffort.MEDIUM)
  .build();
```

**Why this matters**: The system message configuration is crucial for defining how the AI model should behave and structure its responses.

#### Rendering for Different Purposes

```typescript
// Basic rendering - all messages as-is
const tokens = encoding.renderConversation(conversation);

// For completion - adds assistant start token
const completionTokens = encoding.renderConversationForCompletion(
  conversation,
  Role.ASSISTANT
);

// For training - adds return token
const trainingTokens = encoding.renderConversationForTraining(conversation);
```

**Why this matters**: Different use cases require different token formatting. Completion format is most common for inference.

#### Conversation Validation

```typescript
const validation = conversation.validate();
if (!validation.isValid) {
  console.log('Validation errors:', validation.errors);
}
```

**Why this matters**: Validation catches common mistakes before sending to the model, saving API costs and debugging time.

### Running the Example

```bash
npm run build
npm run example:basic
```

### Expected Output

The example will show:
1. Message creation confirmation
2. Conversation building
3. Encoding loading (may fail without internet)
4. Token counts for different rendering modes
5. Token preview
6. Conversation statistics

## Streaming Parser Example

**File**: `examples/streaming-parser.ts`

Demonstrates real-time parsing of streaming responses from AI models.

### What You'll Learn

- Setting up streaming parsers
- Processing tokens in real-time
- Getting content deltas for UI updates
- Handling malformed streaming data
- Error recovery in streaming scenarios

### Key Code Snippets

#### Setting Up Streaming Parser

```typescript
const encoding = loadHarmonyEncoding('o200k_base');
const parser = new StreamableParser(encoding, Role.ASSISTANT);
```

**Why this matters**: The streaming parser maintains state across multiple token chunks, enabling real-time processing.

#### Processing Streaming Data

```typescript
for (const chunk of simulatedResponse) {
  parser.processText(chunk);

  // Get real-time delta for UI updates
  const delta = parser.getLastContentDelta();
  if (delta) {
    console.log(`📝 Content delta: "${delta}"`);
  }

  // Show parsing statistics
  const stats = parser.getStats();
  console.log(`📊 Parser state: ${stats.totalMessages} messages`);
}
```

**Why this matters**: Content deltas allow you to update UI immediately as content streams in, providing better user experience.

#### Token-by-Token Processing

```typescript
const responseTokens = encoding.encode(responseText);

for (const token of responseTokens) {
  parser.process(token);

  if (processedTokens % 10 === 0) {
    const stats = parser.getStats();
    console.log(`Token ${processedTokens}/${responseTokens.length}`);
  }
}
```

**Why this matters**: Some integrations provide tokens individually rather than as text chunks.

### Real-World Integration

```typescript
// Example with fetch streaming
async function handleOpenAIStream(response: Response) {
  const reader = response.body?.getReader();
  if (!reader) return;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = new TextDecoder().decode(value);
    parser.processText(chunk);

    const delta = parser.getLastContentDelta();
    if (delta) {
      // Update your UI immediately
      appendToChat(delta);
    }
  }

  const finalMessages = parser.intoMessages();
  finalizeChat(finalMessages);
}
```

## Tool Integration Example

**File**: `examples/tool-integration.ts`

Shows comprehensive tool integration including custom tools, built-in namespaces, and validation.

### What You'll Learn

- Creating custom tool descriptions
- Organizing tools into namespaces
- Using built-in tool namespaces
- Advanced system content configuration
- Tool validation and error handling

### Key Code Snippets

#### Custom Tool Creation

```typescript
const calculatorTool = createToolDescription(
  'calculate',
  'Performs mathematical calculations',
  {
    type: 'object',
    properties: {
      expression: { type: 'string', description: 'Mathematical expression' },
      precision: { type: 'number', description: 'Decimal places' }
    },
    required: ['expression']
  }
);
```

**Why this matters**: Well-defined tool schemas help the AI model use tools correctly and provide better error messages.

#### Multiple Tool Namespaces

```typescript
const systemContent = createSystemContent()
  .withIdentity('Advanced Assistant with Tool Access')
  .withRequiredChannels(['analysis', 'final'])
  .withBrowserTool()
  .withPythonTool()
  .withTools(customFunctionNamespace)
  .withCommonFunctionTools()
  .build();
```

**Why this matters**: Organizing tools into namespaces prevents naming conflicts and makes tool management easier.

#### Tool Call Simulation

```typescript
const toolCalls = createToolCalls()
  .addCalculation('calc_1', '(15 + 25) * 0.75')
  .addSearch('search_1', 'mathematical constant pi', 5)
  .build();
```

**Why this matters**: The builder pattern makes it easy to construct complex tool call sequences.

### Advanced Features

#### Tool Validation

```typescript
const browserNamespace = createBrowserToolNamespace();
console.log(`Browser tools: ${browserNamespace.tools.length} tools`);
browserNamespace.tools.forEach(tool => {
  console.log(`- ${tool.name}: ${tool.description}`);
});
```

#### Enterprise Tool Example

```typescript
const advancedTools = [
  createToolDescription('database_query', 'Execute SQL queries', {
    type: 'object',
    properties: {
      query: { type: 'string', description: 'SQL query to execute' },
      timeout: { type: 'number', description: 'Timeout in seconds', default: 30 }
    },
    required: ['query']
  })
];
```

## Channel Management Example

**File**: `examples/channel-management.ts`

Demonstrates advanced multi-channel workflow patterns and channel filtering.

### What You'll Learn

- Multi-channel conversation patterns
- Channel filtering and routing
- Analysis dropping behavior
- Content distribution analysis
- Advanced conversation manipulation

### Key Code Snippets

#### Multi-Channel Response Structure

```typescript
const analysisMessage = Message.assistant(
  'This requires breaking down into components: 1) Understanding principles, 2) Applications...'
).withChannel(Channel.ANALYSIS);

const commentaryMessage = Message.assistant(
  'This topic is highly relevant due to recent advances in the field.'
).withChannel(Channel.COMMENTARY);

const finalMessage = Message.assistant(
  'Quantum computing leverages quantum mechanical phenomena...'
).withChannel(Channel.FINAL);
```

**Why this matters**: Structured responses allow different consumption patterns - showing reasoning to developers, final answers to users.

#### Channel Filtering

```typescript
// Get messages by specific channel
const analysisMessages = conversation.getMessagesByChannel(Channel.ANALYSIS);
const finalMessages = conversation.getMessagesByChannel(Channel.FINAL);

// Create filtered conversation views
const finalOnlyConversation = conversation.filter(msg =>
  msg.role !== Role.ASSISTANT || msg.channel === Channel.FINAL
);
```

**Why this matters**: Different audiences need different levels of detail - end users want final answers, developers want reasoning.

#### Analysis Dropping

```typescript
// Render with analysis dropping when final is present
const droppedAnalysisTokens = encoding.renderConversation(conversation, {
  drop_analysis_when_final_present: true
});

console.log(`Token reduction: ${allChannels.length - droppedAnalysis.length}`);
```

**Why this matters**: Analysis dropping reduces token usage while preserving final answers, saving costs.

### Workflow Patterns

#### Sequential Reasoning Pattern

```typescript
// Analysis -> Commentary -> Final
const conversation = new Conversation([
  systemMessage,
  Message.user('Should I invest in quantum computing stocks?'),
  Message.assistant('Analysis requires evaluating: market maturity...').withChannel(Channel.ANALYSIS),
  Message.assistant('This is speculative investment area...').withChannel(Channel.COMMENTARY),
  Message.assistant('Consider diversified quantum ETFs...').withChannel(Channel.FINAL)
]);
```

#### Iterative Analysis Pattern

```typescript
// Multiple analysis cycles before final answer
const conversation = new Conversation([
  systemMessage,
  Message.user('How does quantum error correction work?'),
  Message.assistant('Challenge: quantum states are fragile...').withChannel(Channel.ANALYSIS),
  Message.assistant('Techniques: error correction codes...').withChannel(Channel.ANALYSIS),
  Message.assistant('Quantum error correction uses redundancy...').withChannel(Channel.FINAL)
]);
```

### Content Analysis

```typescript
// Calculate content distribution by channel
const totalContent = conversation.messages
  .filter(msg => msg.role === Role.ASSISTANT)
  .reduce((acc, msg) => acc + msg.getTextContent().length, 0);

[Channel.ANALYSIS, Channel.COMMENTARY, Channel.FINAL].forEach(channel => {
  const channelMessages = conversation.getMessagesByChannel(channel);
  const channelContent = channelMessages.reduce(
    (acc, msg) => acc + msg.getTextContent().length, 0
  );
  const percentage = ((channelContent / totalContent) * 100).toFixed(1);
  console.log(`${channel}: ${channelContent} chars (${percentage}%)`);
});
```

**Why this matters**: Understanding content distribution helps optimize token usage and response quality.

## Output Rendering Example

**File**: `examples/output-rendering.ts`

Comprehensive demonstration of the rendering system, showing how to format conversations for different output formats and use cases.

### What You'll Learn

- Multiple output format generation (Text, Markdown, HTML)
- Custom rendering configuration and styling
- Channel-specific rendering and filtering
- Streaming renderer for real-time updates
- Export capabilities for different data formats
- Performance optimization techniques

### Key Code Snippets

#### Basic Rendering Functions

```typescript
import {
  renderToText,
  renderToMarkdown,
  renderToHTML,
  renderFinalOnly,
  renderSummary
} from '@harmony-protocol/core';

// Simple output formats
const textOutput = renderToText(conversation, {
  showChannels: true,
  showRoles: true,
  maxContentLength: 200
});

const markdown = renderToMarkdown(conversation);
const html = renderToHTML(conversation);
const chatOutput = renderFinalOnly(conversation);  // Clean chat interface
const summary = renderSummary(conversation);       // Brief summary
```

**Why this matters**: Different output formats serve different purposes - text for logs, HTML for web UIs, Markdown for documentation.

#### Advanced Custom Rendering

```typescript
const renderer = new HarmonyRenderer({
  showChannels: true,
  showRoles: true,
  includeTimestamps: true,
  channelLabels: {
    analysis: '🤔 Thinking',
    commentary: '💭 Context',
    final: '💬 Answer'
  },
  roleLabels: {
    user: '👤 User',
    assistant: '🤖 Assistant'
  },
  maxContentLength: 150,
  truncationSuffix: ' [...]'
});

const output = renderer.renderConversation(conversation);
console.log(output.text);      // Formatted text
console.log(output.markdown);  // Markdown version
console.log(output.html);      // HTML with CSS classes
console.log(output.structured); // Structured data for analysis
```

**Why this matters**: Custom formatting allows you to match your application's branding and user interface requirements.

#### Channel-Specific Rendering

```typescript
// Render by individual channels
const analysisContent = renderChannel(conversation, Channel.ANALYSIS);
const finalContent = renderChannel(conversation, Channel.FINAL);

// Organize by channels
const channelOutputs = renderer.renderByChannel(conversation);

Object.entries(channelOutputs).forEach(([channel, output]) => {
  console.log(`\n=== ${channel.toUpperCase()} ===`);
  console.log(`Messages: ${output.messageCount}`);
  console.log('Content:', output.combinedContent);
});
```

**Why this matters**: Channel separation allows different processing and display patterns for internal reasoning vs user-facing content.

#### Streaming Renderer Integration

```typescript
const streamingRenderer = new StreamingRenderer({
  showChannels: false,  // Clean for chat UI
  showRoles: false
});

// Simulate incremental conversation updates
const conversations = [
  Conversation.fromMessages(allMessages.slice(0, 2)),  // Initial messages
  Conversation.fromMessages(allMessages.slice(0, 4)),  // Add responses
  Conversation.fromMessages(allMessages)               // Complete conversation
];

for (let i = 0; i < conversations.length; i++) {
  const result = streamingRenderer.renderIncremental(conversations[i]);

  if (result.hasChanges) {
    console.log(`Update ${i + 1}: ${result.newContent.length} new messages`);
    result.newContent.forEach(msg => {
      // Update UI with only new content
      appendToUI(msg.content);
    });
  }
}
```

**Why this matters**: Streaming rendering is essential for responsive chat interfaces and real-time applications.

#### Export Capabilities

```typescript
// JSON export for data persistence
const jsonExport = {
  conversation: conversation.toJSON(),
  rendered: renderer.renderConversation(conversation),
  metadata: {
    exportedAt: new Date().toISOString(),
    totalMessages: conversation.length()
  }
};

// CSV export for analytics
const structured = renderer.renderConversation(conversation).structured;
const csvHeaders = ['Role', 'Channel', 'Content', 'Length', 'Truncated'];
const csvData = structured.messages.map(msg => [
  msg.role,
  msg.channel || 'none',
  msg.content.replace(/"/g, '""'),  // Escape quotes
  msg.originalLength.toString(),
  msg.truncated.toString()
]);

console.log('CSV Export:');
console.log([csvHeaders, ...csvData].map(row =>
  row.map(cell => `"${cell}"`).join(',')
).join('\n'));
```

**Why this matters**: Export functionality enables integration with external tools, databases, and analytics platforms.

### Advanced Features Demonstrated

#### Conversation Comparison and Diffs

```typescript
const originalConversation = Conversation.fromMessages(messages.slice(0, 5));
const extendedConversation = conversation;

const diff = renderer.renderDiff(originalConversation, extendedConversation);

console.log(`Added: ${diff.added.length} messages`);
console.log(`Modified: ${diff.modified.length} messages`);
console.log(`Unchanged: ${diff.unchanged.length} messages`);

diff.added.forEach(msg => {
  console.log(`+ [${msg.role}${msg.channel ? '/' + msg.channel : ''}]: ${msg.content.substring(0, 80)}...`);
});
```

#### Performance Analysis

```typescript
const startTime = Date.now();
for (let i = 0; i < 100; i++) {
  renderer.renderConversation(conversation);
}
const renderTime = Date.now() - startTime;
console.log(`100 renders in ${renderTime}ms (${renderTime / 100}ms average)`);
```

#### Use Case-Specific Renderers

```typescript
// Chat interface renderer (final responses only)
const chatRenderer = new HarmonyRenderer({
  showChannels: false,
  showRoles: true,
  roleLabels: { user: 'You', assistant: 'AI' }
});

// Debug renderer (all channels with metadata)
const debugRenderer = new HarmonyRenderer({
  showChannels: true,
  showRoles: true,
  includeTimestamps: true,
  channelLabels: {
    analysis: 'DEBUG:Analysis',
    commentary: 'DEBUG:Commentary',
    final: 'DEBUG:Final'
  }
});

// Documentation renderer (clean Markdown)
const docRenderer = new HarmonyRenderer({
  showChannels: true,
  showRoles: false,  // Cleaner for docs
  channelLabels: {
    analysis: 'Reasoning Process',
    final: 'Answer'
  }
});
```

### Real-World Integration Patterns

#### React Component Integration

```typescript
// Example React hook for conversation rendering
function useConversationRenderer(conversation: Conversation) {
  const [renderer] = useState(() => new HarmonyRenderer({
    showChannels: false,
    showRoles: true,
    roleLabels: { user: 'You', assistant: 'AI' }
  }));

  const rendered = useMemo(() =>
    renderer.renderConversation(conversation),
    [conversation, renderer]
  );

  return rendered;
}
```

#### Express API Integration

```typescript
// API endpoint for conversation rendering
app.post('/api/render', (req, res) => {
  const conversation = Conversation.fromMessages(req.body.messages);
  const format = req.query.format || 'text';

  const renderer = new HarmonyRenderer(req.body.options || {});
  const output = renderer.renderConversation(conversation);

  switch (format) {
    case 'html':
      res.setHeader('Content-Type', 'text/html');
      res.send(output.html);
      break;
    case 'markdown':
      res.setHeader('Content-Type', 'text/markdown');
      res.send(output.markdown);
      break;
    case 'json':
      res.json(output.structured);
      break;
    default:
      res.setHeader('Content-Type', 'text/plain');
      res.send(output.text);
  }
});
```

### Running the Example

```bash
npm run build
npm run example:rendering
```

### Expected Output Sections

1. **Sample Conversation Creation** - Multi-channel conversation about quantum computing
2. **Basic Rendering Functions** - Text, summary, and final-only outputs
3. **Advanced Custom Rendering** - Custom labels and formatting options
4. **Channel-Specific Processing** - Separate analysis, commentary, and final content
5. **Markdown and HTML Generation** - Documentation-ready formats
6. **Structured Data Analysis** - Programmatic access to conversation statistics
7. **Streaming Simulation** - Real-time rendering updates
8. **Conversation Comparison** - Diff analysis between conversation states
9. **Use Case Examples** - Chat UI, debug, and documentation formats
10. **Export Demonstrations** - JSON and CSV export formats
11. **Performance Metrics** - Rendering speed benchmarks

## Running All Examples

### Prerequisites

```bash
# Install dependencies
npm install

# Build the library
npm run build
```

### Individual Examples

```bash
# Basic functionality
npm run example:basic

# Streaming processing
npm run example:streaming

# Tool integration
npm run example:tools

# Channel management
npm run example:channels

# Output rendering and formatting
npm run example:rendering
```

### Example Output Structure

Each example follows a consistent structure:

1. **Setup Phase**: Initialization and configuration
2. **Demonstration Phase**: Core functionality showcase
3. **Analysis Phase**: Statistics and insights
4. **Best Practices**: Tips and recommendations

## Integration Examples

### OpenAI Integration

```typescript
// Conceptual OpenAI integration
async function callOpenAIWithHarmony(conversation: Conversation) {
  const encoding = loadHarmonyEncoding();
  const tokens = encoding.renderConversationForCompletion(conversation, Role.ASSISTANT);

  // Convert to text for OpenAI API
  const harmonyText = encoding.decode(tokens);

  const response = await openai.completions.create({
    model: 'harmony-compatible-model',
    prompt: harmonyText,
    max_tokens: 1000
  });

  const responseTokens = encoding.encode(response.choices[0].text || '');
  return encoding.parseMessagesFromCompletionTokens(responseTokens, Role.ASSISTANT);
}
```

### Local Model Integration

```typescript
// Local inference server integration
async function callLocalHarmonyModel(conversation: Conversation) {
  const encoding = loadHarmonyEncoding();
  const harmonyText = encoding.decode(
    encoding.renderConversationForCompletion(conversation, Role.ASSISTANT)
  );

  const response = await fetch('http://localhost:8000/completion', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: harmonyText,
      max_tokens: 2000,
      temperature: 0.7
    })
  });

  const result = await response.json();
  const responseTokens = encoding.encode(result.completion);
  return encoding.parseMessagesFromCompletionTokens(responseTokens, Role.ASSISTANT);
}
```

## Troubleshooting

### Common Issues

1. **Import Errors**: Make sure you build the library first with `npm run build`
2. **Tiktoken Issues**: Some environments may have issues with tiktoken. Check Node.js version compatibility
3. **Token Encoding**: Remember that tokens are numbers, not strings. Use `decode()` to convert to text

### Debugging Tips

1. **Enable Logging**: Set `DEBUG=harmony:*` for verbose logging
2. **Validate Conversations**: Always validate conversations before encoding
3. **Check Token Counts**: Monitor token usage to avoid exceeding model limits

## Next Steps

After reviewing the examples:

1. **Try Custom Modifications**: Modify the examples to fit your use case
2. **Read API Documentation**: Dive deeper into the [API Reference](api-reference.md)
3. **Explore Integration Guides**: Check provider-specific guides in `/docs/integrations/`
4. **Build Your Application**: Use the patterns from examples in your project

## Contributing Examples

We welcome additional examples! If you have a useful pattern or integration:

1. Create a new example file in `/examples/`
2. Add documentation in this file
3. Update the npm scripts in `package.json`
4. Submit a pull request

Examples should be:
- Well-documented with inline comments
- Self-contained and runnable
- Demonstrate a specific concept or pattern
- Include error handling and best practices