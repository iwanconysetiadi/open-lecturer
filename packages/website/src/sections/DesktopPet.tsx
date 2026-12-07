import React from 'react';
import type { Copy } from '../copy';
import styles from './sections.module.css';
import { useAutoCycle } from '../useExperience';

const STATES = ['idle', 'working', 'happy'];

export default function DesktopPet({ copy }: { copy: Copy }): React.ReactElement {
  const { selected } = useAutoCycle(STATES.length, 4000, false);
  return (
    <div className={styles.petCompanion}>
      <div className={styles.petStage}>
        <img src={`./pet/${STATES[selected]}.svg`} alt='Cony' width='100' height='112' />
      </div>
      <div>
        <span className={styles.micro}>{copy.petLabel}</span>
        <p>{copy.petTitle}</p>
      </div>
    </div>
  );
}
