import { describe, expect, it } from 'vitest';
import { getStudioState, setStudioState } from '@/renderer/pages/visualization/studioStore';

describe('scientific studio store', () => {
  it('merges patches without dropping the shared dataset or figure spec', () => {
    const before = getStudioState();
    setStudioState({ xColumn: 'time', showFit: true });

    const after = getStudioState();
    expect(after.xColumn).toBe('time');
    expect(after.showFit).toBe(true);
    expect(after.dataset).toBe(before.dataset);
    expect(after.figureSpec).toBe(before.figureSpec);

    setStudioState({ xColumn: before.xColumn, showFit: before.showFit });
  });
});
