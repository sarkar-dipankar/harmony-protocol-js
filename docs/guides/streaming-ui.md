# Building Streaming UIs with Harmony Protocol

This guide shows how to build real-time chat interfaces that leverage the Harmony Protocol's streaming capabilities for enhanced user experiences.

## Overview

The Harmony Protocol's streaming parser enables you to:
- Display content as it arrives from the AI model
- Show different channels (analysis, commentary, final) separately
- Provide real-time feedback during long responses
- Handle connection interruptions gracefully

## Basic Streaming Setup

### HTML Structure

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Harmony Chat</title>
    <style>
        .chat-container { max-width: 800px; margin: 0 auto; }
        .message { margin: 10px 0; padding: 15px; border-radius: 8px; }
        .user { background: #e3f2fd; text-align: right; }
        .assistant { background: #f5f5f5; }
        .analysis { background: #fff3e0; border-left: 4px solid #ff9800; }
        .commentary { background: #e8f5e8; border-left: 4px solid #4caf50; }
        .final { background: #f3e5f5; border-left: 4px solid #9c27b0; }
        .streaming { opacity: 0.8; }
        .typing-indicator {
            display: inline-block;
            animation: pulse 1.5s infinite;
        }
        @keyframes pulse { 0%, 50%, 100% { opacity: 1; } 25%, 75% { opacity: 0.5; } }
    </style>
</head>
<body>
    <div class="chat-container">
        <div id="messages"></div>
        <div class="input-area">
            <input type="text" id="userInput" placeholder="Type your message...">
            <button id="sendButton">Send</button>
        </div>
    </div>
</body>
</html>
```

### JavaScript Implementation

```typescript
import {
  StreamableParser,
  loadHarmonyEncoding,
  Message,
  Conversation,
  Role,
  Channel,
  createSystemContent
} from '@harmony-protocol/core';

class HarmonyChatUI {
  private encoding: any;
  private parser: StreamableParser | null = null;
  private messagesContainer: HTMLElement;
  private currentStreamingElement: HTMLElement | null = null;
  private channelElements: Map<Channel, HTMLElement> = new Map();

  constructor() {
    this.encoding = loadHarmonyEncoding();
    this.messagesContainer = document.getElementById('messages')!;
    this.setupEventListeners();
  }

  private setupEventListeners() {
    const sendButton = document.getElementById('sendButton')!;
    const userInput = document.getElementById('userInput') as HTMLInputElement;

    sendButton.addEventListener('click', () => this.sendMessage());
    userInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.sendMessage();
    });
  }

  private async sendMessage() {
    const userInput = document.getElementById('userInput') as HTMLInputElement;
    const message = userInput.value.trim();

    if (!message) return;

    // Display user message
    this.displayMessage(message, 'user');
    userInput.value = '';

    // Start streaming response
    await this.streamResponse(message);
  }

  private displayMessage(content: string, type: string) {
    const messageEl = document.createElement('div');
    messageEl.className = `message ${type}`;
    messageEl.textContent = content;
    this.messagesContainer.appendChild(messageEl);
    this.scrollToBottom();
  }

  private async streamResponse(userMessage: string) {
    try {
      // Create conversation
      const conversation = Conversation.fromMessages([
        Message.system(
          createSystemContent()
            .withIdentity('Helpful Assistant')
            .withRequiredChannels(['analysis', 'final'])
            .build()
        ),
        Message.user(userMessage)
      ]);

      // Setup streaming
      this.parser = new StreamableParser(this.encoding, Role.ASSISTANT);
      this.setupStreamingContainers();

      // Call your AI service (replace with actual implementation)
      await this.callAIService(conversation);

    } catch (error) {
      this.displayError('Failed to get response: ' + error.message);
    }
  }

  private setupStreamingContainers() {
    // Create containers for different channels
    const streamingContainer = document.createElement('div');
    streamingContainer.className = 'message assistant streaming';
    this.messagesContainer.appendChild(streamingContainer);

    // Analysis channel
    const analysisEl = document.createElement('div');
    analysisEl.className = 'analysis';
    analysisEl.innerHTML = '<strong>Analysis:</strong> <span class="typing-indicator">●</span>';
    streamingContainer.appendChild(analysisEl);
    this.channelElements.set(Channel.ANALYSIS, analysisEl);

    // Final channel
    const finalEl = document.createElement('div');
    finalEl.className = 'final';
    finalEl.innerHTML = '<strong>Response:</strong> <span class="typing-indicator">●</span>';
    streamingContainer.appendChild(finalEl);
    this.channelElements.set(Channel.FINAL, finalEl);

    this.currentStreamingElement = streamingContainer;
    this.scrollToBottom();
  }

  private async callAIService(conversation: Conversation) {
    // This is a placeholder for your actual AI service call
    // Replace with your OpenAI, Azure, or local model integration

    const tokens = this.encoding.renderConversationForCompletion(conversation, Role.ASSISTANT);

    // Simulate streaming response
    await this.simulateStreamingResponse();

    // For real implementation, replace with:
    // const response = await fetch('/api/chat/stream', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ tokens })
    // });
    // await this.processStream(response.body);
  }

  private async simulateStreamingResponse() {
    // Simulated streaming response for demo
    const simulatedChunks = [
      '<|start|>assistant<|channel|>analysis<|message|>',
      'Let me think about this step by step. ',
      'This is a straightforward question that requires ',
      'careful consideration of the context.',
      '<|end|>',
      '<|start|>assistant<|channel|>final<|message|>',
      'Based on my analysis, here is the response: ',
      'I understand your question and here is my detailed answer ',
      'that addresses all the key points you raised.',
      '<|end|>'
    ];

    for (const chunk of simulatedChunks) {
      await new Promise(resolve => setTimeout(resolve, 200)); // Simulate network delay
      this.processStreamChunk(chunk);
    }

    this.finishStreaming();
  }

  private processStreamChunk(chunk: string) {
    if (!this.parser) return;

    try {
      this.parser.processText(chunk);

      // Get content delta for immediate UI updates
      const delta = this.parser.getLastContentDelta();
      if (delta) {
        this.updateStreamingContent(delta);
      }

      // Check for complete messages
      const messages = this.parser.getMessages();
      this.updateCompleteMessages(messages);

    } catch (error) {
      console.warn('Stream parsing error:', error);
    }
  }

  private updateStreamingContent(delta: string) {
    // Update the appropriate channel with new content
    const stats = this.parser?.getStats();

    if (stats?.lastChannel) {
      const channelEl = this.channelElements.get(stats.lastChannel);
      if (channelEl) {
        const contentSpan = channelEl.querySelector('.content') || this.createContentSpan(channelEl);
        contentSpan.textContent += delta;
        this.scrollToBottom();
      }
    }
  }

  private createContentSpan(channelEl: HTMLElement): HTMLElement {
    // Remove typing indicator
    const typingIndicator = channelEl.querySelector('.typing-indicator');
    if (typingIndicator) {
      typingIndicator.remove();
    }

    // Create content span
    const contentSpan = document.createElement('span');
    contentSpan.className = 'content';
    channelEl.appendChild(contentSpan);
    return contentSpan;
  }

  private updateCompleteMessages(messages: any[]) {
    // Update UI with complete messages
    for (const message of messages) {
      const channelEl = this.channelElements.get(message.channel);
      if (channelEl) {
        const contentSpan = channelEl.querySelector('.content');
        if (contentSpan) {
          contentSpan.textContent = message.getTextContent();
        }
      }
    }
  }

  private finishStreaming() {
    // Remove streaming indicators
    if (this.currentStreamingElement) {
      this.currentStreamingElement.classList.remove('streaming');

      // Remove any remaining typing indicators
      this.currentStreamingElement.querySelectorAll('.typing-indicator').forEach(el => {
        el.remove();
      });
    }

    // Clear streaming state
    this.parser = null;
    this.currentStreamingElement = null;
    this.channelElements.clear();
  }

  private displayError(message: string) {
    const errorEl = document.createElement('div');
    errorEl.className = 'message error';
    errorEl.style.background = '#ffebee';
    errorEl.style.color = '#c62828';
    errorEl.textContent = message;
    this.messagesContainer.appendChild(errorEl);
    this.scrollToBottom();
  }

  private scrollToBottom() {
    this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
  }
}

// Initialize the chat UI
document.addEventListener('DOMContentLoaded', () => {
  new HarmonyChatUI();
});
```

## React Implementation

### React Component

```typescript
import React, { useState, useEffect, useRef } from 'react';
import {
  StreamableParser,
  loadHarmonyEncoding,
  Message,
  Conversation,
  Role,
  Channel,
  createSystemContent
} from '@harmony-protocol/core';

interface StreamingMessage {
  id: string;
  content: string;
  channel: Channel;
  isStreaming: boolean;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  channels?: StreamingMessage[];
}

const HarmonyChatComponent: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const encoding = useRef(loadHarmonyEncoding());

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || isStreaming) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: input
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsStreaming(true);

    try {
      await streamResponse(input);
    } catch (error) {
      console.error('Streaming failed:', error);
      // Add error message
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'assistant',
        content: 'Sorry, I encountered an error processing your request.'
      }]);
    } finally {
      setIsStreaming(false);
    }
  };

  const streamResponse = async (userMessage: string) => {
    const conversation = Conversation.fromMessages([
      Message.system(
        createSystemContent()
          .withRequiredChannels(['analysis', 'final'])
          .build()
      ),
      Message.user(userMessage)
    ]);

    const parser = new StreamableParser(encoding.current, Role.ASSISTANT);
    const assistantMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'assistant',
      content: '',
      channels: [
        { id: 'analysis', content: '', channel: Channel.ANALYSIS, isStreaming: true },
        { id: 'final', content: '', channel: Channel.FINAL, isStreaming: true }
      ]
    };

    // Add initial assistant message
    setMessages(prev => [...prev, assistantMessage]);

    // Simulate streaming (replace with actual API call)
    const simulatedChunks = [
      '<|start|>assistant<|channel|>analysis<|message|>',
      'This question requires careful analysis. ',
      'Let me break it down step by step.',
      '<|end|>',
      '<|start|>assistant<|channel|>final<|message|>',
      'Here is my comprehensive response ',
      'that addresses your question thoroughly.',
      '<|end|>'
    ];

    for (const chunk of simulatedChunks) {
      await new Promise(resolve => setTimeout(resolve, 150));

      parser.processText(chunk);

      const delta = parser.getLastContentDelta();
      const completeMessages = parser.getMessages();

      // Update message with streaming content
      setMessages(prev => prev.map(msg => {
        if (msg.id === assistantMessage.id) {
          const updatedChannels = msg.channels?.map(channel => {
            const completeMessage = completeMessages.find(m => m.channel === channel.channel);

            return {
              ...channel,
              content: completeMessage ? completeMessage.getTextContent() : channel.content + (delta || ''),
              isStreaming: !completeMessage
            };
          });

          return { ...msg, channels: updatedChannels };
        }
        return msg;
      }));
    }

    // Finalize streaming
    const finalMessages = parser.intoMessages();
    setMessages(prev => prev.map(msg => {
      if (msg.id === assistantMessage.id) {
        const finalChannels = msg.channels?.map(channel => ({
          ...channel,
          isStreaming: false
        }));
        return { ...msg, channels: finalChannels };
      }
      return msg;
    }));
  };

  const renderMessage = (message: ChatMessage) => {
    if (message.role === 'user') {
      return (
        <div key={message.id} className="message user">
          {message.content}
        </div>
      );
    }

    return (
      <div key={message.id} className="message assistant">
        {message.channels ? (
          message.channels.map(channel => (
            <div key={channel.id} className={`channel ${channel.channel}`}>
              <strong>{channel.channel}:</strong>{' '}
              {channel.content}
              {channel.isStreaming && <span className="typing-indicator">●</span>}
            </div>
          ))
        ) : (
          <div>{message.content}</div>
        )}
      </div>
    );
  };

  return (
    <div className="chat-container">
      <div className="messages">
        {messages.map(renderMessage)}
        <div ref={messagesEndRef} />
      </div>

      <div className="input-area">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="Type your message..."
          disabled={isStreaming}
        />
        <button onClick={sendMessage} disabled={isStreaming || !input.trim()}>
          {isStreaming ? 'Streaming...' : 'Send'}
        </button>
      </div>
    </div>
  );
};

export default HarmonyChatComponent;
```

## Advanced Streaming Features

### Progress Indicators

```typescript
class StreamingProgressManager {
  private progressCallback: (progress: StreamingProgress) => void;

  constructor(callback: (progress: StreamingProgress) => void) {
    this.progressCallback = callback;
  }

  updateProgress(parser: StreamableParser) {
    const stats = parser.getStats();
    const progress: StreamingProgress = {
      totalMessages: stats.totalMessages,
      bufferSize: stats.bufferLength,
      channels: {
        analysis: stats.lastChannel === Channel.ANALYSIS,
        commentary: stats.lastChannel === Channel.COMMENTARY,
        final: stats.lastChannel === Channel.FINAL
      },
      isComplete: stats.totalMessages > 0 && stats.bufferLength === 0
    };

    this.progressCallback(progress);
  }
}

interface StreamingProgress {
  totalMessages: number;
  bufferSize: number;
  channels: Record<string, boolean>;
  isComplete: boolean;
}
```

### Connection Recovery

```typescript
class RobustStreamingClient {
  private parser: StreamableParser;
  private reconnectAttempts = 0;
  private maxReconnects = 3;

  constructor(encoding: any) {
    this.parser = new StreamableParser(encoding, Role.ASSISTANT);
  }

  async streamWithRetry(conversation: Conversation): Promise<Message[]> {
    while (this.reconnectAttempts < this.maxReconnects) {
      try {
        return await this.attemptStream(conversation);
      } catch (error) {
        this.reconnectAttempts++;
        console.warn(`Streaming attempt ${this.reconnectAttempts} failed:`, error);

        if (this.reconnectAttempts < this.maxReconnects) {
          await this.delay(1000 * this.reconnectAttempts); // Exponential backoff
        }
      }
    }

    throw new Error(`Failed to establish stream after ${this.maxReconnects} attempts`);
  }

  private async attemptStream(conversation: Conversation): Promise<Message[]> {
    // Your streaming implementation
    const response = await fetch('/api/stream', {
      method: 'POST',
      body: JSON.stringify({ conversation: conversation.toJSON() })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('No readable stream available');
    }

    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      const chunk = new TextDecoder().decode(value);
      this.parser.processText(chunk);
    }

    return this.parser.intoMessages();
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
```

### Channel-Specific UI Updates

```typescript
class ChannelManager {
  private channelElements: Map<Channel, HTMLElement> = new Map();
  private channelStates: Map<Channel, ChannelState> = new Map();

  constructor(container: HTMLElement) {
    this.setupChannels(container);
  }

  private setupChannels(container: HTMLElement) {
    const channels = [
      { channel: Channel.ANALYSIS, label: 'Thinking', icon: '🤔' },
      { channel: Channel.COMMENTARY, label: 'Commentary', icon: '💭' },
      { channel: Channel.FINAL, label: 'Response', icon: '💬' }
    ];

    channels.forEach(({ channel, label, icon }) => {
      const channelEl = document.createElement('div');
      channelEl.className = `channel ${channel}`;
      channelEl.innerHTML = `
        <div class="channel-header">
          <span class="icon">${icon}</span>
          <span class="label">${label}</span>
          <div class="progress-bar">
            <div class="progress-fill"></div>
          </div>
        </div>
        <div class="channel-content"></div>
      `;

      container.appendChild(channelEl);
      this.channelElements.set(channel, channelEl);
      this.channelStates.set(channel, {
        active: false,
        complete: false,
        content: ''
      });
    });
  }

  updateChannel(channel: Channel, content: string, isComplete: boolean = false) {
    const element = this.channelElements.get(channel);
    const state = this.channelStates.get(channel);

    if (!element || !state) return;

    // Update content
    const contentEl = element.querySelector('.channel-content') as HTMLElement;
    contentEl.textContent = content;

    // Update state
    state.active = !isComplete && content.length > 0;
    state.complete = isComplete;
    state.content = content;

    // Update UI classes
    element.classList.toggle('active', state.active);
    element.classList.toggle('complete', state.complete);

    // Update progress bar
    const progressFill = element.querySelector('.progress-fill') as HTMLElement;
    if (progressFill) {
      progressFill.style.width = state.complete ? '100%' : state.active ? '70%' : '0%';
    }
  }

  setChannelActive(channel: Channel, active: boolean) {
    const state = this.channelStates.get(channel);
    if (state) {
      state.active = active;
      const element = this.channelElements.get(channel);
      element?.classList.toggle('active', active);
    }
  }
}

interface ChannelState {
  active: boolean;
  complete: boolean;
  content: string;
}
```

## CSS Styling

```css
.chat-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  max-width: 800px;
  margin: 0 auto;
  background: white;
  border: 1px solid #e0e0e0;
}

.messages {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.message {
  padding: 15px 20px;
  border-radius: 12px;
  max-width: 80%;
}

.message.user {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  align-self: flex-end;
}

.message.assistant {
  background: #f8f9fa;
  border: 1px solid #e9ecef;
  align-self: flex-start;
}

.channel {
  margin: 8px 0;
  padding: 12px;
  border-radius: 8px;
  border-left: 4px solid;
  position: relative;
}

.channel.analysis {
  background: #fff8e1;
  border-left-color: #ff9800;
}

.channel.commentary {
  background: #e8f5e8;
  border-left-color: #4caf50;
}

.channel.final {
  background: #f3e5f5;
  border-left-color: #9c27b0;
}

.channel.active {
  animation: pulse 2s infinite;
}

.channel.complete {
  animation: none;
  opacity: 1;
}

.channel-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font-weight: bold;
  color: #555;
}

.progress-bar {
  flex: 1;
  height: 3px;
  background: #e0e0e0;
  border-radius: 2px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: currentColor;
  transition: width 0.3s ease;
  width: 0%;
}

.typing-indicator {
  display: inline-block;
  animation: blink 1.4s infinite;
  color: #666;
  font-weight: bold;
}

@keyframes blink {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0; }
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}

.input-area {
  display: flex;
  padding: 20px;
  border-top: 1px solid #e0e0e0;
  background: #fafafa;
}

.input-area input {
  flex: 1;
  padding: 12px 16px;
  border: 1px solid #ddd;
  border-radius: 24px;
  outline: none;
  font-size: 14px;
}

.input-area input:focus {
  border-color: #667eea;
}

.input-area button {
  margin-left: 12px;
  padding: 12px 24px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 24px;
  cursor: pointer;
  font-weight: bold;
}

.input-area button:disabled {
  background: #ccc;
  cursor: not-allowed;
}

.error {
  background: #ffebee !important;
  color: #c62828 !important;
  border-left-color: #f44336 !important;
}
```

This guide provides a complete foundation for building streaming UIs with the Harmony Protocol, including real-time updates, channel management, and error handling.