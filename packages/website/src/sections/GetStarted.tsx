import React from 'react';
import { Button } from '@arco-design/web-react';
import type { Copy } from '../copy';
import { ArrowRight, Connection, Download, FolderOpen } from '../icons';
import styles from './sections.module.css';

const STEP_ICONS = [Download, Connection, FolderOpen];
// Wizard steps shown: welcome, profile, connect, folder.
const FIRST_RUN_SHOTS = ['wizard-0', 'wizard-1', 'wizard-2', 'wizard-4'];

export default function GetStarted({ copy }: { copy: Copy }): React.ReactElement {
  const scrollToDownloads = (): void => {
    document.getElementById('downloads')?.scrollIntoView({ behavior: 'smooth' });
  };
  return (
    <section className={`container section-space ${styles.stepsSection}`} id='get-started'>
      <div className='section-heading' data-reveal>
        <p className='eyebrow'>{copy.stepsEyebrow}</p>
        <h2>{copy.stepsTitle}</h2>
        <p className='section-description'>{copy.stepsBody}</p>
      </div>
      <ol className={styles.stepsGrid}>
        {copy.stepTitles.map((title, index) => {
          const Icon = STEP_ICONS[index];
          return (
            <li className={styles.stepCard} key={title}>
              <div className={styles.stepTop}>
                <span className={styles.stepIcon}>
                  <Icon size={22} aria-hidden='true' />
                </span>
                <span className={styles.stepIndex}>{String(index + 1).padStart(2, '0')}</span>
              </div>
              <h3>{title}</h3>
              <p>{copy.stepBodies[index]}</p>
            </li>
          );
        })}
      </ol>
      <div className={styles.firstRun} data-reveal>
        <h3>{copy.firstRunTitle}</h3>
        <p>{copy.firstRunBody}</p>
        <ol>
          {FIRST_RUN_SHOTS.map((name, index) => (
            <li key={name}>
              <figure>
                <img
                  src={`./screenshots/${name}-800.webp`}
                  srcSet={`./screenshots/${name}-800.webp 800w, ./screenshots/${name}-1600.webp 1600w`}
                  sizes='(max-width: 600px) 100vw, (max-width: 1000px) 50vw, 25vw'
                  alt={copy.firstRunCaptions[index]}
                  width='800'
                  height='500'
                  loading='lazy'
                  decoding='async'
                />
                <figcaption>{copy.firstRunCaptions[index]}</figcaption>
              </figure>
            </li>
          ))}
        </ol>
      </div>
      <div className={styles.stepsCta}>
        <Button type='primary' className='site-button site-button--large' onClick={scrollToDownloads}>
          {copy.stepsCta}
          <ArrowRight size={15} aria-hidden='true' />
        </Button>
      </div>
    </section>
  );
}
