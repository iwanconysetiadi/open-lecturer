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
            <img
              src={`${assistant.avatar}-64.webp`}
              alt=''
              width='64'
              height='64'
              loading='lazy'
              decoding='async'
            />
            {part}
          </span>
        ) : (
          part
        );
      })}
    </>
  );
}
