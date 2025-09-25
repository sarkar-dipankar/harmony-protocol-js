/**
 * Simple working example to test the build
 */
import { get_encoding } from 'tiktoken';
export class SimpleHarmonyEncoding {
    tokenizer;
    constructor() {
        this.tokenizer = get_encoding('o200k_base');
    }
    encode(text) {
        const result = this.tokenizer.encode(text);
        return Array.from(result);
    }
    decode(tokens) {
        return this.tokenizer.decode(tokens);
    }
}
export var SimpleRole;
(function (SimpleRole) {
    SimpleRole["SYSTEM"] = "system";
    SimpleRole["USER"] = "user";
    SimpleRole["ASSISTANT"] = "assistant";
})(SimpleRole || (SimpleRole = {}));
export class SimpleMessage {
    role;
    content;
    constructor(role, content) {
        this.role = role;
        this.content = content;
    }
}
// Test it works
const encoding = new SimpleHarmonyEncoding();
const tokens = encoding.encode('Hello world');
const decoded = encoding.decode(tokens);
console.log('Tokens:', tokens.length, 'Text:', decoded);
