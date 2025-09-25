# Troubleshooting & FAQ

Comprehensive guide to solving common issues and frequently asked questions about Harmony Protocol.

## Table of Contents

1. [Installation Issues](#installation-issues)
2. [Runtime Errors](#runtime-errors)
3. [Performance Problems](#performance-problems)
4. [Integration Issues](#integration-issues)
5. [Token Handling](#token-handling)
6. [Rendering Problems](#rendering-problems)
7. [Tool System Issues](#tool-system-issues)
8. [Frequently Asked Questions](#frequently-asked-questions)
9. [Getting Help](#getting-help)

## Installation Issues

### Package Not Found

**Error**: `npm ERR! 404 Not Found - GET https://registry.npmjs.org/@harmony-protocol/core`

**Solution**: The package may not be published yet. Install from source:
```bash
git clone https://github.com/terraprompt/harmony-protocol-js
cd harmony-protocol-js
npm install
npm run build
npm link
```

Then in your project:
```bash
npm link @harmony-protocol/core
```

### TypeScript Errors During Installation

**Error**: `Cannot find type definitions` or module resolution errors

**Solutions**:

1. **Check Node.js version**:
```bash
node --version  # Should be >= 18.0.0
```

2. **Update TypeScript configuration** (`tsconfig.json`):
```json
{
  "compilerOptions": {
    "moduleResolution": "node",
    "target": "ES2022",
    "module": "ES2022",
    "lib": ["ES2022"],
    "allowSyntheticDefaultImports": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  }
}
```

3. **Install required TypeScript version**:
```bash
npm install -D typescript@^5.0.0
```

### Import/Export Errors

**Error**: `SyntaxError: Cannot use import statement outside a module`

**Solutions**:

1. **Add to `package.json`**:
```json
{
  "type": "module"
}
```

2. **Or use `.mjs` file extension**:
```bash
mv script.js script.mjs
```

3. **Or use CommonJS imports**:
```javascript
const { Message, Conversation } = require('@harmony-protocol/core');
```

## Runtime Errors

### Token Array vs String Confusion

**Error**: `TypeError: tokens.join is not a function` or `TypeError: Cannot read property 'length' of undefined`

**Problem**: Confusing token arrays (number[]) with strings

**Solution**:
```typescript
// ❌ Wrong - tokens are numbers, not strings
const tokens = encoding.encode('Hello');
const text = tokens.join('');  // Error!

// ✅ Correct - use decode method
const tokens = encoding.encode('Hello');
const text = encoding.decode(tokens);
```

**Debug tip**: Always log token types:
```typescript
const tokens = encoding.encode('Hello');
console.log('Tokens:', tokens, typeof tokens[0]);  // Should show numbers
```

### Channel Validation Errors

**Error**: `ValidationError: Required channel 'final' not found in assistant messages`

**Problem**: System message doesn't specify required channels or assistant doesn't use them

**Solutions**:

1. **Always specify channels in system content**:
```typescript
// ❌ Wrong - no channel specification
const system = Message.system('You are helpful');

// ✅ Correct - explicit channel requirements
const system = Message.system(
  createSystemContent()
    .withRequiredChannels(['final'])
    .build()
);
```

2. **Ensure AI model uses channels in responses**:
```typescript
// When parsing AI response, check for channels
const messages = encoding.parseMessagesFromText(aiResponse, Role.ASSISTANT);
const hasChannels = messages.some(msg => msg.channel);

if (!hasChannels) {
  console.warn('AI response missing channel information');
}
```

### Parser State Errors

**Error**: `ParseError: Invalid token sequence` or incomplete message parsing

**Problem**: Streaming parser receives malformed or incomplete data

**Solutions**:

1. **Reset parser on errors**:
```typescript
try {
  parser.processText(chunk);
} catch (error) {
  console.warn('Parser error:', error.message);
  parser.reset();  // Reset to clean state
}
```

2. **Validate input before processing**:
```typescript
function safeProcessChunk(chunk: string) {
  if (!chunk || chunk.length === 0) return;

  try {
    parser.processText(chunk);
  } catch (error) {
    console.error('Chunk processing failed:', {
      error: error.message,
      chunk: chunk.substring(0, 100),  // First 100 chars for debugging
      parserStats: parser.getStats()
    });
  }
}
```

3. **Handle incomplete messages gracefully**:
```typescript
// Check if messages are complete before using
const stats = parser.getStats();
if (stats.incompleteMessages > 0) {
  console.warn(`${stats.incompleteMessages} incomplete messages in parser`);
}
```

## Performance Problems

### Slow Encoding Operations

**Problem**: `loadHarmonyEncoding()` called repeatedly, causing performance issues

**Solution**: Create encoding instance once and reuse:

```typescript
// ❌ Slow - creating encoding repeatedly
function processMessage(text: string) {
  const encoding = loadHarmonyEncoding();  // Expensive!
  return encoding.encode(text);
}

// ✅ Fast - reuse encoding instance
const globalEncoding = loadHarmonyEncoding();  // Create once

function processMessage(text: string) {
  return globalEncoding.encode(text);
}
```

### Memory Issues with Large Conversations

**Problem**: Out of memory errors with long conversations

**Solutions**:

1. **Implement conversation windowing**:
```typescript
function limitConversation(conversation: Conversation, maxMessages: number = 50): Conversation {
  const messages = conversation.messages;

  if (messages.length <= maxMessages) {
    return conversation;
  }

  // Keep system message + recent messages
  const systemMsg = messages.find(m => m.role === Role.SYSTEM);
  const recentMessages = messages.slice(-maxMessages + (systemMsg ? 1 : 0));

  const limitedMessages = systemMsg ? [systemMsg, ...recentMessages] : recentMessages;
  return new Conversation(limitedMessages);
}
```

2. **Clear parser state periodically**:
```typescript
let messageCount = 0;
const MAX_MESSAGES_BEFORE_RESET = 1000;

function processStreamChunk(chunk: string) {
  parser.processText(chunk);

  const stats = parser.getStats();
  if (stats.totalMessages > MAX_MESSAGES_BEFORE_RESET) {
    const messages = parser.intoMessages();  // Extract messages
    // Process messages...
    parser.reset();  // Clear internal state
    messageCount = 0;
  }
}
```

3. **Use streaming rendering for large outputs**:
```typescript
// Instead of rendering entire conversation at once
const streamRenderer = new StreamingRenderer();
const result = streamRenderer.renderIncremental(conversation);
// Only processes new content
```

### Slow Rendering Performance

**Problem**: Rendering takes too long for large conversations

**Solutions**:

1. **Implement render caching**:
```typescript
const renderCache = new Map<string, RenderedOutput>();

function cachedRender(conversation: Conversation): RenderedOutput {
  const hash = JSON.stringify(conversation.toJSON());

  if (renderCache.has(hash)) {
    return renderCache.get(hash)!;
  }

  const rendered = renderer.renderConversation(conversation);
  renderCache.set(hash, rendered);

  // Prevent cache from growing too large
  if (renderCache.size > 1000) {
    const firstKey = renderCache.keys().next().value;
    renderCache.delete(firstKey);
  }

  return rendered;
}
```

2. **Use selective rendering**:
```typescript
// Only render what you need
const finalOnly = renderFinalOnly(conversation);  // Faster than full render

// Or render specific channels
const finalContent = renderChannel(conversation, Channel.FINAL);
```

## Integration Issues

### OpenAI Compatibility

**Problem**: Harmony tokens not recognized by OpenAI models

**Solution**: Ensure you're using a Harmony-compatible model:

```typescript
// Check if model supports Harmony format
async function testHarmonySupport(model: string) {
  const testConv = Conversation.fromMessages([
    Message.system(createSystemContent()
      .withRequiredChannels(['final'])
      .build()),
    Message.user('Test')
  ]);

  const encoding = loadHarmonyEncoding();
  const tokens = encoding.renderConversationForCompletion(testConv, Role.ASSISTANT);
  const prompt = encoding.decode(tokens);

  console.log('Test prompt:', prompt);
  // Should contain <|start|>, <|message|>, etc. tokens

  const response = await openai.completions.create({
    model: model,
    prompt: prompt,
    max_tokens: 100
  });

  // Check if response contains Harmony tokens
  const responseText = response.choices[0].text || '';
  const hasHarmonyTokens = responseText.includes('<|start|>') ||
                          responseText.includes('<|channel|>');

  console.log('Model supports Harmony:', hasHarmonyTokens);
  return hasHarmonyTokens;
}
```

### Streaming Integration Issues

**Problem**: Streaming doesn't work with certain AI providers

**Solutions**:

1. **Buffer small chunks**:
```typescript
let buffer = '';
const MIN_CHUNK_SIZE = 10;

function processStreamChunk(chunk: string) {
  buffer += chunk;

  if (buffer.length >= MIN_CHUNK_SIZE || chunk.includes('<|end|>')) {
    parser.processText(buffer);
    buffer = '';

    const delta = parser.getLastContentDelta();
    if (delta) {
      updateUI(delta);
    }
  }
}
```

2. **Handle provider-specific formats**:
```typescript
// OpenAI streaming format
function handleOpenAIStream(stream: ReadableStream) {
  const reader = stream.getReader();

  return new ReadableStream({
    async start(controller) {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = new TextDecoder().decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') break;

            try {
              const json = JSON.parse(data);
              const content = json.choices[0]?.delta?.content || '';
              if (content) {
                controller.enqueue(new TextEncoder().encode(content));
              }
            } catch (e) {
              // Skip invalid JSON
            }
          }
        }
      }
      controller.close();
    }
  });
}
```

## Token Handling

### Special Token Issues

**Problem**: Special tokens not being processed correctly

**Debug techniques**:

1. **Inspect token sequences**:
```typescript
const encoding = loadHarmonyEncoding();
const text = '<|start|>user<|message|>Hello<|end|>';
const tokens = encoding.encode(text);

console.log('Tokens:', tokens);
console.log('Special tokens:', {
  start: tokens.includes(SPECIAL_TOKENS.START),
  message: tokens.includes(SPECIAL_TOKENS.MESSAGE),
  end: tokens.includes(SPECIAL_TOKENS.END)
});
```

2. **Verify token roundtrip**:
```typescript
function testTokenRoundtrip(text: string): boolean {
  const encoding = loadHarmonyEncoding();
  const tokens = encoding.encode(text);
  const decoded = encoding.decode(tokens);

  const matches = text === decoded;
  if (!matches) {
    console.error('Roundtrip failed:', {
      original: text,
      decoded: decoded,
      tokens: tokens
    });
  }

  return matches;
}

// Test with Harmony content
testTokenRoundtrip('<|start|>user<|message|>Hello<|end|>');
```

### Encoding Name Issues

**Problem**: Wrong encoding being used

**Solution**: Verify encoding names:

```typescript
// Check available encodings
const encoding = loadHarmonyEncoding();
console.log('Encoding name:', encoding.getName());
console.log('Tokenizer name:', encoding.getTokenizerName());

// Test different encodings
const encodings = ['o200k_base', 'cl100k_base', 'gpt2'];
for (const name of encodings) {
  try {
    const enc = loadHarmonyEncoding(name);
    console.log(`${name}: OK`);
  } catch (error) {
    console.log(`${name}: ${error.message}`);
  }
}
```

## Rendering Problems

### HTML Output Issues

**Problem**: HTML output not displaying correctly

**Solutions**:

1. **Check CSS classes**:
```html
<link rel="stylesheet" href="harmony-styles.css">
<div id="conversation-container">
  <!-- Rendered HTML goes here -->
</div>
```

2. **Verify HTML structure**:
```typescript
const html = renderToHTML(conversation);
console.log('HTML structure valid:', html.includes('class="harmony-conversation"'));

// Check for required CSS classes
const requiredClasses = [
  'harmony-conversation',
  'message',
  'role-user',
  'role-assistant',
  'message-header',
  'message-content'
];

for (const className of requiredClasses) {
  if (!html.includes(`class="${className}"`)) {
    console.warn(`Missing CSS class: ${className}`);
  }
}
```

3. **Add custom styles**:
```css
.harmony-conversation {
  max-width: 800px;
  margin: 0 auto;
}

.message {
  margin: 16px 0;
  padding: 16px;
  border-radius: 8px;
}

.role-user {
  background: #e3f2fd;
  margin-left: 20%;
}

.role-assistant {
  background: #f5f5f5;
  margin-right: 20%;
}
```

### Markdown Formatting Issues

**Problem**: Markdown not rendering correctly

**Solutions**:

1. **Test Markdown output**:
```typescript
const markdown = renderToMarkdown(conversation);
console.log('Markdown preview:');
console.log(markdown.substring(0, 500));

// Check for common Markdown elements
const hasHeaders = markdown.includes('**');
const hasSeparators = markdown.includes('---');
const hasLists = markdown.includes('- ');

console.log('Markdown elements:', { hasHeaders, hasSeparators, hasLists });
```

2. **Validate with Markdown parser**:
```typescript
// If using a Markdown library like 'marked'
import { marked } from 'marked';

try {
  const html = marked(markdown);
  console.log('Markdown parsed successfully');
} catch (error) {
  console.error('Markdown parsing error:', error.message);
}
```

### Content Truncation Issues

**Problem**: Content being truncated unexpectedly

**Solutions**:

1. **Check truncation settings**:
```typescript
const renderer = new HarmonyRenderer({
  maxContentLength: Number.MAX_SAFE_INTEGER,  // No truncation
  truncationSuffix: ''  // No suffix
});

// Or set appropriate limits
const renderer = new HarmonyRenderer({
  maxContentLength: 1000,
  truncationSuffix: ' ...[read more]'
});
```

2. **Monitor truncation in output**:
```typescript
const output = renderer.renderConversation(conversation);
const truncated = output.structured.messages.filter(msg => msg.truncated);

if (truncated.length > 0) {
  console.log(`${truncated.length} messages were truncated`);
  truncated.forEach(msg => {
    console.log(`Truncated: ${msg.role}/${msg.channel} - ${msg.originalLength} chars`);
  });
}
```

## Tool System Issues

### Tool Validation Failures

**Problem**: `ValidationError: Tool name contains invalid characters`

**Solutions**:

1. **Follow tool naming rules**:
```typescript
// ❌ Invalid tool names
const badNames = [
  'get-weather',    // No hyphens
  'getWeather!',    // No special characters
  'get weather',    // No spaces
  '2weather'        // Can't start with number
];

// ✅ Valid tool names
const goodNames = [
  'get_weather',
  'getWeather',
  'weather_forecast',
  'tool_v2'
];
```

2. **Validate before using**:
```typescript
function createValidatedTool(name: string, description: string, parameters: any) {
  const tool = createToolDescription(name, description, parameters);
  const validation = validateToolDescription(tool);

  if (!validation.isValid) {
    throw new ValidationError(`Tool '${name}' validation failed: ${validation.errors.join(', ')}`);
  }

  return tool;
}
```

### Tool Parameter Issues

**Problem**: Tool parameters not being parsed correctly

**Solutions**:

1. **Use proper JSON Schema**:
```typescript
// ❌ Incomplete schema
const badParameters = {
  location: 'string'  // Missing type wrapper
};

// ✅ Complete JSON Schema
const goodParameters = {
  type: 'object',
  properties: {
    location: {
      type: 'string',
      description: 'City name or coordinates'
    },
    units: {
      type: 'string',
      enum: ['celsius', 'fahrenheit'],
      default: 'celsius'
    }
  },
  required: ['location']
};
```

2. **Test tool calls**:
```typescript
// Test tool call creation
const toolCalls = createToolCalls()
  .addCall('test_001', 'get_weather', {
    location: 'New York',
    units: 'celsius'
  })
  .build();

// Validate structure
toolCalls.forEach(call => {
  console.log('Tool call:', {
    id: call.id,
    name: call.function.name,
    args: call.function.arguments
  });
});
```

## Frequently Asked Questions

### General Questions

**Q: Is Harmony Protocol compatible with all OpenAI models?**

A: No, Harmony Protocol requires models specifically trained to understand and generate Harmony format tokens (`<|start|>`, `<|channel|>`, etc.). Standard GPT models will not work correctly.

**Q: Can I use Harmony Protocol without channels?**

A: Yes, you can configure the system to only use the 'final' channel:
```typescript
const system = createSystemContent()
  .withRequiredChannels(['final'])
  .build();
```

**Q: What's the difference between Role.DEVELOPER and Role.SYSTEM?**

A:
- `SYSTEM`: General configuration and instructions for the AI model
- `DEVELOPER`: Specific technical instructions for developers working with the conversation

**Q: Can I create custom channels?**

A: The current implementation supports three predefined channels: `analysis`, `commentary`, and `final`. Custom channels are not supported in this version.

### Technical Questions

**Q: How do I handle conversations that exceed token limits?**

A: Implement conversation windowing:
```typescript
function trimConversation(conversation: Conversation, maxTokens: number): Conversation {
  const encoding = loadHarmonyEncoding();
  let tokens = 0;
  const trimmedMessages: Message[] = [];

  // Always keep system message
  const systemMsg = conversation.messages.find(m => m.role === Role.SYSTEM);
  if (systemMsg) {
    trimmedMessages.push(systemMsg);
    tokens += encoding.countTokens(systemMsg.getTextContent());
  }

  // Add messages from end until we hit token limit
  const otherMessages = conversation.messages.filter(m => m.role !== Role.SYSTEM);
  for (let i = otherMessages.length - 1; i >= 0; i--) {
    const msg = otherMessages[i];
    const msgTokens = encoding.countTokens(msg.getTextContent());

    if (tokens + msgTokens > maxTokens) break;

    trimmedMessages.unshift(msg);
    tokens += msgTokens;
  }

  return new Conversation(trimmedMessages);
}
```

**Q: How do I debug token encoding issues?**

A: Use these debugging utilities:
```typescript
function debugTokens(text: string) {
  const encoding = loadHarmonyEncoding();
  const tokens = encoding.encode(text);

  console.log('Text:', text);
  console.log('Tokens:', tokens);
  console.log('Token count:', tokens.length);
  console.log('Decoded:', encoding.decode(tokens));
  console.log('Roundtrip successful:', text === encoding.decode(tokens));

  // Check for special tokens
  const specialTokens = Object.values(SPECIAL_TOKENS);
  const hasSpecialTokens = tokens.some(token => specialTokens.includes(token));
  console.log('Contains special tokens:', hasSpecialTokens);
}
```

**Q: How do I optimize for production use?**

A: Follow these best practices:
1. Reuse encoding instances
2. Implement conversation caching
3. Use streaming for real-time interfaces
4. Implement proper error boundaries
5. Monitor memory usage with large conversations

### Integration Questions

**Q: Can I use Harmony Protocol with React/Vue/Angular?**

A: Yes, here's a React example:
```typescript
import { useState, useEffect } from 'react';
import { Conversation, Message, HarmonyRenderer } from '@harmony-protocol/core';

function ChatComponent() {
  const [conversation, setConversation] = useState(new Conversation());
  const [renderer] = useState(new HarmonyRenderer({
    showChannels: false,
    showRoles: true
  }));

  const addMessage = (text: string) => {
    setConversation(prev =>
      prev.addMessage(Message.user(text))
    );
  };

  const chatDisplay = renderer.renderConversation(conversation).html;

  return (
    <div>
      <div dangerouslySetInnerHTML={{ __html: chatDisplay }} />
      <input onKeyPress={e => e.key === 'Enter' && addMessage(e.target.value)} />
    </div>
  );
}
```

**Q: How do I implement authentication with tools?**

A: Add authentication context to your tool handlers:
```typescript
interface AuthContext {
  userId: string;
  permissions: string[];
}

async function handleToolCall(call: ToolCall, auth: AuthContext) {
  // Verify permissions
  if (!auth.permissions.includes(`tool:${call.function.name}`)) {
    throw new Error(`Insufficient permissions for ${call.function.name}`);
  }

  // Execute tool with auth context
  return await executeTool(call, auth);
}
```

## Getting Help

### Enable Debug Mode

Set environment variable for detailed logging:
```bash
export HARMONY_DEBUG=true
node your-script.js
```

### Collect Debug Information

When reporting issues, include:
```typescript
// System information
console.log('Node version:', process.version);
console.log('Platform:', process.platform);

// Library information
import { VERSION, LIBRARY_INFO } from '@harmony-protocol/core';
console.log('Harmony version:', VERSION);
console.log('Library info:', LIBRARY_INFO);

// Encoding information
const encoding = loadHarmonyEncoding();
console.log('Encoding name:', encoding.getName());
console.log('Tokenizer name:', encoding.getTokenizerName());

// Conversation state (if applicable)
const validation = conversation.validate();
console.log('Conversation valid:', validation.isValid);
if (!validation.isValid) {
  console.log('Validation errors:', validation.errors);
}
```

### Where to Get Help

1. **Documentation**: Read the complete docs at `/docs`
2. **Examples**: Check working examples in `/examples`
3. **GitHub Issues**: Report bugs with minimal reproduction code
4. **Community**: Join discussions in GitHub Discussions

### Creating Minimal Reproductions

When reporting issues, create a minimal example:
```typescript
import { Message, Conversation, loadHarmonyEncoding } from '@harmony-protocol/core';

// Minimal reproduction of the issue
const conversation = Conversation.fromMessages([
  Message.user('Test message')
]);

try {
  const encoding = loadHarmonyEncoding();
  const tokens = encoding.renderConversation(conversation);
  console.log('Success:', tokens.length, 'tokens');
} catch (error) {
  console.error('Error:', error.message);
  console.error('Stack:', error.stack);
}
```

This ensures faster issue resolution and helps maintain the library quality.