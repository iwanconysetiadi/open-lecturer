import React, { useState } from 'react';
import { Button, Carousel, Modal } from '@arco-design/web-react';
import type { Copy } from '../copy';
import styles from './sections.module.css';
import AssistantText from './AssistantText';
import { Lightning } from '../icons';
import TeachingShowcase, { BRIEF_TEAMS } from './TeachingShowcase';

const SCREENS = [
  'home',
  'research',
  'teaching',
  'writing',
  'activity-map',
  'skills',
  'assistants',
  'latex',
  'presentation',
];
const FIGURES = ['spectra', 'regression', 'correlation', 'distributions'];
const SOURCES = [
  ...SCREENS.map((name) => `./screenshots/${name}.png`),
  ...FIGURES.map((name) => `./plots/${name}.svg`),
];
const SLIDES = [0, 1, 2, 2, 2, 2, 2, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const GROUPS = [[0], [1, 2, 3], [4, 5, 6], [7, 8], [9, 10, 11, 12]];
const TEAMS = [
  'Nora',
  'Rita / Lita / Cita',
  'Nita / Lina / Dira',
  'Risa / Reva / Tera',
  'Nora / Rena',
  'Nora',
  'Nora',
  'Tera',
  'Sena / Lina',
  'Gita / Dita',
  'Gita / Sita',
  'Sita / Gita',
  'Gita / Sita',
];

export default function ProductGallery({ copy }: { copy: Copy }): React.ReactElement {
  const [selected, setSelected] = useState(0);
  const [enlarged, setEnlarged] = useState(false);
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const screen = SLIDES[selected];
  const teachingBrief = screen === 2 ? selected - 2 : 0;
  const group = GROUPS.findIndex((items) => items.includes(screen));
  const [briefExpanded, setBriefExpanded] = useState(false);
  const titles = [...copy.galleryNames, ...copy.plotTabs];
  const captions = [...copy.galleryCaptions, ...copy.plotCaptions];
  const groups = [...copy.galleryGroups, copy.galleryFigures];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const change = (index: number): void => setSelected((index + SLIDES.length) % SLIDES.length);
  return (
    <section className={`container section-space ${styles.gallery}`} id='workspace'>
      <div className='section-heading'>
        <p className='eyebrow'>{copy.galleryEyebrow}</p>
        <h2>{copy.galleryTitle}</h2>
        <p className='section-description'>{copy.galleryBody}</p>
      </div>
      <div className={styles.switches} role='group' aria-label={copy.galleryTitle}>
        {groups.map((name, index) => (
          <Button
            type='text'
            key={name}
            aria-pressed={group === index}
            onClick={() => change(SLIDES.indexOf(GROUPS[index][0]))}
          >
            {name}
          </Button>
        ))}
      </div>
      <div className={styles.galleryStage}>
        <div className={styles.galleryContext} key={selected}>
          <span className={styles.micro}>{copy.galleryBriefLabel}</span>
          <h3>{titles[screen]}</h3>
          {screen === 2 ? (
            <TeachingShowcase
              copy={copy}
              selected={teachingBrief}
              onSelect={(index) => change(index + 2)}
              onExpand={setBriefExpanded}
            />
          ) : (
            <p className={styles.galleryBriefText}>{copy.galleryBriefs[screen]}</p>
          )}
          <div className={styles.galleryTeam} role='group' aria-label={copy.galleryTeamLabel}>
            {(screen === 2 ? BRIEF_TEAMS[teachingBrief] : TEAMS[screen].split(' / ')).map((name) => (
              <AssistantText key={name} text={name} />
            ))}
          </div>
          <div className={styles.gallerySkills}>
            <span className={styles.micro}>{copy.gallerySkillLabel}</span>
            <div>
              {copy.gallerySkillNames[screen].split(' / ').map((skill) => (
                <span className={styles.exampleSkill} key={skill}>
                  <Lightning size={14} aria-hidden='true' />
                  {skill}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className={styles.galleryMedia} role='region' aria-label={copy.gallerySlideLabel}>
          <Carousel
            currentIndex={selected}
            onChange={change}
            autoPlay={paused || enlarged || briefExpanded ? false : { interval: 3000, hoverToPause: true }}
            animation='slide'
            moveSpeed={reducedMotion ? 0 : 250}
            showArrow='never'
            indicatorType='never'
            className={styles.galleryCarousel}
          >
            {SLIDES.map((sourceIndex, index) => (
              <div key={index}>
                <Button
                  type='text'
                  className={styles.screenshotButton}
                  onClick={() => {
                    change(index);
                    setEnlarged(true);
                  }}
                  aria-label={`${copy.enlargeScreenshot}: ${titles[sourceIndex]}`}
                  tabIndex={selected === index ? 0 : -1}
                >
                  <img
                    src={SOURCES[sourceIndex]}
                    width='1600'
                    height='1000'
                    loading={index === 0 ? 'eager' : 'lazy'}
                    alt={captions[sourceIndex]}
                  />
                </Button>
              </div>
            ))}
          </Carousel>
        </div>
        <div className={styles.sliderControls}>
          <Button type='text' shape='circle' aria-label={copy.galleryPrevious} onClick={() => change(selected - 1)}>
            <span aria-hidden='true'>&larr;</span>
          </Button>
          <span aria-live='polite'>
            {String(selected + 1).padStart(2, '0')} / {SLIDES.length} <strong>{titles[screen]}</strong>
          </span>
          <Button type='text' shape='circle' aria-label={copy.galleryNext} onClick={() => change(selected + 1)}>
            <span aria-hidden='true'>&rarr;</span>
          </Button>
          <Button
            type='text'
            className={styles.sliderPlayback}
            aria-pressed={paused}
            onClick={() => setPaused(!paused)}
          >
            {paused ? copy.resumeSlider : copy.pauseSlider}
          </Button>
        </div>
      </div>
      <Modal
        title={titles[screen]}
        visible={enlarged}
        onCancel={() => setEnlarged(false)}
        footer={null}
        style={{ width: 'min(1500px, 96vw)' }}
        focusLock
        autoFocus
      >
        <img className={styles.fullScreenshot} src={SOURCES[screen]} alt={captions[screen]} />
      </Modal>
    </section>
  );
}
