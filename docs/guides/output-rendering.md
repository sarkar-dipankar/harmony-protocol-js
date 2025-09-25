# Output Rendering Guide

This guide covers the comprehensive rendering system in Harmony Protocol, which helps you format and display conversation outputs in various formats for different use cases.

## Overview

The Harmony Protocol rendering system provides:

- **Multiple Output Formats**: Text, Markdown, HTML, and structured data
- **Channel-Specific Rendering**: Show only analysis, commentary, or final responses
- **Custom Formatting Options**: Labels, truncation, timestamps, and more
- **Streaming Support**: Incremental rendering for real-time UIs
- **Export Capabilities**: JSON, CSV, and other structured formats

## Quick Start

### Basic Rendering Functions

```typescript
import {
  renderToText,
  renderToMarkdown,
  renderToHTML,
  renderFinalOnly,
  renderSummary
} from '@harmony-protocol/core';

// Simple text output
const text = renderToText(conversation);

// Markdown for documentation
const markdown = renderToMarkdown(conversation);

// HTML for web display
const html = renderToHTML(conversation);

// Only user-facing responses
const finalOnly = renderFinalOnly(conversation);

// Conversation summary
const summary = renderSummary(conversation);
```

### Advanced Rendering

```typescript
import { HarmonyRenderer } from '@harmony-protocol/core';

const renderer = new HarmonyRenderer({
  showChannels: true,
  showRoles: true,
  channelLabels: {
    analysis: '🤔 Analysis',
    commentary: '💭 Commentary',
    final: '💬 Response'
  },
  maxContentLength: 200,
  includeTimestamps: true
});

const output = renderer.renderConversation(conversation);
console.log(output.text);      // Formatted text
console.log(output.markdown);  // Markdown version
console.log(output.html);      // HTML version
console.log(output.structured); // Structured data
```

## Output Formats

### 1. Plain Text Output

Perfect for logs, debugging, and simple display:

```typescript
const renderer = new HarmonyRenderer({
  showRoles: true,
  showChannels: true,
  roleLabels: {
    user: 'User',
    assistant: 'AI'
  }
});

const text = renderer.renderConversation(conversation).text;
// Output:
// [User]: What is quantum computing?
//
// [AI][Analysis]: This requires explaining quantum mechanics principles...
//
// [AI][Response]: Quantum computing uses quantum bits (qubits)...
```

### 2. Markdown Output

Ideal for documentation, exports, and rich text display:

```typescript
const markdown = renderToMarkdown(conversation, {
  showChannels: true,
  channelLabels: {
    analysis: 'Thinking Process',
    final: 'Answer'
  }
});

// Output:
// **User**
//
// What is quantum computing?
//
// ---
//
// **Assistant** | *Thinking Process*
//
// This requires explaining quantum mechanics principles...
//
// ---
//
// **Assistant** | *Answer*
//
// Quantum computing uses quantum bits (qubits)...
```

### 3. HTML Output

Ready for web interfaces with CSS classes:

```typescript
const html = renderToHTML(conversation);
// Output:
// <div class="harmony-conversation">
//   <div class="message role-user">
//     <div class="message-header">
//       <span class="role">User</span>
//     </div>
//     <div class="message-content">What is quantum computing?</div>
//   </div>
//   <div class="message role-assistant channel-final">
//     <div class="message-header">
//       <span class="role">Assistant</span>
//       <span class="channel">Response</span>
//     </div>
//     <div class="message-content">Quantum computing uses...</div>
//   </div>
// </div>
```

### 4. Structured Data Output

For programmatic processing:

```typescript
const structured = renderer.renderConversation(conversation).structured;

// Access by channel
const analysisMessages = structured.channels.analysis;
const finalMessages = structured.channels.final;

// Access by role
const userMessages = structured.roles.user;
const assistantMessages = structured.roles.assistant;

// Statistics
console.log(`Total messages: ${structured.totalMessages}`);
console.log(`Total channels: ${structured.totalChannels}`);
```

## Channel-Specific Rendering

### Rendering Individual Channels

```typescript
import { renderChannel, Channel } from '@harmony-protocol/core';

// Get only analysis content
const analysisContent = renderChannel(conversation, Channel.ANALYSIS);

// Get only final responses
const finalContent = renderChannel(conversation, Channel.FINAL);

// Get commentary
const commentaryContent = renderChannel(conversation, Channel.COMMENTARY);
```

### Channel-Based Output

```typescript
const renderer = new HarmonyRenderer();
const channelOutputs = renderer.renderByChannel(conversation);

Object.entries(channelOutputs).forEach(([channel, output]) => {
  console.log(`${channel}: ${output.messageCount} messages`);
  console.log(output.combinedContent);
});
```

### Final-Only Rendering

For user-facing interfaces that don't need analysis:

```typescript
const finalOnly = renderFinalOnly(conversation, {
  showRoles: true,
  roleLabels: {
    user: 'You',
    assistant: 'AI'
  }
});

console.log(finalOnly.text); // Clean conversation without analysis
```

## Customization Options

### Custom Labels and Formatting

```typescript
const renderer = new HarmonyRenderer({
  channelLabels: {
    analysis: '🔍 Deep Dive',
    commentary: '📝 Notes',
    final: '✨ Final Answer'
  },
  roleLabels: {
    user: '👤 Human',
    assistant: '🤖 AI Assistant',
    system: '⚙️ System'
  },
  maxContentLength: 150,
  truncationSuffix: ' [...]',
  includeTimestamps: true
});
```

### Content Length Management

```typescript
// Truncate long messages
const shortRenderer = new HarmonyRenderer({
  maxContentLength: 100,
  truncationSuffix: '...'
});

// No length limit
const fullRenderer = new HarmonyRenderer({
  maxContentLength: Number.MAX_SAFE_INTEGER
});
```

## Streaming and Real-Time Updates

### Streaming Renderer

For real-time chat interfaces:

```typescript
import { StreamingRenderer } from '@harmony-protocol/core';

const streamingRenderer = new StreamingRenderer({
  showChannels: true,
  showRoles: false
});

// Process incremental updates
function handleConversationUpdate(newConversation: Conversation) {
  const result = streamingRenderer.renderIncremental(newConversation);

  if (result.hasChanges) {
    // Update UI with new content
    result.newContent.forEach(message => {
      updateChatUI(message);
    });
  }

  return result.fullOutput;
}
```

### Conversation Diffs

Track changes between conversation states:

```typescript
const renderer = new HarmonyRenderer();

function showConversationDiff(oldConv: Conversation, newConv: Conversation) {
  const diff = renderer.renderDiff(oldConv, newConv);

  console.log(`Added: ${diff.added.length} messages`);
  console.log(`Modified: ${diff.modified.length} messages`);
  console.log(`Unchanged: ${diff.unchanged.length} messages`);

  diff.added.forEach(msg => {
    console.log(`+ [${msg.role}${msg.channel ? '/' + msg.channel : ''}]: ${msg.content}`);
  });
}
```

## Use Case Examples

### 1. Chat Interface

Clean, user-friendly format:

```typescript
const chatRenderer = new HarmonyRenderer({
  showChannels: false,  // Hide internal processing
  showRoles: true,
  roleLabels: {
    user: 'You',
    assistant: 'Assistant'
  }
});

// Filter to final responses only
const chatMessages = conversation.messages.filter(msg =>
  msg.role === Role.USER ||
  (msg.role === Role.ASSISTANT && msg.channel === Channel.FINAL)
);

const chatOutput = chatRenderer.renderConversation(
  new Conversation(chatMessages)
);
```

### 2. Debug/Development View

Show everything for debugging:

```typescript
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
```

### 3. Documentation Export

Clean Markdown for documentation:

```typescript
const docRenderer = new HarmonyRenderer({
  showChannels: true,
  showRoles: false,  // Cleaner for docs
  channelLabels: {
    analysis: 'Reasoning',
    final: 'Response'
  }
});

const markdown = docRenderer.renderConversation(conversation).markdown;
// Save to file or display in documentation
```

### 4. Analytics Dashboard

Structured data for analysis:

```typescript
const structured = renderer.renderConversation(conversation).structured;

// Generate analytics
const analytics = {
  totalMessages: structured.totalMessages,
  averageMessageLength: structured.messages.reduce((sum, msg) =>
    sum + msg.originalLength, 0) / structured.totalMessages,
  channelDistribution: Object.entries(structured.channels).map(([channel, messages]) => ({
    channel,
    count: messages.length,
    totalLength: messages.reduce((sum, msg) => sum + msg.originalLength, 0)
  }))
};
```

## Export Formats

### JSON Export

```typescript
function exportConversationJSON(conversation: Conversation) {
  const renderer = new HarmonyRenderer();
  const rendered = renderer.renderConversation(conversation);

  return {
    conversation: conversation.toJSON(),
    rendered: {
      text: rendered.text,
      markdown: rendered.markdown,
      html: rendered.html
    },
    statistics: rendered.structured,
    exportedAt: new Date().toISOString()
  };
}
```

### CSV Export

```typescript
function exportConversationCSV(conversation: Conversation) {
  const renderer = new HarmonyRenderer();
  const structured = renderer.renderConversation(conversation).structured;

  const headers = ['Role', 'Channel', 'Content', 'Length', 'Truncated'];
  const rows = structured.messages.map(msg => [
    msg.role,
    msg.channel || 'none',
    msg.content.replace(/"/g, '""'), // Escape quotes
    msg.originalLength.toString(),
    msg.truncated.toString()
  ]);

  return [headers, ...rows]
    .map(row => row.map(cell => `"${cell}"`).join(','))
    .join('\n');
}
```

## Performance Considerations

### Efficient Rendering

```typescript
// Reuse renderer instances
const globalRenderer = new HarmonyRenderer({
  showChannels: true,
  showRoles: true
});

// Cache rendered output if conversation doesn't change
const renderCache = new Map<string, RenderedOutput>();

function efficientRender(conversation: Conversation): RenderedOutput {
  const key = JSON.stringify(conversation.toJSON());

  if (renderCache.has(key)) {
    return renderCache.get(key)!;
  }

  const rendered = globalRenderer.renderConversation(conversation);
  renderCache.set(key, rendered);
  return rendered;
}
```

### Memory Management

```typescript
// Clear cache periodically
setInterval(() => {
  if (renderCache.size > 1000) {
    renderCache.clear();
  }
}, 300000); // Every 5 minutes

// Use streaming renderer for large conversations
const streamingRenderer = new StreamingRenderer();
// Automatically manages state and memory
```

## CSS Styling for HTML Output

```css
.harmony-conversation {
  max-width: 800px;
  margin: 0 auto;
  font-family: system-ui, -apple-system, sans-serif;
}

.message {
  margin: 16px 0;
  padding: 16px;
  border-radius: 8px;
  border-left: 4px solid transparent;
}

.role-user {
  background: #e3f2fd;
  border-left-color: #2196f3;
  margin-left: 20%;
}

.role-assistant {
  background: #f5f5f5;
  border-left-color: #4caf50;
  margin-right: 20%;
}

.channel-analysis {
  background: #fff8e1;
  border-left-color: #ff9800;
}

.channel-commentary {
  background: #e8f5e8;
  border-left-color: #4caf50;
}

.channel-final {
  background: #f3e5f5;
  border-left-color: #9c27b0;
}

.message-header {
  display: flex;
  gap: 12px;
  margin-bottom: 8px;
  font-size: 0.9em;
  font-weight: 600;
  color: #666;
}

.message-content {
  line-height: 1.6;
  white-space: pre-wrap;
}

.message-meta {
  margin-top: 8px;
  font-size: 0.8em;
  color: #999;
  font-style: italic;
}
```

## Best Practices

1. **Choose the Right Format**: Use text for logs, Markdown for docs, HTML for UIs
2. **Filter Appropriately**: Show only relevant channels for each audience
3. **Cache Rendered Output**: Reuse rendered content when conversations don't change
4. **Handle Long Content**: Set appropriate length limits for different contexts
5. **Use Streaming**: For real-time interfaces, use the streaming renderer
6. **Customize Labels**: Make channel and role labels meaningful for your users
7. **Consider Performance**: Large conversations may need pagination or lazy loading

## Error Handling

```typescript
try {
  const output = renderer.renderConversation(conversation);
  console.log(output.text);
} catch (error) {
  if (error instanceof ValidationError) {
    console.error('Invalid conversation structure:', error.message);
  } else {
    console.error('Rendering failed:', error);
  }

  // Fallback to simple rendering
  const fallback = conversation.messages
    .map(msg => `${msg.role}: ${msg.getTextContent()}`)
    .join('\n\n');
  console.log(fallback);
}
```

This comprehensive rendering system gives you full control over how Harmony Protocol conversations are displayed and exported, supporting everything from simple chat interfaces to complex analytics dashboards.