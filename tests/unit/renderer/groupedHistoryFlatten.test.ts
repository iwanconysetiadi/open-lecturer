import { describe, expect, it } from 'vitest';
import type { TChatConversation } from '@/common/config/storage';
import { flattenTimelineSections } from '@/renderer/pages/conversation/GroupedHistory/utils/groupingHelpers';
import type { TimelineSection } from '@/renderer/pages/conversation/GroupedHistory/types';

const conv = (id: string) => ({ id }) as unknown as TChatConversation;

describe('flattenTimelineSections', () => {
  it('replaces a workspace item with its conversations inside the same time section', () => {
    const sections: TimelineSection[] = [
      {
        timeline: 'Today',
        items: [
          {
            type: 'workspace',
            time: 20,
            workspaceGroup: { workspace: '/w', display_name: 'w', conversations: [conv('a'), conv('b')] },
          },
          { type: 'conversation', time: 10, conversation: conv('c') },
        ],
      },
    ];

    const result = flattenTimelineSections(sections);

    expect(result).toHaveLength(1);
    expect(result[0].timeline).toBe('Today');
    expect(result[0].items.map((item) => item.type)).toEqual(['conversation', 'conversation', 'conversation']);
    expect(result[0].items.map((item) => item.conversation?.id)).toEqual(['a', 'b', 'c']);
  });

  it('drops sections that end up empty', () => {
    const sections: TimelineSection[] = [
      {
        timeline: 'Yesterday',
        items: [
          { type: 'workspace', time: 1, workspaceGroup: { workspace: '/w', display_name: 'w', conversations: [] } },
        ],
      },
    ];

    expect(flattenTimelineSections(sections)).toEqual([]);
  });
});
