/**
 * Simple working example to test the build
 */
import { get_encoding } from 'tiktoken';

export class SimpleHarmonyEncoding {
  private tokenizer: any;

  constructor() {
    this.tokenizer = get_encoding('o200k_base');
  }

  encode(text: string): number[] {
    const result = this.tokenizer.encode(text);
    return Array.from(result);
  }

  decode(tokens: number[]): string {
    return this.tokenizer.decode(tokens);
  }
}

export enum SimpleRole {
  SYSTEM = 'system',
  USER = 'user',
  ASSISTANT = 'assistant'
}

export class SimpleMessage {
  constructor(public role: SimpleRole, public content: string) {}
}

// Test it works
const encoding = new SimpleHarmonyEncoding();
const tokens = encoding.encode('Hello world');
const decoded = encoding.decode(tokens);
console.log('Tokens:', tokens.length, 'Text:', decoded);