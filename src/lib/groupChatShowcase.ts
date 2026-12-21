// Local showcase copy shared by the Circle conversation and its Play cards.
// These IDs never enter the database; showcase mode controls where they appear.
export const groupChatPlayCards = {
  dare: {
    chatId: 'demo-chat-dare',
    playId: 'local-dare-preview-sneha-reel',
    sourceId: 'demo-chat-reel-nope',
    sourceAuthor: 'Sneha',
    sourceText: 'Absolutely not. That towel transition was lockdown me.',
    author: 'Kabir',
    statement: 'Sneha, recreate that 2020 reel and drop it here.',
  },
  prediction: {
    chatId: 'demo-chat-prediction',
    playId: 'local-chat-arrival-prediction-preview',
    sourceId: 'demo-chat-arrival-claim',
    sourceAuthor: 'Arjun',
    sourceText: "Haan haan, 8 sharp. I'll leave before you start the '5 mins' jokes.",
    author: 'Maya',
    statement: 'Arjun reaches the biryani spot by 8 PM.',
  },
  deal: {
    chatId: 'demo-chat-deal',
    playId: 'local-chat-biryani-deal-preview',
    sourceId: 'demo-chat-bet',
    sourceAuthor: 'Arjun',
    sourceText: "If I'm late, biryani on me. If I make it by 8, dessert on you all.",
    author: 'Riya',
    statement: 'On time, dessert on us. Late, biryani on Arjun.',
    event: 'Arjun reaches the biryani spot by 8 PM.',
    winOutcome: 'We buy Arjun dessert.',
    loseOutcome: 'Arjun buys biryani for the crew.',
  },
} as const;

export function playCardForChatPreview(chatId: string) {
  if (chatId === groupChatPlayCards.dare.chatId) return { kind: 'dare' as const, id: groupChatPlayCards.dare.playId };
  if (chatId === groupChatPlayCards.prediction.chatId) return { kind: 'prediction' as const, id: groupChatPlayCards.prediction.playId };
  if (chatId === groupChatPlayCards.deal.chatId) return { kind: 'deal' as const, id: groupChatPlayCards.deal.playId };
  return null;
}
