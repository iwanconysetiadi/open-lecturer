import React from 'react';
import { BookOpen, Check, EditName } from './icons';
import { SpectrumChart } from './WorkspacePreview';
import type { Copy } from './copy';

/** An editorial illustration of sources, analysis, and writing sharing a desk. */
export default function ResearchScene({ copy }: { copy: Copy }): React.ReactElement {
  return (
    <div className='research-scene' aria-label={copy.sceneLabel} role='img'>
      <div className='scene-coordinate scene-coordinate--top' aria-hidden='true'>
        +
      </div>
      <div className='scene-coordinate scene-coordinate--bottom' aria-hidden='true'>
        +
      </div>
      <svg className='scene-orbits' viewBox='0 0 560 500' aria-hidden='true'>
        <ellipse cx='286' cy='245' rx='210' ry='190' />
        <ellipse cx='286' cy='245' rx='253' ry='230' />
        <path d='M15 246 H545 M286 8 V480' />
      </svg>
      <div className='scene-paper'>
        <div className='scene-paper-top'>
          <span>{copy.sceneJournal}</span>
          <EditName size={15} />
        </div>
        <div className='scene-paper-rule' />
        <span className='scene-paper-kicker'>{copy.scenePaperKicker}</span>
        <h3>{copy.scenePaperTitle}</h3>
        <p>{copy.scenePaperBody}</p>
        <div className='scene-text-lines' aria-hidden='true'>
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className='scene-highlight'>
          {copy.sceneHighlight}
          <span className='scene-citation'>[1]</span>
        </div>
        <div className='scene-text-lines scene-text-lines--short' aria-hidden='true'>
          <i />
          <i />
          <i />
        </div>
        <div className='scene-paper-foot'>
          <span>Open Lecturer</span>
          <span>{copy.sceneDraft}</span>
        </div>
      </div>
      <div className='scene-source'>
        <span className='scene-source-icon'>
          <BookOpen size={20} />
        </span>
        <span>
          <strong>{copy.sceneSources}</strong>
          <small>{copy.sceneSourcesNote}</small>
        </span>
        <span className='scene-source-check'>
          <Check size={12} />
        </span>
      </div>
      <div className='scene-chart'>
        <div>
          <span className='scene-chart-dot' />
          <span>{copy.sceneAnalysis}</span>
          <span className='scene-chart-type'>λ</span>
        </div>
        <SpectrumChart copy={copy} compact />
        <span className='scene-chart-caption'>{copy.figureNote}</span>
      </div>
      <div className='scene-annotation'>
        <svg viewBox='0 0 100 55' aria-hidden='true'>
          <path d='M4 47 C9 2 60 -8 91 24 M76 18 L92 25 L92 7' />
        </svg>
        <span>{copy.sceneAnnotation}</span>
      </div>
      <span className='scene-spark' aria-hidden='true'>
        ✳
      </span>
    </div>
  );
}
