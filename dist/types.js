/**
 * Core types for the Harmony Protocol
 */
// Role hierarchy (ordered by priority)
export var Role;
(function (Role) {
    Role["SYSTEM"] = "system";
    Role["DEVELOPER"] = "developer";
    Role["USER"] = "user";
    Role["ASSISTANT"] = "assistant";
    Role["TOOL"] = "tool";
})(Role || (Role = {}));
// Reasoning effort levels
export var ReasoningEffort;
(function (ReasoningEffort) {
    ReasoningEffort["LOW"] = "low";
    ReasoningEffort["MEDIUM"] = "medium";
    ReasoningEffort["HIGH"] = "high";
})(ReasoningEffort || (ReasoningEffort = {}));
// Output channels
export var Channel;
(function (Channel) {
    Channel["FINAL"] = "final";
    Channel["ANALYSIS"] = "analysis";
    Channel["COMMENTARY"] = "commentary";
})(Channel || (Channel = {}));
// Harmony encoding names
export var HarmonyEncodingName;
(function (HarmonyEncodingName) {
    HarmonyEncodingName["HARMONY_GPT_OSS"] = "harmony_gpt_oss";
})(HarmonyEncodingName || (HarmonyEncodingName = {}));
// Harmony protocol tokens
export const HARMONY_TOKENS = {
    START: '<|start|>',
    END: '<|end|>',
    MESSAGE: '<|message|>',
    CHANNEL: '<|channel|>',
    CALL: '<|call|>',
    RETURN: '<|return|>',
    CONSTRAIN: '<|constrain|>'
};
// Special token IDs (matching Rust implementation)
export const SPECIAL_TOKENS = {
    START: 200006,
    MESSAGE: 200008,
    END: 200007,
    CHANNEL: 200005,
    CALL: 200012,
    RETURN: 200002,
    CONSTRAIN: 200003
};
// Error types
export class HarmonyError extends Error {
    constructor(message) {
        super(message);
        this.name = 'HarmonyError';
    }
}
export class ParseError extends HarmonyError {
    constructor(message) {
        super(message);
        this.name = 'ParseError';
    }
}
export class RenderError extends HarmonyError {
    constructor(message) {
        super(message);
        this.name = 'RenderError';
    }
}
export class ValidationError extends HarmonyError {
    constructor(message) {
        super(message);
        this.name = 'ValidationError';
    }
}
