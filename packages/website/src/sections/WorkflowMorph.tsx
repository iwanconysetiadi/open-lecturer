import React, { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '@arco-design/web-react';
import { BookOpen, ChartLine, EditName, FolderOpen } from '../icons';
import type { Copy } from '../copy';
import styles from './sections.module.css';
import AssistantText from './AssistantText';
import PlotShowcase from './PlotShowcase';

type Transition = { finished: Promise<void>; skipTransition: () => void };
type MorphDocument = Document & { startViewTransition?: (update: () => void) => Transition };

export default function WorkflowMorph({ copy }: { copy: Copy }): React.ReactElement {
  const [selected, setSelected] = useState(0);
  const transition = useRef<Transition | null>(null);
  const Icon = [BookOpen, ChartLine, EditName][selected];
  const change = (index: number): void => {
    if (index === selected) return;
    const documentWithTransition = document as MorphDocument;
    transition.current?.skipTransition();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !documentWithTransition.startViewTransition) {
      setSelected(index);
      return;
    }
    transition.current = documentWithTransition.startViewTransition(() => {
      flushSync(() => setSelected(index));
    });
    void transition.current.finished.catch(() => undefined);
  };
  return (
    <section className={`container section-space ${styles.morphSection}`} id='workflow'>
      <div className='section-heading'>
        <p className='eyebrow'>{copy.morphEyebrow}</p>
        <h2>{copy.morphTitle}</h2>
        <p className='section-description'>{copy.morphIntro}</p>
      </div>
      <div className={styles.switches} role='group' aria-label={copy.morphTitle}>
        {copy.morphTabs.map((name, index) => (
          <Button key={name} type='text' aria-pressed={selected === index} onClick={() => change(index)}>
            {name}
          </Button>
        ))}
      </div>
      <div className={`${styles.morphBoard} ${styles[`morphTone${selected}`]}`} aria-live='polite'>
        <div className={styles.morphInput}>
          <span className={styles.nodeIcon}>
            <FolderOpen size={24} />
          </span>
          <span className={styles.micro}>{copy.morphLabels[0]}</span>
          <h3>{copy.morphInputs[selected]}</h3>
        </div>
        <div className={styles.morphProcess}>
          <span className={styles.morphOrbit} aria-hidden='true' />
          <span className={styles.nodeIcon}>
            <Icon size={30} />
          </span>
          <span className={styles.micro}>{copy.morphLabels[1]}</span>
          <h3>{copy.morphSteps[selected]}</h3>
          <span className={styles.teamLine}>
            <AssistantText text={copy.morphTeams[selected]} />
          </span>
        </div>
        <div className={styles.morphOutput}>
          <span className={styles.outputPaper}>
            <Icon size={27} />
            <i />
            <i />
            <i />
          </span>
          <span className={styles.micro}>{copy.morphLabels[2]}</span>
          <h3>{copy.morphOutputs[selected]}</h3>
        </div>
      </div>
      <p className={styles.note}>{copy.morphNote}</p>
      <details key={selected} className={styles.workflowDetails}>
        <summary>{copy.workflowDetails[selected]}</summary>
        {selected === 2 ? (
          <a className={styles.briefJump} href='#teaching'>
            {copy.teachingExamples}
          </a>
        ) : selected === 1 ? (
          <PlotShowcase copy={copy} />
        ) : (
          <div className={styles.zoteroDetails}>
            <h3>{copy.zoteroTitle}</h3>
            <p>
              <AssistantText text={copy.zoteroBody} />
            </p>
            <ol>
              {copy.zoteroSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <p className={styles.note}>{copy.zoteroBoundary}</p>
          </div>
        )}
      </details>
    </section>
  );
}
