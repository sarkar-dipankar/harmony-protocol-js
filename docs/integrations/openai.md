# OpenAI Integration Guide

This guide shows how to integrate the Harmony Protocol library with OpenAI's API and compatible models.

## Overview

While OpenAI's current models don't natively support Harmony format, you can use this library to:
- Structure conversations using Harmony protocol
- Format requests for future Harmony-compatible models
- Parse structured responses with multi-channel support
- Prepare for when OpenAI releases Harmony-compatible endpoints

## Basic Integration

### Setup

```typescript
import OpenAI from 'openai';
import {
  loadHarmonyEncoding,
  Message,
  Conversation,
  Role,
  Channel,
  createSystemContent
} from '@harmony-protocol/core';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const encoding = loadHarmonyEncoding();
```

### Simple Completion

```typescript
async function completeWithHarmony(userMessage: string) {
  // 1. Create Harmony conversation
  const conversation = Conversation.fromMessages([
    Message.system(
      createSystemContent()
        .withIdentity('Helpful Assistant')
        .withRequiredChannels(['final'])
        .build()
    ),
    Message.user(userMessage)
  ]);

  // 2. Render to Harmony format
  const tokens = encoding.renderConversationForCompletion(conversation, Role.ASSISTANT);
  const harmonyText = encoding.decode(tokens);

  // 3. Send to OpenAI (conceptual - requires Harmony-compatible model)
  const response = await openai.completions.create({
    model: 'your-harmony-model',  // Replace with actual model
    prompt: harmonyText,
    max_tokens: 1000,
    temperature: 0.7
  });

  // 4. Parse response
  const responseText = response.choices[0].text || '';
  const responseTokens = encoding.encode(responseText);
  return encoding.parseMessagesFromCompletionTokens(responseTokens, Role.ASSISTANT);
}
```

### Chat Completions (Future)

```typescript
async function chatWithHarmony(messages: Message[]) {
  const conversation = new Conversation(messages);
  const tokens = encoding.renderConversationForCompletion(conversation, Role.ASSISTANT);

  // When OpenAI supports Harmony format directly
  const response = await openai.chat.completions.create({
    model: 'gpt-4-harmony',  // Hypothetical future model
    messages: [
      {
        role: 'system',
        content: encoding.decode(tokens)
      }
    ],
    max_tokens: 2000,
    temperature: 0.7,
    stream: false
  });

  const responseTokens = encoding.encode(response.choices[0].message?.content || '');
  return encoding.parseMessagesFromCompletionTokens(responseTokens, Role.ASSISTANT);
}
```

## Streaming Integration

### Basic Streaming

```typescript
import { StreamableParser } from '@harmony-protocol/core';

async function streamHarmonyResponse(userMessage: string) {
  const conversation = Conversation.fromMessages([
    Message.system('You are a helpful assistant.'),
    Message.user(userMessage)
  ]);

  const tokens = encoding.renderConversationForCompletion(conversation, Role.ASSISTANT);
  const harmonyPrompt = encoding.decode(tokens);

  const parser = new StreamableParser(encoding, Role.ASSISTANT);

  // Stream from OpenAI
  const stream = await openai.completions.create({
    model: 'your-harmony-model',
    prompt: harmonyPrompt,
    max_tokens: 1000,
    stream: true
  });

  for await (const chunk of stream) {
    const content = chunk.choices[0]?.text || '';
    if (content) {
      parser.processText(content);

      // Get real-time delta for UI updates
      const delta = parser.getLastContentDelta();
      if (delta) {
        console.log('New content:', delta);
        // Update your UI immediately
      }
    }
  }

  return parser.intoMessages();
}
```

### Advanced Streaming with Channel Filtering

```typescript
interface StreamingState {
  analysis: string;
  commentary: string;
  final: string;
}

async function streamWithChannels(userMessage: string): Promise<StreamingState> {
  const conversation = Conversation.fromMessages([
    Message.system(
      createSystemContent()
        .withRequiredChannels(['analysis', 'commentary', 'final'])
        .build()
    ),
    Message.user(userMessage)
  ]);

  const parser = new StreamableParser(encoding, Role.ASSISTANT);
  const state: StreamingState = { analysis: '', commentary: '', final: '' };

  const stream = await openai.completions.create({
    model: 'your-harmony-model',
    prompt: encoding.decode(
      encoding.renderConversationForCompletion(conversation, Role.ASSISTANT)
    ),
    max_tokens: 2000,
    stream: true
  });

  for await (const chunk of stream) {
    const content = chunk.choices[0]?.text || '';
    if (content) {
      parser.processText(content);

      // Update state with complete messages
      const messages = parser.getMessages();
      for (const message of messages) {
        const text = message.content.toString();

        switch (message.channel) {
          case Channel.ANALYSIS:
            state.analysis = text;
            break;
          case Channel.COMMENTARY:
            state.commentary = text;
            break;
          case Channel.FINAL:
            state.final = text;
            break;
        }
      }
    }
  }

  return state;
}
```

## Tool Integration with OpenAI

### Function Calling Preparation

```typescript
import { createSystemContent, createToolDescription } from '@harmony-protocol/core';

async function setupToolsForOpenAI() {
  // Define tools in Harmony format
  const tools = [
    createToolDescription('get_weather', 'Get weather information', {
      type: 'object',
      properties: {
        location: { type: 'string' },
        units: { type: 'string', enum: ['celsius', 'fahrenheit'] }
      },
      required: ['location']
    }),
    createToolDescription('calculate', 'Perform calculations', {
      type: 'object',
      properties: {
        expression: { type: 'string' }
      },
      required: ['expression']
    })
  ];

  const systemContent = createSystemContent()
    .withTools(createToolNamespace('functions', 'Available functions', tools))
    .withRequiredChannels(['analysis', 'final'])
    .build();

  return Message.system(systemContent);
}

// When OpenAI adds native Harmony + tools support
async function callWithTools(userMessage: string) {
  const systemMessage = await setupToolsForOpenAI();
  const conversation = Conversation.fromMessages([
    systemMessage,
    Message.user(userMessage)
  ]);

  const tokens = encoding.renderConversationForCompletion(conversation, Role.ASSISTANT);

  // Future OpenAI API with Harmony + tools
  const response = await openai.chat.completions.create({
    model: 'gpt-4-harmony-tools',
    messages: [{
      role: 'user',
      content: encoding.decode(tokens)
    }],
    tools: tools.map(tool => ({
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters
      }
    }))
  });

  return response;
}
```

## Error Handling

### Robust Integration

```typescript
import { HarmonyError, ParseError, RenderError } from '@harmony-protocol/core';

async function robustOpenAIIntegration(userMessage: string) {
  try {
    const conversation = Conversation.fromMessages([
      Message.system('You are a helpful assistant.'),
      Message.user(userMessage)
    ]);

    // Validate conversation
    const validation = conversation.validate();
    if (!validation.isValid) {
      throw new Error(`Invalid conversation: ${validation.errors.join(', ')}`);
    }

    const tokens = encoding.renderConversationForCompletion(conversation, Role.ASSISTANT);
    const harmonyPrompt = encoding.decode(tokens);

    const response = await openai.completions.create({
      model: 'your-harmony-model',
      prompt: harmonyPrompt,
      max_tokens: 1000
    });

    const responseText = response.choices[0].text || '';
    if (!responseText.trim()) {
      throw new Error('Empty response from OpenAI');
    }

    const responseTokens = encoding.encode(responseText);
    return encoding.parseMessagesFromCompletionTokens(responseTokens, Role.ASSISTANT);

  } catch (error) {
    if (error instanceof ParseError) {
      console.error('Failed to parse OpenAI response:', error.message);
      // Maybe retry with different parsing strategy
    } else if (error instanceof RenderError) {
      console.error('Failed to render conversation:', error.message);
      // Check conversation structure
    } else if (error instanceof HarmonyError) {
      console.error('Harmony protocol error:', error.message);
    } else {
      console.error('OpenAI API error:', error);
    }

    throw error;
  }
}
```

### Rate Limiting

```typescript
class OpenAIHarmonyClient {
  private openai: OpenAI;
  private encoding: HarmonyEncoding;
  private requestQueue: Array<() => Promise<any>> = [];
  private processing = false;

  constructor() {
    this.openai = new OpenAI();
    this.encoding = loadHarmonyEncoding();
  }

  private async processQueue() {
    if (this.processing || this.requestQueue.length === 0) return;

    this.processing = true;

    while (this.requestQueue.length > 0) {
      const request = this.requestQueue.shift()!;

      try {
        await request();
        // Add delay to respect rate limits
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        console.error('Request failed:', error);
      }
    }

    this.processing = false;
  }

  async complete(conversation: Conversation): Promise<Message[]> {
    return new Promise((resolve, reject) => {
      this.requestQueue.push(async () => {
        try {
          const tokens = this.encoding.renderConversationForCompletion(conversation, Role.ASSISTANT);
          const response = await this.openai.completions.create({
            model: 'your-harmony-model',
            prompt: this.encoding.decode(tokens),
            max_tokens: 1000
          });

          const responseTokens = this.encoding.encode(response.choices[0].text || '');
          const messages = this.encoding.parseMessagesFromCompletionTokens(responseTokens, Role.ASSISTANT);
          resolve(messages);
        } catch (error) {
          reject(error);
        }
      });

      this.processQueue();
    });
  }
}
```

## Best Practices

### 1. Token Management

```typescript
// Monitor token usage
function monitorTokens(conversation: Conversation) {
  const tokens = encoding.renderConversation(conversation);
  const tokenCount = tokens.length;

  console.log(`Conversation tokens: ${tokenCount}`);

  if (tokenCount > 4000) {
    console.warn('High token count - consider summarizing');
  }

  return tokens;
}
```

### 2. Response Validation

```typescript
function validateHarmonyResponse(responseText: string): boolean {
  // Check for Harmony format markers
  const hasStartToken = responseText.includes('<|start|>');
  const hasEndToken = responseText.includes('<|end|>');
  const hasMessageToken = responseText.includes('<|message|>');

  return hasStartToken && hasEndToken && hasMessageToken;
}
```

### 3. Fallback Strategies

```typescript
async function completeWithFallback(userMessage: string) {
  try {
    // Try Harmony format first
    return await completeWithHarmony(userMessage);
  } catch (error) {
    console.warn('Harmony completion failed, falling back to standard format');

    // Fallback to standard OpenAI format
    const response = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        { role: 'system', content: 'You are a helpful assistant.' },
        { role: 'user', content: userMessage }
      ]
    });

    // Convert back to Harmony format
    const content = response.choices[0].message?.content || '';
    return [Message.assistant(content).withChannel(Channel.FINAL)];
  }
}
```

## Configuration

### Environment Setup

```typescript
// .env file
OPENAI_API_KEY=your_openai_api_key
HARMONY_MODEL=your-harmony-compatible-model
OPENAI_ORGANIZATION=your_org_id
OPENAI_BASE_URL=https://api.openai.com/v1  # or custom endpoint
```

### Client Configuration

```typescript
const config = {
  apiKey: process.env.OPENAI_API_KEY,
  organization: process.env.OPENAI_ORGANIZATION,
  baseURL: process.env.OPENAI_BASE_URL,
  defaultQuery: { timeout: 30000 },
  defaultHeaders: {
    'User-Agent': 'harmony-protocol-js/0.1.0'
  }
};

const openai = new OpenAI(config);
```

## Testing

### Unit Tests

```typescript
import { jest } from '@jest/globals';

describe('OpenAI Integration', () => {
  const mockOpenAI = {
    completions: {
      create: jest.fn()
    }
  };

  test('should format conversation for OpenAI', async () => {
    const conversation = Conversation.fromMessages([
      Message.user('Hello')
    ]);

    const tokens = encoding.renderConversationForCompletion(conversation, Role.ASSISTANT);
    const text = encoding.decode(tokens);

    expect(text).toContain('<|start|>user<|message|>Hello<|end|>');
    expect(text).toContain('<|start|>assistant<|message|>');
  });

  test('should handle OpenAI streaming response', async () => {
    const mockStream = [
      { choices: [{ text: '<|start|>assistant<|message|>' }] },
      { choices: [{ text: 'Hello there!' }] },
      { choices: [{ text: '<|end|>' }] }
    ];

    // Test streaming logic
    const parser = new StreamableParser(encoding, Role.ASSISTANT);

    for (const chunk of mockStream) {
      parser.processText(chunk.choices[0].text);
    }

    const messages = parser.intoMessages();
    expect(messages).toHaveLength(1);
    expect(messages[0].getTextContent()).toBe('Hello there!');
  });
});
```

## Future Compatibility

When OpenAI releases native Harmony format support, you can update your integration:

```typescript
// Future native Harmony support
async function nativeHarmonyCompletion(conversation: Conversation) {
  const response = await openai.harmony.completions.create({
    model: 'gpt-4-harmony',
    conversation: conversation.toJSON(),  // Native Harmony format
    channels: ['analysis', 'final'],
    max_tokens: 2000
  });

  // Direct Harmony response - no parsing needed
  return response.messages;
}
```

This integration guide prepares your code for future Harmony-native OpenAI models while providing workarounds for current limitations.