import { describe, expect, it } from 'vitest';
import { deriveFocusMode, FOCUS_MODE_RATIO } from '@/renderer/pages/conversation/components/ChatLayout/focusMode';

describe('conversation focus mode', () => {
  it('uses the agreed chat/document presets', () => {
    expect(FOCUS_MODE_RATIO.chat).toBe(60);
    expect(FOCUS_MODE_RATIO.document).toBe(35);
  });

  it('derives the active mode from the chat ratio', () => {
    expect(deriveFocusMode(60)).toBe('chat');
    expect(deriveFocusMode(50)).toBe('chat');
    expect(deriveFocusMode(49)).toBe('document');
    expect(deriveFocusMode(35)).toBe('document');
  });
});
