# Harmony Protocol - Feature Overview

Complete guide to all features and capabilities of the Harmony Protocol Node.js library.

## Table of Contents

1. [Core Architecture](#core-architecture)
2. [Message System](#message-system)
3. [Channel System](#channel-system)
4. [Tool Integration](#tool-integration)
5. [Rendering System](#rendering-system)
6. [Streaming Support](#streaming-support)
7. [Encoding & Tokenization](#encoding--tokenization)
8. [Validation & Error Handling](#validation--error-handling)
9. [Performance Features](#performance-features)
10. [Integration Capabilities](#integration-capabilities)

## Core Architecture

### Multi-Role Conversation Model

Harmony Protocol supports five distinct message roles for comprehensive AI interactions:

```typescript
enum Role {
  SYSTEM = 'system',      // Configuration and instructions
  DEVELOPER = 'developer', // Development-specific guidance
  USER = 'user',          // End-user messages
  ASSISTANT = 'assistant', // AI model responses
  TOOL = 'tool'           // Tool execution results
}
```

**Key Benefits:**
- Clear separation of concerns between different message types
- Support for complex multi-party conversations
- Structured system configuration separate from user interaction

### Structured Content Types

Rich content support beyond simple text:

```typescript
// Text content
Message.user("What's the weather like?")

// System configuration
Message.system(createSystemContent()
  .withIdentity("Weather Assistant")
  .withRequiredChannels(['analysis', 'final'])
  .build())

// Tool calls
Message.assistant(createToolCalls()
  .addCall('weather_001', 'get_weather', { location: 'New York' })
  .build())

// Tool results
Message.tool('{"temperature": 72, "condition": "sunny"}', 'weather_001')
```

## Message System

### Factory Methods for Type Safety

Prevent common errors with role-specific factory methods:

```typescript
// Type-safe message creation
const userMsg = Message.user('Hello');           // ✅ Always Role.USER
const sysMsg = Message.system(systemContent);    // ✅ Always Role.SYSTEM
const toolMsg = Message.tool(result, callId);    // ✅ Always Role.TOOL

// vs error-prone manual construction
const msg = new Message({ role: 'usr', content: 'Hello' }); // ❌ Typo risk
```

### Fluent Message Building

Chain methods for clean message construction:

```typescript
const message = Message.assistant('Weather forecast for tomorrow')
  .withChannel(Channel.FINAL)
  .withAuthor({ name: 'WeatherBot', version: '2.1' })
  .withRecipient('user_123');
```

### Message Validation

Built-in validation prevents common mistakes:

```typescript
const conversation = Conversation.fromMessages([...messages]);
const validation = conversation.validate();

if (!validation.isValid) {
  console.error('Issues found:', validation.errors);
  // ['System message must be first', 'Missing required channels', ...]
}
```

## Channel System

### Multi-Channel AI Responses

Enable structured AI reasoning with separate channels:

```typescript
// AI can provide:
// 1. Internal analysis  (analysis channel)
// 2. Meta-commentary    (commentary channel)
// 3. User-facing answer (final channel)

const systemContent = createSystemContent()
  .withRequiredChannels(['analysis', 'commentary', 'final'])
  .withReasoningEffort('high')
  .build();
```

### Channel-Specific Processing

Extract and process different types of AI output:

```typescript
// Get reasoning process
const analysis = conversation
  .getMessagesByChannel(Channel.ANALYSIS)
  .map(msg => msg.getTextContent())
  .join('\n\n');

// Get final user-facing response
const finalResponse = conversation
  .getMessagesByChannel(Channel.FINAL)
  .pop()?.getTextContent();

// Get contextual commentary
const commentary = conversation
  .getMessagesByChannel(Channel.COMMENTARY)
  .map(msg => msg.getTextContent())
  .join('\n\n');
```

### Flexible Channel Configuration

Control which channels the AI should use:

```typescript
// Minimal configuration - final response only
const minimal = createSystemContent()
  .withRequiredChannels(['final'])
  .build();

// Full reasoning - all channels
const detailed = createSystemContent()
  .withRequiredChannels(['analysis', 'commentary', 'final'])
  .withReasoningEffort('high')
  .build();

// Custom configuration
const custom = createSystemContent()
  .withRequiredChannels(['analysis', 'final'])  // Skip commentary
  .withReasoningEffort('medium')
  .build();
```

## Tool Integration

### Built-in Tool Namespaces

Pre-configured tool collections for common use cases:

```typescript
// Browser tools - web search, page fetching
const systemWithBrowser = createSystemContent()
  .withBrowserTool()
  .build();

// Python execution tools
const systemWithPython = createSystemContent()
  .withPythonTool()
  .build();

// Common utility functions
const systemWithUtils = createSystemContent()
  .withCommonFunctionTools()  // Math, date/time, file operations
  .build();

// Combine multiple tool namespaces
const comprehensive = createSystemContent()
  .withBrowserTool()
  .withPythonTool()
  .withCommonFunctionTools()
  .build();
```

### Custom Tool Creation

Define domain-specific tools with full validation:

```typescript
// Create a custom weather tool
const weatherTool = createToolDescription(
  'get_current_weather',
  'Get current weather conditions for a location',
  {
    type: 'object',
    properties: {
      location: {
        type: 'string',
        description: 'City name or coordinates (lat,lon)'
      },
      units: {
        type: 'string',
        enum: ['celsius', 'fahrenheit', 'kelvin'],
        default: 'celsius',
        description: 'Temperature unit'
      },
      include_forecast: {
        type: 'boolean',
        default: false,
        description: 'Include 3-day forecast'
      }
    },
    required: ['location']
  }
);

// Validate tool definition
const validation = validateToolDescription(weatherTool);
if (validation.isValid) {
  console.log('Tool definition is valid');
}
```

### Tool Namespace Organization

Group related tools into logical namespaces:

```typescript
// Create a weather namespace
const weatherNamespace = createToolNamespace(
  'weather',
  'Weather information and forecasting tools',
  [
    weatherTool,
    forecastTool,
    historicalWeatherTool
  ]
);

// Create an e-commerce namespace
const ecommerceNamespace = createToolNamespace(
  'ecommerce',
  'Product catalog and order management',
  [
    searchProductsTool,
    getProductDetailsTool,
    placeOrderTool
  ]
);

// Add multiple namespaces to system
const system = createSystemContent()
  .withTools(weatherNamespace)
  .withTools(ecommerceNamespace)
  .build();
```

### Tool Call Building

Fluent API for creating tool calls in assistant messages:

```typescript
const toolCalls = createToolCalls()
  .addCall('calc_001', 'calculate', { expression: '2 + 2 * 3' })
  .addCall('search_001', 'web_search', {
    query: 'latest OpenAI releases',
    max_results: 5
  })
  .addPythonExecution('python_001', `
import numpy as np
arr = np.array([1, 2, 3, 4, 5])
print(f"Mean: {arr.mean()}")
  `)
  .build();

const assistantMsg = Message.assistant(toolCalls);
```

## Rendering System

### Multiple Output Formats

Generate conversation output in various formats for different use cases:

```typescript
const renderer = new HarmonyRenderer();
const output = renderer.renderConversation(conversation);

console.log(output.text);      // Plain text - logs, debugging
console.log(output.markdown);  // Markdown - documentation
console.log(output.html);      // HTML - web interfaces
console.log(output.structured); // JSON - programmatic analysis
```

### Customizable Rendering Options

Fine-tune output appearance and content:

```typescript
const customRenderer = new HarmonyRenderer({
  showChannels: true,           // Show channel labels
  showRoles: true,             // Show role labels
  includeTimestamps: true,     // Add timestamps
  maxContentLength: 200,       // Truncate long messages
  truncationSuffix: ' [...]',  // Custom truncation indicator
  channelLabels: {             // Custom channel names
    analysis: '🤔 Thinking',
    commentary: '💭 Context',
    final: '💬 Response'
  },
  roleLabels: {                // Custom role names
    user: '👤 You',
    assistant: '🤖 AI Assistant'
  }
});
```

### Channel-Specific Rendering

Extract and display content from specific channels:

```typescript
// Render only analysis content
const analysisContent = renderChannel(conversation, Channel.ANALYSIS);

// Render by channel for detailed processing
const channelOutputs = renderer.renderByChannel(conversation);

Object.entries(channelOutputs).forEach(([channel, output]) => {
  console.log(`\n=== ${channel.toUpperCase()} ===`);
  console.log(`Messages: ${output.messageCount}`);
  console.log('Content:', output.combinedContent);
});
```

### Use Case-Specific Rendering

Pre-configured rendering for common scenarios:

```typescript
// Clean chat interface (final responses only)
const chatOutput = renderFinalOnly(conversation, {
  showRoles: true,
  roleLabels: { user: 'You', assistant: 'Assistant' }
});

// Debug view (all channels with metadata)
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

// Documentation export
const docRenderer = new HarmonyRenderer({
  showChannels: true,
  showRoles: false,  // Cleaner for documentation
  channelLabels: {
    analysis: 'Reasoning Process',
    final: 'Answer'
  }
});
```

### Export Capabilities

Export conversations in structured formats:

```typescript
// JSON export for data persistence
const jsonExport = {
  conversation: conversation.toJSON(),
  rendered: renderer.renderConversation(conversation),
  metadata: {
    exportedAt: new Date().toISOString(),
    totalMessages: conversation.length(),
    channels: conversation.getStats().channelCounts
  }
};

// CSV export for analytics
const structured = renderer.renderConversation(conversation).structured;
const csvHeaders = ['Role', 'Channel', 'Content', 'Length', 'Truncated'];
const csvRows = structured.messages.map(msg => [
  msg.role,
  msg.channel || 'none',
  msg.content.replace(/"/g, '""'),  // Escape quotes
  msg.originalLength.toString(),
  msg.truncated.toString()
]);

const csvContent = [csvHeaders, ...csvRows]
  .map(row => row.map(cell => `"${cell}"`).join(','))
  .join('\n');
```

## Streaming Support

### Real-Time Parsing

Process streaming AI responses as they arrive:

```typescript
const parser = new StreamableParser(encoding, Role.ASSISTANT);

// Process streaming chunks
async function handleStream(stream: ReadableStream) {
  const reader = stream.getReader();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    // Process each chunk immediately
    const chunk = new TextDecoder().decode(value);
    parser.processText(chunk);

    // Get content delta for UI updates
    const delta = parser.getLastContentDelta();
    if (delta) {
      updateChatUI(delta);  // Update UI in real-time
    }
  }

  // Get complete parsed messages
  const messages = parser.intoMessages();
  finalizeConversation(messages);
}
```

### Streaming Renderer

Specialized renderer for streaming interfaces:

```typescript
const streamRenderer = new StreamingRenderer({
  showChannels: false,  // Clean for chat UI
  showRoles: false
});

function handleConversationUpdate(newConversation: Conversation) {
  const result = streamRenderer.renderIncremental(newConversation);

  if (result.hasChanges) {
    // Only update UI with new content
    result.newContent.forEach(msg => {
      appendMessageToUI(msg.content);
    });
  }

  return result.fullOutput;
}
```

### Delta Content Detection

Efficiently track content changes:

```typescript
// Parser automatically tracks content deltas
parser.processText('Hello ');
const delta1 = parser.getLastContentDelta(); // 'Hello '

parser.processText('world!');
const delta2 = parser.getLastContentDelta(); // 'world!'

// Accumulated content available anytime
const fullContent = parser.getMessages()[0]?.content;
```

## Encoding & Tokenization

### Native tiktoken Integration

Efficient token handling with OpenAI-compatible encoding:

```typescript
// Create encoding instance (reuse for performance)
const encoding = loadHarmonyEncoding('o200k_base');

// Token operations
const text = 'Hello, world!';
const tokens = encoding.encode(text);           // [15339, 11, 1917, 0]
const decoded = encoding.decode(tokens);        // 'Hello, world!'
const tokenCount = encoding.countTokens(text); // 4
```

### Harmony-Specific Token Support

Special tokens for conversation structure:

```typescript
// Special tokens automatically handled
const conversation = Conversation.fromMessages([
  Message.user('What is AI?'),
  Message.assistant('AI is...').withChannel(Channel.FINAL)
]);

const tokens = encoding.renderConversation(conversation);
// Includes: <|start|>, <|message|>, <|channel|>, <|end|> tokens

const decoded = encoding.decode(tokens);
console.log(decoded);
// <|start|>user<|message|>What is AI?<|end|>
// <|start|>assistant<|channel|>final<|message|>AI is...<|end|>
```

### Flexible Rendering Options

Control token output for different use cases:

```typescript
// For completion (preparing prompt for AI)
const completionTokens = encoding.renderConversationForCompletion(
  conversation,
  Role.ASSISTANT
);

// For training (complete conversation with labels)
const trainingTokens = encoding.renderConversationForTraining(
  conversation,
  { include_final_assistant_turn: true }
);

// With reasoning control
const tokens = encoding.renderConversation(conversation, {
  reasoning_effort: ReasoningEffort.HIGH,
  drop_analysis_when_final_present: true
});
```

## Validation & Error Handling

### Comprehensive Validation

Prevent common mistakes with built-in validation:

```typescript
// Conversation validation
const validation = conversation.validate();
if (!validation.isValid) {
  validation.errors.forEach(error => {
    console.error(`❌ ${error}`);
  });
}

// Tool validation
const toolValidation = validateToolDescription(customTool);
if (!toolValidation.isValid) {
  console.error('Tool issues:', toolValidation.errors);
}

// Namespace validation
const nsValidation = validateToolNamespace(namespace);
```

### Typed Error System

Clear error hierarchy for better debugging:

```typescript
try {
  const tokens = encoding.renderConversation(conversation);
} catch (error) {
  if (error instanceof RenderError) {
    console.error('Rendering failed:', error.message);
    console.error('Conversation state:', error.context);
  } else if (error instanceof ValidationError) {
    console.error('Validation failed:', error.errors);
  } else if (error instanceof ParseError) {
    console.error('Parsing failed:', error.position);
  }
}
```

### Graceful Error Recovery

Continue operation despite errors:

```typescript
// Streaming parser continues despite errors
try {
  parser.processText(malformedChunk);
} catch (error) {
  console.warn('Parser error, continuing:', error.message);
  // Parser state preserved, can continue processing
}

// Validation warnings vs errors
const result = conversation.validate();
result.warnings.forEach(warning => console.warn(`⚠️ ${warning}`));
result.errors.forEach(error => console.error(`❌ ${error}`));
```

## Performance Features

### Efficient Token Operations

Optimized for high-throughput applications:

```typescript
// Reuse encoding instances (expensive to create)
const globalEncoding = loadHarmonyEncoding();

// Batch operations when possible
const conversations = [conv1, conv2, conv3];
const tokenBatches = conversations.map(conv =>
  globalEncoding.renderConversation(conv)
);

// Memory-efficient streaming
const parser = new StreamableParser(globalEncoding);
// Parser reuses internal buffers, no additional allocations per message
```

### Rendering Performance

Smart caching and incremental updates:

```typescript
// Renderer caching (implement in your application)
const renderCache = new Map<string, RenderedOutput>();

function efficientRender(conversation: Conversation): RenderedOutput {
  const key = JSON.stringify(conversation.toJSON());

  if (renderCache.has(key)) {
    return renderCache.get(key)!;
  }

  const rendered = renderer.renderConversation(conversation);
  renderCache.set(key, rendered);
  return rendered;
}

// Streaming renderer optimized for incremental updates
const streamRenderer = new StreamingRenderer();
// Only processes new content, not entire conversation
```

### Memory Management

Efficient handling of large conversations:

```typescript
// Conversation statistics without full rendering
const stats = conversation.getStats();
console.log(`Messages: ${stats.totalMessages}`);
console.log(`Channels: ${Object.keys(stats.channelCounts).length}`);

// Selective message filtering to reduce memory
const recentMessages = conversation.messages.slice(-50);  // Last 50 messages
const filteredConv = new Conversation(recentMessages);

// Streaming parser automatically manages memory
// No need to store entire conversation in memory during parsing
```

## Integration Capabilities

### OpenAI Compatibility

Seamless integration with OpenAI models:

```typescript
import OpenAI from 'openai';

const openai = new OpenAI();
const encoding = loadHarmonyEncoding();

async function callOpenAIWithHarmony(conversation: Conversation) {
  // Prepare conversation for OpenAI
  const tokens = encoding.renderConversationForCompletion(
    conversation,
    Role.ASSISTANT
  );
  const prompt = encoding.decode(tokens);

  // Call OpenAI
  const response = await openai.completions.create({
    model: 'your-harmony-compatible-model',
    prompt: prompt,
    max_tokens: 2000,
    stream: false
  });

  // Parse response back to messages
  const responseText = response.choices[0].text || '';
  const responseTokens = encoding.encode(responseText);

  return encoding.parseMessagesFromCompletionTokens(
    responseTokens,
    Role.ASSISTANT
  );
}
```

### Local Model Support

Works with local AI models (Ollama, etc.):

```typescript
async function callLocalModel(conversation: Conversation) {
  const encoding = loadHarmonyEncoding();
  const prompt = encoding.decode(
    encoding.renderConversationForCompletion(conversation, Role.ASSISTANT)
  );

  const response = await fetch('http://localhost:11434/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'your-harmony-model',
      prompt: prompt,
      stream: false
    })
  });

  const result = await response.json();
  return encoding.parseMessagesFromText(result.response, Role.ASSISTANT);
}
```

### Framework Integration

Easy integration with popular frameworks:

```typescript
// Express.js API endpoint
app.post('/chat', async (req, res) => {
  const conversation = Conversation.fromMessages(req.body.messages);

  const validation = conversation.validate();
  if (!validation.isValid) {
    return res.status(400).json({ errors: validation.errors });
  }

  const response = await callAIModel(conversation);
  const rendered = renderFinalOnly(
    conversation.addMessages(response)
  );

  res.json({
    messages: response,
    chat: rendered.text
  });
});

// Next.js API route
export async function POST(request: Request) {
  const { messages } = await request.json();
  const conversation = Conversation.fromMessages(messages);

  // Stream response
  const stream = new ReadableStream({
    async start(controller) {
      const parser = new StreamableParser(loadHarmonyEncoding(), Role.ASSISTANT);

      await streamFromAI(conversation, chunk => {
        parser.processText(chunk);
        const delta = parser.getLastContentDelta();
        if (delta) {
          controller.enqueue(new TextEncoder().encode(delta));
        }
      });

      controller.close();
    }
  });

  return new Response(stream, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  });
}
```

### Database Integration

Store and retrieve conversations efficiently:

```typescript
// MongoDB example
interface StoredConversation {
  _id: ObjectId;
  messages: MessageData[];
  createdAt: Date;
  updatedAt: Date;
}

async function saveConversation(conversation: Conversation): Promise<string> {
  const doc: StoredConversation = {
    _id: new ObjectId(),
    messages: conversation.messages.map(msg => msg.toJSON()),
    createdAt: new Date(),
    updatedAt: new Date()
  };

  await db.collection('conversations').insertOne(doc);
  return doc._id.toString();
}

async function loadConversation(id: string): Promise<Conversation> {
  const doc = await db.collection('conversations').findOne({
    _id: new ObjectId(id)
  });

  if (!doc) throw new Error('Conversation not found');

  const messages = doc.messages.map(data => new Message(data));
  return new Conversation(messages);
}
```

---

This comprehensive feature overview demonstrates the full power and flexibility of the Harmony Protocol Node.js library. Each feature is designed to work seamlessly together while providing the flexibility to use only what you need for your specific use case.