import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@arco-design/web-react';
import { ASSISTANTS } from './assistantData';
import type { Copy, Language } from '../copy';
import styles from './sections.module.css';
import { Lightning } from '../icons';
import { useAutoCycle } from '../useExperience';

type Companion = (typeof ASSISTANTS)[number];

export default function AssistantsCatalog({ copy, language }: { copy: Copy; language: Language }): React.ReactElement {
  const cycle = useAutoCycle(ASSISTANTS.length, 1800, false);
  const { selected, setSelected } = cycle;
  const active = ASSISTANTS[selected];
  const previous = useRef(selected);
  const [leaving, setLeaving] = useState<number | null>(null);
  useEffect(() => {
    if (previous.current === selected) return;
    setLeaving(previous.current);
    previous.current = selected;
    const timeout = window.setTimeout(() => setLeaving(null), 180);
    return () => window.clearTimeout(timeout);
  }, [selected]);
  const card = (assistant: Companion, index: number, outgoing = false): React.ReactElement => (
    <article
      className={`${styles.companionCard} ${outgoing ? styles.cardLeaving : styles.cardArriving}`}
      key={`${assistant.id}-${outgoing}`}
      aria-hidden={outgoing || undefined}
    >
      <header>
        <span className={styles.micro}>{copy.assistantCardLabel}</span>
        <span className={styles.cardNumber}>{String(index + 1).padStart(2, '0')} / 20</span>
      </header>
      <figure className={styles.cardPortrait}>
        <span aria-hidden='true' />
        <img
          src={`${assistant.avatar}-384.webp`}
          srcSet={`${assistant.avatar}-128.webp 128w, ${assistant.avatar}-384.webp 384w`}
          sizes='172px'
          alt=''
          width='384'
          height='384'
          loading='lazy'
          decoding='async'
        />
        <figcaption>{assistant.name}</figcaption>
      </figure>
      <div className={styles.cardBody}>
        <h3>{assistant.role[language]}</h3>
        <p>{assistant.summary[language]}</p>
        <dl className={styles.cardFacts}>
          <div>
            <dt>{copy.assistantWhenLabel}:</dt>
            <dd>{assistant.whenToUse[language]}</dd>
          </div>
          <div>
            <dt>{copy.assistantSkillsLabel}:</dt>
            <dd>
              <div className={styles.cardSkills}>
                {assistant.exampleSkills.map((skill) => (
                  <span key={skill}>
                    <Lightning size={12} aria-hidden='true' />
                    {skill}
                  </span>
                ))}
              </div>
            </dd>
          </div>
        </dl>
      </div>
    </article>
  );
  return (
    <div className={styles.assistantDeck}>
      <div className={styles.assistantRoster} role='group' aria-label={copy.assistantHint}>
        {ASSISTANTS.map((assistant, index) => (
          <Button
            key={assistant.id}
            type='text'
            className={styles.assistantPerson}
            aria-pressed={selected === index}
            onClick={() => setSelected(index)}
          >
            <img
              src={`${assistant.avatar}-128.webp`}
              srcSet={`${assistant.avatar}-64.webp 64w, ${assistant.avatar}-128.webp 128w, ${assistant.avatar}-384.webp 384w`}
              sizes='72px'
              alt=''
              width='128'
              height='128'
              loading='lazy'
              decoding='async'
            />
            <span className={styles.selectorName}>{assistant.name}</span>
          </Button>
        ))}
      </div>
      <div className={styles.cardColumn}>
        <div className={styles.companionCardSlot} aria-live='off'>
          {leaving !== null && card(ASSISTANTS[leaving], leaving, true)}
          {card(active, selected)}
        </div>
      </div>
    </div>
  );
}
