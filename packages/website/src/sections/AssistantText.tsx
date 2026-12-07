import React from 'react';
import { ASSISTANTS } from './assistantData';
import styles from './sections.module.css';

const NAMES = new RegExp(`\\b(${ASSISTANTS.map((assistant) => assistant.name).join('|')})\\b`, 'g');

/** Pair assistant names in prose with their official circular avatar. */
export default function AssistantText({ text }: { text: string }): React.ReactElement {
  return (
    <>
      {text.split(NAMES).map((part, index) => {
        const assistant = ASSISTANTS.find((entry) => entry.name === part);
        return assistant ? (
          <span className={styles.assistantMention} key={`${part}-${index}`}>
            <img src={assistant.avatar} alt='' width='22' height='22' loading='lazy' />
            {part}
          </span>
        ) : (
          part
        );
      })}
    </>
  );
}
