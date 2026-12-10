import React, { useEffect, useRef, useState } from 'react';
import { academicActivities } from '../../../desktop/src/renderer/pages/settings/SkillsSettings/academicActivities';
import type { Copy } from '../copy';
import { BookOpen, Check, EditName, Lightning } from '../icons';
import { ASSISTANTS } from './assistantData';
import AssistantText from './AssistantText';
import styles from './sections.module.css';

// Book writing follows the chapter-writing team until a dedicated book activity exists.
const ACTIVITY_IDS = [
  ['literatureReview'],
  ['writeManuscript'],
  ['cleanData', 'statisticalAnalysis', 'scientificFigure'],
  ['thesisSection'],
] as const;

/** Read the same team membership and order used by the desktop Activity Map. */
export const WORKFLOW_TEAMS = ACTIVITY_IDS.map((ids) => {
  const members = new Set<string>();
  ids.forEach((id) => {
    academicActivities.find((activity) => activity.id === id)?.steps.forEach((step) => members.add(step.assistantId));
  });
  return [...members]
    .map((id) => ASSISTANTS.find((assistant) => assistant.id === id))
    .filter((item) => item !== undefined);
});

const OUTPUTS = [
  ['literature-map.md', 'synthesis.md'],
  ['manuscript.md', 'references.bib'],
  ['cleaned-data.csv', 'statistics.md', 'figure.svg'],
  ['chapter.md', 'citations.bib'],
];

export default function WorkflowPreview({
  copy,
  index,
  active,
  paused,
}: {
  copy: Copy;
  index: number;
  active: boolean;
  paused: boolean;
}): React.ReactElement {
  const root = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [phase, setPhase] = useState(0);
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = (): void => setReduced(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.2 });
    if (root.current) observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => setPhase(0), [active, index]);
  useEffect(() => {
    if (!active || !visible || paused || reduced) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setPhase((value) => Math.min(3, value + 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [active, visible, paused, reduced]);
  const current = reduced ? 3 : phase;
  const specialists = WORKFLOW_TEAMS[index].filter((assistant) => assistant.id !== 'open-lecturer-assistant');
  return (
    <div
      ref={root}
      className={styles.workflowPreview}
      role='group'
      aria-label={`${copy.workflowPreviewLabel}: ${copy.workflowStoryTitles[index]}`}
    >
      <header className={styles.workflowHeader}>
        <span>
          <Lightning size={13} aria-hidden='true' />
          {copy.workflowPreviewLabel}
        </span>
        <span>
          {copy.workflowPhases[current]}
          <small>{current + 1} / 4</small>
        </span>
      </header>
      <div className={styles.workflowLeader}>
        <AssistantText text='Nora' />
        <span>{copy.workflowLeaderLabel}</span>
      </div>
      <div className={styles.workflowScene} key={`${index}-${current}`}>
        {current === 0 ? (
          <div className={styles.workflowBrief}>
            <span className={styles.micro}>{copy.galleryBriefLabel}</span>
            <h3>{copy.workflowStoryTitles[index]}</h3>
            <p>
              {copy.workflowBriefs[index]}
              <span className={styles.workflowCaret} aria-hidden='true' />
            </p>
            <span className={styles.workflowInput}>
              <EditName size={15} aria-hidden='true' />
              {copy.workflowInputs[index]}
            </span>
          </div>
        ) : current < 3 ? (
          <div className={styles.workflowAssignments}>
            <span className={styles.micro}>{copy.workflowStageTitles[current]}</span>
            {specialists.map((assistant, taskIndex) => (
              <div key={assistant.id} style={{ animationDelay: `${taskIndex * 90}ms` }}>
                <AssistantText text={assistant.name} />
                <span>{copy.workflowTasks[index].split(' / ')[taskIndex]}</span>
                {current === 2 ? (
                  <span className={styles.workflowWorking} aria-hidden='true' />
                ) : (
                  <Check size={15} aria-hidden='true' />
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className={styles.workflowResult}>
            <div className={styles.workflowDocument}>
              <span className={styles.micro}>{copy.workflowSampleLabel}</span>
              <h3>{copy.workflowResultTitles[index]}</h3>
              {index === 2 ? (
                <img src='./plots/regression.svg' alt={copy.workflowChartAlt} width='960' height='530' />
              ) : (
                <ol>
                  {copy.workflowOutlines[index].split(' / ').map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ol>
              )}
            </div>
            <div className={styles.workflowFiles}>
              <span className={styles.micro}>{copy.workflowOutputsLabel}</span>
              {OUTPUTS[index].map((file) => (
                <span key={file}>
                  <BookOpen size={14} aria-hidden='true' />
                  {file}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className={styles.workflowProgress} aria-hidden='true'>
        {copy.workflowPhases.map((label, step) => (
          <span key={label} data-active={step <= current}>
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
