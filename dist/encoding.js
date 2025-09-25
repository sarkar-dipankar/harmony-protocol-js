/**
 * Harmony Encoding - Core encoding/decoding functionality
 */
import { get_encoding } from 'tiktoken';
import { Role, Channel, HARMONY_TOKENS, SPECIAL_TOKENS, ParseError, RenderError } from './types.js';
import { Message } from './message.js';
export class HarmonyEncoding {
    tokenizer;
    name;
    maxContextTokens;
    maxMessageTokens;
    constructor(encodingName = 'o200k_base') {
        this.name = encodingName;
        this.tokenizer = get_encoding(encodingName);
        this.maxContextTokens = 1048576; // 1M tokens
        this.maxMessageTokens = 524288; // 512K tokens
    }
    /**
     * Get the encoding name
     */
    getName() {
        return this.name;
    }
    /**
     * Get the tokenizer name
     */
    getTokenizerName() {
        return this.tokenizer.name || 'unknown';
    }
    /**
     * Get max message tokens
     */
    getMaxMessageTokens() {
        return this.maxMessageTokens;
    }
    /**
     * Get max context tokens
     */
    getMaxContextTokens() {
        return this.maxContextTokens;
    }
    /**
     * Render a conversation to tokens
     */
    renderConversation(conversation, options) {
        const tokens = [];
        // Validate conversation
        const validation = conversation.validate();
        if (!validation.isValid) {
            throw new RenderError(`Invalid conversation: ${validation.errors.join(', ')}`);
        }
        // Render each message
        for (const message of conversation.messages) {
            tokens.push(...this.renderMessage(message, options));
        }
        return tokens;
    }
    /**
     * Render a conversation for completion by adding assistant start token
     */
    renderConversationForCompletion(conversation, role, options) {
        const tokens = this.renderConversation(conversation, options);
        // Add start token for the completing role
        tokens.push(SPECIAL_TOKENS.START);
        tokens.push(...Array.from(this.tokenizer.encode(role)));
        tokens.push(SPECIAL_TOKENS.MESSAGE);
        return tokens;
    }
    /**
     * Render a conversation for training by adding return token
     */
    renderConversationForTraining(conversation, options) {
        const tokens = this.renderConversation(conversation, options);
        tokens.push(SPECIAL_TOKENS.RETURN);
        return tokens;
    }
    /**
     * Render a single message to tokens
     */
    renderMessage(message, options) {
        const tokens = [];
        // Start token
        tokens.push(SPECIAL_TOKENS.START);
        // Role
        tokens.push(...Array.from(this.tokenizer.encode(message.role)));
        // Channel (if present)
        if (message.channel) {
            tokens.push(SPECIAL_TOKENS.CHANNEL);
            tokens.push(...Array.from(this.tokenizer.encode(message.channel)));
        }
        // Message content start
        tokens.push(SPECIAL_TOKENS.MESSAGE);
        // Content
        const contentText = message.getTextContent();
        tokens.push(...Array.from(this.tokenizer.encode(contentText)));
        // End token
        tokens.push(SPECIAL_TOKENS.END);
        return tokens;
    }
    /**
     * Parse messages from completion tokens
     */
    parseMessagesFromCompletionTokens(tokens, expectedRole) {
        const decoded = this.tokenizer.decode(new Uint32Array(tokens));
        const text = new TextDecoder().decode(decoded);
        return this.parseMessagesFromText(text, expectedRole);
    }
    /**
     * Parse messages from text using harmony format
     */
    parseMessagesFromText(text, expectedRole) {
        const messages = [];
        // Split by start tokens
        const parts = text.split(HARMONY_TOKENS.START);
        for (const part of parts) {
            if (!part.trim())
                continue;
            try {
                const message = this.parseMessagePart(part, expectedRole);
                if (message) {
                    messages.push(message);
                }
            }
            catch (error) {
                // Continue parsing even if one message fails
                console.warn('Failed to parse message part:', error);
            }
        }
        return messages;
    }
    /**
     * Parse a single message part
     */
    parseMessagePart(part, expectedRole) {
        // Extract role
        const messageIndex = part.indexOf(HARMONY_TOKENS.MESSAGE);
        if (messageIndex === -1)
            return null;
        const headerPart = part.substring(0, messageIndex);
        const contentPart = part.substring(messageIndex + HARMONY_TOKENS.MESSAGE.length);
        // Parse role
        const roleMatch = headerPart.match(/^([^<]+)/);
        if (!roleMatch)
            return null;
        const roleStr = roleMatch[1].trim();
        let role;
        try {
            role = this.parseRole(roleStr);
        }
        catch {
            if (expectedRole) {
                role = expectedRole;
            }
            else {
                return null;
            }
        }
        // Parse channel (if present)
        let channel;
        const channelMatch = headerPart.match(new RegExp(`${HARMONY_TOKENS.CHANNEL}([^<]+)`));
        if (channelMatch) {
            try {
                channel = this.parseChannel(channelMatch[1].trim());
            }
            catch {
                // Channel parsing failed, continue without channel
            }
        }
        // Extract content (remove end token if present)
        let content = contentPart;
        const endIndex = content.lastIndexOf(HARMONY_TOKENS.END);
        if (endIndex !== -1) {
            content = content.substring(0, endIndex);
        }
        const message = new Message({ role, content: content.trim() });
        if (channel) {
            message.withChannel(channel);
        }
        return message;
    }
    /**
     * Parse a role string
     */
    parseRole(roleStr) {
        const normalizedRole = roleStr.toLowerCase();
        switch (normalizedRole) {
            case 'system': return Role.SYSTEM;
            case 'developer': return Role.DEVELOPER;
            case 'user': return Role.USER;
            case 'assistant': return Role.ASSISTANT;
            case 'tool': return Role.TOOL;
            default:
                throw new ParseError(`Unknown role: ${roleStr}`);
        }
    }
    /**
     * Parse a channel string
     */
    parseChannel(channelStr) {
        const normalizedChannel = channelStr.toLowerCase();
        switch (normalizedChannel) {
            case 'final': return Channel.FINAL;
            case 'analysis': return Channel.ANALYSIS;
            case 'commentary': return Channel.COMMENTARY;
            default:
                throw new ParseError(`Unknown channel: ${channelStr}`);
        }
    }
    /**
     * Count tokens in text
     */
    countTokens(text) {
        return this.tokenizer.encode(text).length;
    }
    /**
     * Encode text to tokens
     */
    encode(text) {
        return Array.from(this.tokenizer.encode(text));
    }
    /**
     * Decode tokens to text
     */
    decode(tokens) {
        const decoded = this.tokenizer.decode(new Uint32Array(tokens));
        return new TextDecoder().decode(decoded);
    }
    /**
     * Get special token ID
     */
    getSpecialToken(tokenName) {
        return SPECIAL_TOKENS[tokenName];
    }
    /**
     * Check if analysis should be dropped when final is present
     */
    shouldDropAnalysis(messages, options) {
        if (options?.drop_analysis_when_final_present === false) {
            return false;
        }
        const hasFinal = messages.some(msg => msg.channel === Channel.FINAL);
        const hasAnalysis = messages.some(msg => msg.channel === Channel.ANALYSIS);
        return hasFinal && hasAnalysis;
    }
    /**
     * Filter messages based on options
     */
    filterMessages(messages, options) {
        let filtered = [...messages];
        // Drop analysis when final is present (if enabled)
        if (this.shouldDropAnalysis(filtered, options)) {
            filtered = filtered.filter(msg => msg.channel !== Channel.ANALYSIS);
        }
        return filtered;
    }
    /**
     * Dispose of the tokenizer resources
     */
    dispose() {
        this.tokenizer.free();
    }
}
/**
 * Load a harmony encoding by name
 */
export function loadHarmonyEncoding(encodingName = 'o200k_base') {
    return new HarmonyEncoding(encodingName);
}
/**
 * Default harmony encoding
 */
export const DEFAULT_HARMONY_ENCODING = loadHarmonyEncoding();
