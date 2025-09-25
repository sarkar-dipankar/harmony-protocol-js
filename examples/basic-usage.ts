/**
 * Basic usage example for the Harmony Protocol Node.js library
 *
 * ⚠️ IMPORTANT: This library does NOT include an AI model.
 * You need to integrate with OpenAI's API or compatible model that understands
 * the Harmony format tokens (<|start|>, <|message|>, <|end|>, etc.).
 *
 * This example demonstrates the fundamental operations:
 * - Creating messages and conversations
 * - Loading encodings
 * - Rendering conversations to tokens (ready for OpenAI model)
 * - What you need to do next: Send tokens to model, get response tokens
 */

import {
  Message,
  Conversation,
  Role,
  Channel,
  loadHarmonyEncoding,
  HarmonyEncodingName,
  createSystemContent,
  ReasoningEffort
} from '../src/index.js';

async function main(): Promise<void> {
  console.log('🦀 Harmony Protocol Node.js - Basic Usage Example');
  console.log('==================================================');

  // Step 1: Create messages
  console.log('\n📝 Step 1: Creating messages');

  const systemContent = createSystemContent()
    .withIdentity('Example Assistant')
    .withRequiredChannels(['analysis', 'commentary', 'final'])
    .withReasoningEffort(ReasoningEffort.MEDIUM)
    .build();

  const systemMsg = Message.system(systemContent);
  console.log('✓ Created system message with identity and channels');

  const userMsg = Message.user('Hello, world!');
  console.log('✓ Created user message: "Hello, world!"');

  const assistantMsg = Message.assistant('Hello! How can I help you today?')
    .withChannel(Channel.FINAL);
  console.log('✓ Created assistant message with "final" channel');

  // Step 2: Create conversation
  console.log('\n💬 Step 2: Creating conversation');
  const conversation = Conversation.fromMessages([systemMsg, userMsg, assistantMsg]);
  console.log(`✓ Created conversation with ${conversation.length()} messages`);

  // Step 3: Load encoding
  console.log('\n🔧 Step 3: Loading encoding');
  try {
    const encoding = loadHarmonyEncoding('o200k_base');
    console.log('✅ Successfully loaded encoding:', encoding.getName());
    console.log('   Tokenizer:', encoding.getTokenizerName());
    console.log('   Max tokens:', encoding.getMaxMessageTokens().toLocaleString());

    // Step 4: Render conversation
    console.log('\n🎨 Step 4: Rendering conversation');

    // Basic rendering
    const tokens = encoding.renderConversation(conversation);
    console.log(`✓ Rendered conversation to ${tokens.length} tokens`);

    // Render for completion
    const completionTokens = encoding.renderConversationForCompletion(
      conversation,
      Role.ASSISTANT
    );
    console.log(`✓ Rendered for completion: ${completionTokens.length} tokens`);

    // Render for training
    const trainingTokens = encoding.renderConversationForTraining(conversation);
    console.log(`✓ Rendered for training: ${trainingTokens.length} tokens`);

    // Display first few tokens as example
    console.log('\n📊 Token preview (first 10 tokens ready for OpenAI):');
    for (let i = 0; i < Math.min(10, tokens.length); i++) {
      console.log(`  ${i}: ${tokens[i]}`);
    }
    if (tokens.length > 10) {
      console.log(`  ... and ${tokens.length - 10} more tokens`);
    }

    // Demonstrate parsing
    console.log('\n🔄 Step 5: Parsing demonstration');
    const decodedText = encoding.decode(completionTokens);
    console.log('✓ Decoded tokens back to text:');
    console.log('---');
    console.log(decodedText);
    console.log('---');

    const parsedMessages = encoding.parseMessagesFromCompletionTokens(
      completionTokens,
      Role.ASSISTANT
    );
    console.log(`✓ Parsed back to ${parsedMessages.length} messages`);

    console.log('\n🎯 NEXT STEPS (You need to implement):');
    console.log('  1. Send these tokens to OpenAI\'s API (or compatible model)');
    console.log('  2. Receive response tokens from the model');
    console.log('  3. Use this library to parse response tokens back to messages');
    console.log('  Example:');
    console.log('     const messages = encoding.parseMessagesFromCompletionTokens(');
    console.log('       responseTokens, Role.ASSISTANT');
    console.log('     );');

    console.log('\n🎉 Basic usage example completed successfully!');

  } catch (error) {
    console.log('⚠️  Encoding operation failed');
    console.log('   Error:', (error as Error).message);
    console.log('   This might be expected in some environments.');
    console.log('   The conversation structure was created successfully!');
  }

  // Step 6: Conversation validation and statistics
  console.log('\n📊 Step 6: Conversation analysis');
  const validation = conversation.validate();
  console.log(`✓ Conversation validation: ${validation.isValid ? 'PASSED' : 'FAILED'}`);
  if (!validation.isValid) {
    console.log('   Validation errors:', validation.errors);
  }

  const stats = conversation.getStats();
  console.log('✓ Conversation statistics:');
  console.log(`   Total messages: ${stats.totalMessages}`);
  console.log('   Messages by role:');
  Object.entries(stats.messagesByRole).forEach(([role, count]) => {
    if (count > 0) {
      console.log(`     ${role}: ${count}`);
    }
  });
  console.log('   Messages by channel:');
  Object.entries(stats.messagesByChannel).forEach(([channel, count]) => {
    if (count > 0) {
      console.log(`     ${channel}: ${count}`);
    }
  });
}

// Run the example
main().catch(console.error);