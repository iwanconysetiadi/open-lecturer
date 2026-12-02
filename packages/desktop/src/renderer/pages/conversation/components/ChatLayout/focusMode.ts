export type ConversationFocusMode = 'chat' | 'document';

/** Chat-percentage preset for each focus mode. */
export const FOCUS_MODE_RATIO: Record<ConversationFocusMode, number> = {
  chat: 60,
  document: 35,
};

/** Derive the active preset from the persisted chat percentage. */
export function deriveFocusMode(chatRatio: number): ConversationFocusMode {
  return chatRatio < 50 ? 'document' : 'chat';
}
