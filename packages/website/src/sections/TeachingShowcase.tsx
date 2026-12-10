import React, { useState } from 'react';
import { Button, Modal } from '@arco-design/web-react';
import type { Copy } from '../copy';
import styles from './sections.module.css';

export const BRIEF_TEAMS = [
  ['Nita', 'Lina', 'Dira'],
  ['Lana', 'Nita', 'Sita'],
  ['Sita', 'Nita', 'Lina'],
  ['Meta', 'Kira', 'Nita'],
  ['Sita', 'Gita', 'Lina'],
  ['Rita', 'Sena', 'Lina'],
];

export default function TeachingShowcase({
  copy,
  selected,
  onSelect,
  onExpand,
}: {
  copy: Copy;
  selected: number;
  onSelect: (index: number) => void;
  onExpand: (expanded: boolean) => void;
}): React.ReactElement {
  const [expanded, setExpanded] = useState(false);
  const expand = (value: boolean): void => {
    setExpanded(value);
    onExpand(value);
  };
  return (
    <div className={styles.inlineTeaching}>
      <div className={styles.inlineBriefChoices} role='group' aria-label={copy.teachingExamples}>
        <Button type='text' onClick={() => onSelect((selected + 1) % copy.teachingBriefTitles.length)}>
          {copy.teachingBriefTitles[selected]}
          <span className={styles.topicCount}>
            {selected + 1} / {copy.teachingBriefTitles.length}
          </span>
        </Button>
      </div>
      <p className={styles.galleryBriefText} lang='en'>
        {copy.teachingPreviews[selected]}
      </p>
      <Button type='text' className={styles.fullBriefButton} onClick={() => expand(true)}>
        {copy.readFullBrief}
      </Button>
      <Modal
        title={copy.teachingBriefTitles[selected]}
        visible={expanded}
        onCancel={() => expand(false)}
        footer={null}
        focusLock
        autoFocus
      >
        <div className={styles.briefText} lang='en'>
          {copy.teachingBriefs[selected].split('\n').map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </Modal>
    </div>
  );
}
