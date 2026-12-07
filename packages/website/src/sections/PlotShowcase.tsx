import React, { useState } from 'react';
import { Button } from '@arco-design/web-react';
import type { Copy } from '../copy';
import styles from './sections.module.css';

const FIGURES = ['spectra', 'regression', 'correlation', 'distributions'];
export default function PlotShowcase({ copy }: { copy: Copy }): React.ReactElement {
  const [selected, setSelected] = useState(0);
  return (
    <section className={`container section-space ${styles.plotSection}`} id='python-figures'>
      <div className='section-heading' data-reveal>
        <p className='eyebrow'>{copy.plotEyebrow}</p>
        <h2>{copy.plotTitle}</h2>
        <p className='section-description'>{copy.plotIntro}</p>
      </div>
      <div className={styles.switches} role='group' aria-label={copy.plotTitle}>
        {copy.plotTabs.map((label, index) => (
          <Button key={label} type='text' aria-pressed={selected === index} onClick={() => setSelected(index)}>
            {label}
          </Button>
        ))}
      </div>
      <figure className={styles.plotFrame}>
        <img
          src={`./plots/${FIGURES[selected]}.svg`}
          alt={copy.plotCaptions[selected]}
          width='960'
          height='530'
          loading='lazy'
        />
        <figcaption>{copy.plotCaptions[selected]}</figcaption>
      </figure>
      <div className={styles.assetLinks}>
        <a href={`./plots/${FIGURES[selected]}.svg`} download>
          {copy.downloadSvg}
        </a>
        <a href='./plots/generate-plots.py' download>
          {copy.downloadPython}
        </a>
      </div>
      <p className={styles.note}>{copy.plotNote}</p>
    </section>
  );
}
