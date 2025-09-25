/**
 * Basic tests for Harmony Protocol
 */
import { jest } from '@jest/globals';
import {
  HarmonyEncoder,
  HarmonyParser,
  Conversation,
  Message,
  Role,
  ReasoningLevel,
  Channel
} from '../src/index.js';

describe('Harmony Protocol Basic Tests', () => {

  describe('Message Creation', () => {
    test('should create system message', () => {
      const message = Message.system('You are an AI assistant');
      expect(message.role).toBe(Role.SYSTEM);
      expect(message.content).toBe('You are an AI assistant');
      expect(message.metadata).toBeDefined();
    });

    test('should create user message', () => {
      const message = Message.user('Hello, world!');
      expect(message.role).toBe(Role.USER);
      expect(message.content).toBe('Hello, world!');
    });

    test('should create assistant message with channels', () => {
      const message = Message.assistant('Final answer', {
        channels: {
          final: 'Final answer',
          analysis: 'Detailed reasoning'
        }
      });
      expect(message.role).toBe(Role.ASSISTANT);
      expect(message.metadata.channels).toBeDefined();
    });

    test('should validate role', () => {
      expect(() => new Message('invalid_role', 'content')).toThrow();
    });
  });

  describe('Conversation Management', () => {
    test('should create empty conversation', () => {
      const conversation = new Conversation();
      expect(conversation.messages).toHaveLength(0);
    });

    test('should add messages', () => {
      const conversation = new Conversation();
      conversation.addSystemMessage('System prompt');
      conversation.addUserMessage('User question');

      expect(conversation.messages).toHaveLength(2);
      expect(conversation.getSystemMessages()).toHaveLength(1);
      expect(conversation.getUserMessages()).toHaveLength(1);
    });

    test('should validate conversation structure', () => {
      const conversation = new Conversation([
        Message.system('System prompt'),
        Message.user('User question')
      ]);

      const validation = conversation.validate();
      expect(validation.isValid).toBe(true);
    });

    test('should fail validation without system message', () => {
      const conversation = new Conversation([
        Message.user('User question')
      ]);

      const validation = conversation.validate();
      expect(validation.isValid).toBe(false);
      expect(validation.errors).toContain('Conversation must contain at least one system message');
    });

    test('should calculate approximate token count', () => {
      const conversation = new Conversation([
        Message.system('System'),
        Message.user('Hello')
      ]);

      const tokenCount = conversation.getApproximateTokenCount();
      expect(tokenCount).toBeGreaterThan(0);
    });
  });

  describe('Harmony Encoding', () => {
    let encoder;
    let conversation;

    beforeEach(() => {
      encoder = new HarmonyEncoder();
      conversation = new Conversation([
        Message.system('You are a helpful assistant'),
        Message.user('What is 2+2?')
      ]);
    });

    test('should encode basic conversation', () => {
      const encoded = encoder.encodeConversation(conversation);

      expect(encoded).toContain('<|start|>system<|message|>');
      expect(encoded).toContain('<|start|>user<|message|>');
      expect(encoded).toContain('<|start|>assistant<|message|>');
      expect(encoded).toContain('You are a helpful assistant');
      expect(encoded).toContain('What is 2+2?');
    });

    test('should encode with high reasoning', () => {
      const encoded = encoder.encodeConversation(conversation, {
        reasoning: ReasoningLevel.HIGH
      });

      expect(encoded).toContain('<|reasoning|>high<|message|>');
      expect(encoded).toContain('Reasoning Mode: high');
    });

    test('should encode with multiple channels', () => {
      const encoded = encoder.encodeConversation(conversation, {
        channels: [Channel.FINAL, Channel.ANALYSIS, Channel.COMMENTARY]
      });

      expect(encoded).toContain('Valid Output Channels: final, analysis, commentary');
      expect(encoded).toContain('analysis: Internal reasoning');
    });

    test('should estimate token count', () => {
      const tokenCount = encoder.estimateTokenCount(conversation);
      expect(tokenCount).toBeGreaterThan(0);
    });

    test('should handle encoding errors gracefully', () => {
      const result = encoder.safeEncode(null);
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('Harmony Parsing', () => {
    let parser;

    beforeEach(() => {
      parser = new HarmonyParser();
    });

    test('should parse simple response', () => {
      const response = `<|start|>assistant<|message|>
Hello, how can I help you?
<|end|>`;

      const parsed = parser.parse(response);
      expect(parsed.success).toBe(true);
      expect(parsed.channels.final).toContain('Hello, how can I help you?');
    });

    test('should parse multi-channel response', () => {
      const response = `<|start|>assistant<|message|>
<|channel|>analysis<|message|>
Let me think about this step by step.
<|end|>

<|channel|>final<|message|>
The answer is 42.
<|end|>
<|end|>`;

      const parsed = parser.parse(response);
      expect(parsed.success).toBe(true);
      expect(parsed.channels.analysis).toContain('Let me think about this');
      expect(parsed.channels.final).toContain('The answer is 42');
    });

    test('should handle malformed responses', () => {
      const response = 'This is just plain text without harmony tokens';
      const parsed = parser.parse(response);

      expect(parsed.success).toBe(true);
      expect(parsed.channels.final).toBe(response.trim());
    });

    test('should extract final response', () => {
      const parsed = {
        channels: {
          final: 'Final answer',
          analysis: 'Reasoning'
        }
      };

      const final = parser.getFinalResponse(parsed);
      expect(final).toBe('Final answer');
    });

    test('should convert to message', () => {
      const parsed = {
        channels: {
          final: 'Hello',
          analysis: 'Thinking'
        },
        metadata: {
          reasoningLevel: 'high'
        }
      };

      const message = parser.toMessage(parsed);
      expect(message.role).toBe(Role.ASSISTANT);
      expect(message.content).toBe('Hello');
      expect(message.metadata.channels).toBeDefined();
    });
  });

  describe('Integration Tests', () => {
    test('should handle complete encode-parse cycle', () => {
      const conversation = new Conversation([
        Message.system('You are a math tutor'),
        Message.developer('Show your work step by step'),
        Message.user('What is 15% of 200?')
      ]);

      const encoder = new HarmonyEncoder();
      const encoded = encoder.encodeConversation(conversation, {
        reasoning: ReasoningLevel.HIGH,
        channels: [Channel.FINAL, Channel.ANALYSIS]
      });

      // Simulate model response
      const modelResponse = `<|start|>assistant<|message|>
<|reasoning|>high<|message|>
<|channel|>analysis<|message|>
To find 15% of 200:
15% = 0.15
200 × 0.15 = 30
<|end|>

<|channel|>final<|message|>
15% of 200 is 30.
<|end|>
<|end|>`;

      const parser = new HarmonyParser();
      const parsed = parser.parse(modelResponse);

      expect(parsed.success).toBe(true);
      expect(parsed.channels.final).toContain('15% of 200 is 30');
      expect(parsed.channels.analysis).toContain('15% = 0.15');
      expect(parsed.metadata.reasoningLevel).toBe('high');

      // Add response back to conversation
      const assistantMessage = parser.toMessage(parsed);
      conversation.addMessage(assistantMessage);

      expect(conversation.messages).toHaveLength(4);
      expect(conversation.getAssistantMessages()).toHaveLength(1);
    });
  });
});