# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is the Node.js/TypeScript implementation of OpenAI's Harmony Protocol - a structured conversation format for AI interactions. The library provides conversation formatting, token encoding/decoding, streaming support, tool integration, and comprehensive output rendering capabilities. It's designed to be 100% API-compatible with the Rust implementation.

**Key Architecture Concepts:**
- **Protocol Layer**: Harmony uses special tokens (`<|start|>`, `<|message|>`, `<|end|>`, `<|channel|>`) to structure conversations
- **Multi-Channel System**: AI responses can be structured across 3 channels - `analysis` (internal reasoning), `commentary` (meta-information), and `final` (user-facing responses)
- **Role-Based Messages**: 5 roles supported - `system`, `developer`, `user`, `assistant`, `tool`
- **Token Integration**: Built on tiktoken for OpenAI-compatible tokenization with special token support (IDs: 200006, 200008, 200007, etc.)

## Development Commands

### Build & Development
```bash
npm run build          # Compile TypeScript to dist/
npm run dev           # Watch mode compilation
npm run lint          # ESLint on src/
npm run format        # Prettier formatting
npm run docs          # Generate TypeDoc documentation
```

### Testing
```bash
npm test              # Run Jest test suite
npm test -- --watch  # Watch mode testing
```

### Examples (must build first)
```bash
npm run example:basic      # Core functionality demo
npm run example:streaming  # Real-time parsing demo
npm run example:tools      # Tool integration demo
npm run example:channels   # Multi-channel workflow demo
npm run example:rendering  # Output formatting demo
```

## Core Architecture

### Module Structure
- **`src/types.ts`** - Core enums, constants, and type definitions (Role, Channel, special tokens)
- **`src/message.ts`** - Message class with factory methods and fluent API
- **`src/conversation.ts`** - Conversation container with validation and filtering
- **`src/encoding.ts`** - HarmonyEncoding class for token operations and tiktoken integration
- **`src/streaming.ts`** - StreamableParser for real-time token processing
- **`src/tools.ts`** - Tool system with namespaces and validation (browser, python, custom tools)
- **`src/renderers.ts`** - Comprehensive rendering system (text, markdown, HTML, JSON export)
- **`src/index.ts`** - Public API exports and default export object

### Key Design Patterns

**Factory Pattern for Messages:**
```typescript
Message.user('text')           // Creates user message
Message.system(systemContent)  // Creates system message with configuration
Message.assistant('text').withChannel(Channel.FINAL)  // Fluent API
```

**Builder Pattern for Complex Objects:**
```typescript
createSystemContent()
  .withIdentity('Assistant Name')
  .withRequiredChannels(['analysis', 'final'])
  .withBrowserTool()
  .build()
```

**Token Rendering Pipeline:**
1. `Conversation` → `HarmonyEncoding.renderConversation()` → tokens (number[])
2. Tokens → AI Model → response tokens
3. Response tokens → `HarmonyEncoding.parseMessagesFromCompletionTokens()` → structured Messages

**Streaming Architecture:**
- `StreamableParser` maintains internal state across chunks
- Provides real-time content deltas for UI updates
- Handles malformed/incomplete token sequences gracefully
- Can process both text chunks and individual tokens

### Channel System Logic
- **System Configuration**: Define which channels AI should use via `SystemContent.required_channels`
- **Message Routing**: Assistant messages tagged with `.withChannel(Channel.X)`
- **Filtering**: Conversations can be filtered by channel for different display contexts
- **Token Optimization**: `drop_analysis_when_final_present` reduces token usage by omitting analysis when final response exists

### Tool Integration Architecture
- **Namespace-based**: Tools organized in namespaces (browser, python, custom) to prevent naming conflicts
- **JSON Schema Validation**: Tool parameters validated against OpenAPI-style schemas
- **Built-in Namespaces**: Pre-configured tool collections for common use cases
- **Tool Call Builder**: Fluent API for constructing complex tool call sequences

### Rendering System Design
- **Multiple Output Formats**: Single `renderConversation()` call produces text, markdown, HTML, and structured data
- **Channel-Specific Rendering**: Extract and format content from individual channels
- **Streaming Renderer**: Optimized for incremental updates in real-time UIs
- **Export Capabilities**: JSON and CSV export for analytics and data persistence

## Important Implementation Details

### Token Handling
- Tokens are **number arrays**, not strings - always use `encoding.decode(tokens)` to get text
- Special tokens have specific IDs (e.g., `<|start|>` = 200006) that must be preserved
- tiktoken integration requires `Array.from()` conversion for proper token array handling

### Memory Management
- **Reuse encoding instances** - `loadHarmonyEncoding()` is expensive, create once and reuse
- **Streaming parser manages state** - automatically handles memory for large conversations
- **Conversation windowing** - implement token limits by keeping recent messages + system message

### Validation Requirements
- Always validate conversations with `conversation.validate()` before encoding
- System messages must specify required channels for proper AI behavior
- Tool descriptions must follow naming rules (alphanumeric + underscores only)

### Error Handling
- Typed error hierarchy: `HarmonyError` → `ParseError`, `RenderError`, `ValidationError`
- Streaming parser continues operation despite individual chunk errors
- Include validation errors in user feedback for better debugging

## Configuration Notes

- **TypeScript**: ES2022 target, ESNext modules, strict mode enabled
- **Jest**: Configured for ESM with ts-jest preset
- **tiktoken**: Only external dependency, handles OpenAI tokenization
- **Node.js**: Requires >=18.0.0 for ESM support and modern JavaScript features

The library prioritizes TypeScript type safety, performance optimization for large conversations, and seamless integration with OpenAI-compatible models while maintaining 100% compatibility with the Rust reference implementation.