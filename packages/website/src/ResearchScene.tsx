import React from 'react';
import type { Copy } from './copy';
import AssistantText from './sections/AssistantText';
import styles from './sections/sections.module.css';

/** Compose official Open Lecturer assets within the existing hero illustration. */
export default function ResearchScene({ copy }: { copy: Copy }): React.ReactElement {
  return (
    <div className={`research-scene ${styles.heroProductScene}`} role='group' aria-label={copy.heroAssetsLabel}>
      <svg className='scene-orbits' viewBox='0 0 560 500' aria-hidden='true'>
        <ellipse cx='286' cy='245' rx='210' ry='190' />
        <ellipse cx='286' cy='245' rx='253' ry='230' />
        <path d='M15 246 H545 M286 8 V480' />
      </svg>
      <div className={styles.heroLeaderAsset}>
        <AssistantText text='Nora' />
        <span>{copy.workflowLeaderLabel}</span>
      </div>
      <figure className={styles.heroApplicationAsset}>
        <img
          src='./screenshots/home-800.webp'
          srcSet='./screenshots/home-800.webp 800w, ./screenshots/home-1600.webp 1600w'
          sizes='(max-width: 700px) 85vw, 560px'
          alt={copy.galleryCaptions[0]}
          width='1600'
          height='1000'
          fetchPriority='high'
          decoding='async'
        />
        <figcaption>
          <img src='./brand/logo-368.webp' alt='Open Lecturer' width='368' height='123' />
          <span>{copy.heroAssetsWorkspace}</span>
        </figcaption>
      </figure>
      <figure className={styles.heroFigureAsset}>
        <figcaption>
          <AssistantText text='Gita' />
          <span>{copy.heroAssetsFigures}</span>
        </figcaption>
        <img src='./plots/spectra.svg' alt={copy.plotCaptions[0]} width='960' height='530' decoding='async' />
      </figure>
      <div className={styles.heroSpecialistAssets}>
        <div>
          <AssistantText text='Cita' />
          <span>{copy.heroAssetsReferences}</span>
        </div>
        <div>
          <AssistantText text='Risa' />
          <span>{copy.heroAssetsWriting}</span>
        </div>
      </div>
    </div>
  );
}
