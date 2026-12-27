import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import MoreChip from '@/renderer/pages/conversation/GroupedHistory/MoreChip';
import { limitSectionItems } from '@/renderer/pages/conversation/GroupedHistory/utils/limitSectionItems';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

describe('sidebar list limits', () => {
  afterEach(cleanup);

  it('keeps the first five chats across timeline sections and counts the rest', () => {
    const sections = [
      { timeline: 'today', items: [1, 2, 3] },
      { timeline: 'yesterday', items: [4, 5, 6] },
      { timeline: 'older', items: [7, 8] },
    ];

    expect(limitSectionItems(sections, 5)).toEqual({
      sections: [
        { timeline: 'today', items: [1, 2, 3] },
        { timeline: 'yesterday', items: [4, 5] },
      ],
      hidden: 3,
    });
    expect(limitSectionItems(sections, 8).hidden).toBe(0);
  });

  it('offers the hidden rows behind a chip, and a way back', () => {
    const onToggle = vi.fn();
    const { rerender } = render(<MoreChip hidden={4} expanded={false} onToggle={onToggle} />);

    fireEvent.click(screen.getByRole('button', { name: 'common.more (4)' }));
    expect(onToggle).toHaveBeenCalledOnce();

    rerender(<MoreChip hidden={4} expanded onToggle={onToggle} />);
    expect(screen.getByRole('button', { name: 'common.collapse' })).toBeInTheDocument();

    rerender(<MoreChip hidden={0} expanded={false} onToggle={onToggle} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
