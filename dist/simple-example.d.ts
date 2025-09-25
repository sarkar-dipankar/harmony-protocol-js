export declare class SimpleHarmonyEncoding {
    private tokenizer;
    constructor();
    encode(text: string): number[];
    decode(tokens: number[]): string;
}
export declare enum SimpleRole {
    SYSTEM = "system",
    USER = "user",
    ASSISTANT = "assistant"
}
export declare class SimpleMessage {
    role: SimpleRole;
    content: string;
    constructor(role: SimpleRole, content: string);
}
