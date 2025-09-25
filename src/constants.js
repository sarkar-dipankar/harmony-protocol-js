/**
 * Constants and enums for the Harmony Protocol
 */

// Role hierarchy (ordered by priority)
export const Role = {
  SYSTEM: 'system',
  DEVELOPER: 'developer',
  USER: 'user',
  ASSISTANT: 'assistant',
  TOOL: 'tool'
};

// Reasoning effort levels
export const ReasoningLevel = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  ADAPTIVE: 'adaptive'
};

// Output channels
export const Channel = {
  FINAL: 'final',
  ANALYSIS: 'analysis',
  COMMENTARY: 'commentary'
};

// Harmony protocol tokens
export const HarmonyTokens = {
  START: '<|start|>',
  END: '<|end|>',
  MESSAGE: '<|message|>',
  ROLE: '<|role|>',
  CHANNEL: '<|channel|>',
  REASONING: '<|reasoning|>',
  TOOL_CALL: '<|tool_call|>',
  TOOL_RESULT: '<|tool_result|>'
};

// Encoding names
export const HarmonyEncodingName = {
  HARMONY_GPT_OSS: 'harmony_gpt_oss',
  O200K_HARMONY: 'o200k_harmony'
};

// Default configuration
export const DEFAULT_CONFIG = {
  reasoning: ReasoningLevel.MEDIUM,
  channels: [Channel.FINAL],
  encoding: HarmonyEncodingName.HARMONY_GPT_OSS,
  maxTokens: 4096,
  temperature: 0.7
};

// Channel priorities for parsing
export const CHANNEL_PRIORITY = {
  [Channel.FINAL]: 1,
  [Channel.ANALYSIS]: 2,
  [Channel.COMMENTARY]: 3
};

// Role validation
export const VALID_ROLES = Object.values(Role);
export const VALID_REASONING_LEVELS = Object.values(ReasoningLevel);
export const VALID_CHANNELS = Object.values(Channel);