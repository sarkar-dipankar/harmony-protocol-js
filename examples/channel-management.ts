/**
 * Channel Management Example
 *
 * Demonstrates advanced usage of the multi-channel system in Harmony Protocol,
 * including channel routing, filtering, and analysis dropping behavior.
 */

import {
  Message,
  Conversation,
  Role,
  Channel,
  loadHarmonyEncoding,
  createSystemContent,
  ReasoningEffort
} from '../src/index.js';

async function main(): Promise<void> {
  console.log('📡 Harmony Protocol - Channel Management Example');
  console.log('===============================================');

  try {
    // Step 1: Create system content with specific channel requirements
    console.log('\n📋 Step 1: Configuring multi-channel system');

    const systemContent = createSystemContent()
      .withIdentity('Multi-Channel Reasoning Assistant')
      .withRequiredChannels(['analysis', 'commentary', 'final'])
      .withReasoningEffort(ReasoningEffort.HIGH)
      .build();

    const systemMessage = Message.system(systemContent);
    console.log('✓ Created system with required channels: analysis, commentary, final');

    // Step 2: Create conversation with multi-channel assistant responses
    console.log('\n💭 Step 2: Creating multi-channel conversation');

    const conversation = new Conversation([
      systemMessage,
      Message.user('Can you explain quantum computing and its potential impact on cybersecurity?')
    ]);

    // Simulate a comprehensive multi-channel response
    const analysisMessage1 = Message.assistant(
      'This is a complex topic that requires breaking down into several components: ' +
      '1) Understanding quantum mechanics principles, 2) How quantum computers work, ' +
      '3) Current cryptographic vulnerabilities, 4) Timeline for quantum threats.'
    ).withChannel(Channel.ANALYSIS);

    const commentaryMessage1 = Message.assistant(
      'I should provide both the technical explanation and the practical implications. ' +
      'This topic is highly relevant due to recent advances in quantum computing by ' +
      'companies like IBM, Google, and IonQ.'
    ).withChannel(Channel.COMMENTARY);

    const finalMessage1 = Message.assistant(
      'Quantum computing leverages quantum mechanical phenomena like superposition and ' +
      'entanglement to process information. Unlike classical bits that exist as 0 or 1, ' +
      'quantum bits (qubits) can exist in multiple states simultaneously.\n\n' +
      'For cybersecurity, this presents both opportunities and threats:\n\n' +
      '**Threats:**\n' +
      '- RSA and elliptic curve cryptography could be broken by Shor\'s algorithm\n' +
      '- Current encryption standards may become obsolete\n' +
      '- Timeline: 10-20 years for cryptographically relevant quantum computers\n\n' +
      '**Opportunities:**\n' +
      '- Quantum key distribution for unbreakable communication\n' +
      '- Post-quantum cryptography development\n' +
      '- Enhanced random number generation'
    ).withChannel(Channel.FINAL);

    conversation
      .addMessage(analysisMessage1)
      .addMessage(commentaryMessage1)
      .addMessage(finalMessage1);

    console.log('✓ Added multi-channel assistant response');

    // Step 3: Demonstrate channel filtering and analysis
    console.log('\n🔍 Step 3: Channel filtering and analysis');

    const analysisMessages = conversation.getMessagesByChannel(Channel.ANALYSIS);
    const commentaryMessages = conversation.getMessagesByChannel(Channel.COMMENTARY);
    const finalMessages = conversation.getMessagesByChannel(Channel.FINAL);

    console.log(`✓ Channel distribution:`);
    console.log(`  Analysis messages: ${analysisMessages.length}`);
    console.log(`  Commentary messages: ${commentaryMessages.length}`);
    console.log(`  Final messages: ${finalMessages.length}`);

    // Step 4: Demonstrate encoding with different channel options
    console.log('\n🎨 Step 4: Encoding with channel options');

    const encoding = loadHarmonyEncoding('o200k_base');

    // Render with all channels
    const allChannelsTokens = encoding.renderConversation(conversation);
    console.log(`✓ All channels rendering: ${allChannelsTokens.length} tokens`);

    // Render with analysis dropping (when final is present)
    const droppedAnalysisTokens = encoding.renderConversation(conversation, {
      drop_analysis_when_final_present: true
    });
    console.log(`✓ Analysis-dropped rendering: ${droppedAnalysisTokens.length} tokens`);
    console.log(`  Token reduction: ${allChannelsTokens.length - droppedAnalysisTokens.length} tokens`);

    // Step 5: Create a complex multi-turn channel conversation
    console.log('\n🔄 Step 5: Multi-turn channel conversation');

    // User follow-up question
    conversation.addMessage(
      Message.user('What specific steps should organizations take now to prepare for the quantum threat?')
    );

    // Multi-channel response to follow-up
    const analysisMessage2 = Message.assistant(
      'Organizations need both immediate and long-term strategies. Immediate: inventory current ' +
      'cryptographic implementations, assess quantum readiness, start pilot programs. ' +
      'Long-term: migrate to post-quantum cryptography, update security policies, train personnel.'
    ).withChannel(Channel.ANALYSIS);

    const commentaryMessage2 = Message.assistant(
      'This is a practical question that organizations are asking right now. NIST has already ' +
      'published post-quantum cryptography standards, so there are concrete steps available.'
    ).withChannel(Channel.COMMENTARY);

    const finalMessage2 = Message.assistant(
      'Here\'s a practical roadmap for quantum-safe preparation:\n\n' +
      '**Immediate Actions (0-6 months):**\n' +
      '1. Conduct cryptographic inventory audit\n' +
      '2. Identify critical systems using RSA/ECC\n' +
      '3. Establish quantum readiness team\n' +
      '4. Monitor NIST post-quantum standards\n\n' +
      '**Medium-term (6-24 months):**\n' +
      '1. Pilot post-quantum algorithms\n' +
      '2. Update security policies\n' +
      '3. Vendor quantum roadmap discussions\n' +
      '4. Staff training programs\n\n' +
      '**Long-term (2-10 years):**\n' +
      '1. Full migration to quantum-safe cryptography\n' +
      '2. Hybrid classical-quantum security models\n' +
      '3. Regular quantum threat assessments\n' +
      '4. Industry collaboration on standards'
    ).withChannel(Channel.FINAL);

    conversation
      .addMessage(analysisMessage2)
      .addMessage(commentaryMessage2)
      .addMessage(finalMessage2);

    console.log('✓ Added second multi-channel response');

    // Step 6: Channel-specific conversation analysis
    console.log('\n📊 Step 6: Advanced channel analysis');

    const updatedStats = conversation.getStats();
    console.log('✓ Updated conversation statistics:');
    console.log(`  Total messages: ${updatedStats.totalMessages}`);
    Object.entries(updatedStats.messagesByChannel).forEach(([channel, count]) => {
      if (count > 0) {
        console.log(`  ${channel} channel: ${count} messages`);
      }
    });

    // Calculate content distribution
    const totalContent = conversation.messages
      .filter(msg => msg.role === Role.ASSISTANT)
      .reduce((acc, msg) => acc + msg.getTextContent().length, 0);

    console.log('\n📏 Content distribution by channel:');
    [Channel.ANALYSIS, Channel.COMMENTARY, Channel.FINAL].forEach(channel => {
      const channelMessages = conversation.getMessagesByChannel(channel);
      const channelContent = channelMessages.reduce((acc, msg) => acc + msg.getTextContent().length, 0);
      const percentage = totalContent > 0 ? ((channelContent / totalContent) * 100).toFixed(1) : '0';
      console.log(`  ${channel}: ${channelContent} chars (${percentage}%)`);
    });

    // Step 7: Demonstrate channel workflow patterns
    console.log('\n🔄 Step 7: Channel workflow patterns');

    // Pattern 1: Analysis -> Commentary -> Final
    console.log('\n📋 Pattern 1: Sequential reasoning workflow');
    const sequentialConversation = new Conversation([
      systemMessage,
      Message.user('Should I invest in quantum computing stocks?')
    ]);

    const seqAnalysis = Message.assistant(
      'Investment analysis requires evaluating: market maturity, competitive landscape, ' +
      'technology timeline, regulatory environment, and risk factors.'
    ).withChannel(Channel.ANALYSIS);

    const seqCommentary = Message.assistant(
      'This is a speculative investment area with high risk/high reward potential. ' +
      'The user should understand their risk tolerance first.'
    ).withChannel(Channel.COMMENTARY);

    const seqFinal = Message.assistant(
      'Quantum computing investments are highly speculative but potentially lucrative. ' +
      'Consider: diversified quantum ETFs over individual stocks, limit to 1-5% of portfolio, ' +
      'focus on companies with commercial quantum applications, monitor IBM, Google, IonQ, Rigetti. ' +
      'Consult a financial advisor for personalized advice.'
    ).withChannel(Channel.FINAL);

    sequentialConversation
      .addMessage(seqAnalysis)
      .addMessage(seqCommentary)
      .addMessage(seqFinal);

    console.log('✓ Created sequential reasoning pattern');

    // Pattern 2: Multiple analysis cycles
    console.log('\n📋 Pattern 2: Iterative analysis workflow');
    const iterativeConversation = new Conversation([
      systemMessage,
      Message.user('How does quantum error correction work?')
    ]);

    const iter1Analysis = Message.assistant(
      'Quantum error correction is challenging because: 1) quantum states are fragile, ' +
      '2) measurement destroys quantum information, 3) errors occur continuously.'
    ).withChannel(Channel.ANALYSIS);

    const iter2Analysis = Message.assistant(
      'Key techniques: quantum error correction codes (like surface codes), ' +
      'syndrome measurement, logical vs physical qubits, threshold theorem.'
    ).withChannel(Channel.ANALYSIS);

    const iterFinal = Message.assistant(
      'Quantum error correction uses redundancy to protect quantum information. ' +
      'Multiple physical qubits encode one logical qubit. Errors are detected through ' +
      'syndrome measurements that don\'t disturb the logical state. Surface codes are ' +
      'most promising, requiring ~1000 physical qubits per logical qubit.'
    ).withChannel(Channel.FINAL);

    iterativeConversation
      .addMessage(iter1Analysis)
      .addMessage(iter2Analysis)
      .addMessage(iterFinal);

    console.log('✓ Created iterative analysis pattern');

    // Step 8: Channel filtering utilities
    console.log('\n🔧 Step 8: Channel filtering utilities');

    // Create filtered conversations
    const finalOnlyConversation = conversation.filter(msg =>
      msg.role !== Role.ASSISTANT || msg.channel === Channel.FINAL
    );

    const noAnalysisConversation = conversation.filter(msg =>
      msg.channel !== Channel.ANALYSIS
    );

    console.log('✓ Created filtered conversation views:');
    console.log(`  Final-only conversation: ${finalOnlyConversation.length()} messages`);
    console.log(`  No-analysis conversation: ${noAnalysisConversation.length()} messages`);
    console.log(`  Original conversation: ${conversation.length()} messages`);

    console.log('\n🎉 Channel management example completed successfully!');

    console.log('\n💡 Channel management best practices:');
    console.log('  1. Use analysis channel for reasoning and problem breakdown');
    console.log('  2. Use commentary channel for meta-information and context');
    console.log('  3. Use final channel for user-facing responses');
    console.log('  4. Consider dropping analysis when final responses are complete');
    console.log('  5. Filter channels based on audience (end-users vs developers)');
    console.log('  6. Monitor channel distribution for response quality');

  } catch (error) {
    console.error('❌ Channel management example failed:', error);
  }
}

// Run the example
main().catch(console.error);