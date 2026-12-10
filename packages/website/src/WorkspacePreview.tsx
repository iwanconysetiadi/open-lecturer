import React from 'react';
import { Button } from '@arco-design/web-react';
import { BookOpen, ChartLine, Check, EditName, Experiment, FolderOpen, Search } from './icons';
import type { Copy } from './copy';

export type WorkspaceView = 'research' | 'references' | 'data' | 'writing';
export const VIEWS: WorkspaceView[] = ['research', 'references', 'data', 'writing'];
const VIEW_ICONS = [Experiment, BookOpen, ChartLine, EditName];

export function SpectrumChart({ copy, compact = false }: { copy: Copy; compact?: boolean }): React.ReactElement {
  return (
    <div className={`spectrum ${compact ? 'spectrum--compact' : ''}`}>
      <svg viewBox='0 0 560 240' role='img' aria-label={copy.dataCaption}>
        {[35, 80, 125, 170, 215].map((y) => (
          <line key={y} x1='48' x2='540' y1={y} y2={y} className='chart-grid' />
        ))}
        <path
          className='chart-area'
          d='M48 204 C95 201 112 203 140 189 S177 176 197 179 S221 170 240 140 S259 49 280 56 S300 154 329 148 S355 103 378 121 S404 187 435 187 S480 181 540 192 L540 215 L48 215 Z'
        />
        <path
          className='chart-line chart-line--secondary'
          d='M48 204 C95 201 112 205 140 197 S177 190 197 191 S221 183 240 157 S259 92 280 101 S300 172 329 167 S355 139 378 151 S404 198 435 197 S480 190 540 201'
        />
        <path
          className='chart-line'
          d='M48 204 C95 201 112 203 140 189 S177 176 197 179 S221 170 240 140 S259 49 280 56 S300 154 329 148 S355 103 378 121 S404 187 435 187 S480 181 540 192'
        />
        {[400, 450, 500, 550, 600, 650].map((n, i) => (
          <text key={n} x={48 + i * 98} y='235' className='chart-tick'>
            {n}
          </text>
        ))}
      </svg>
      {!compact && <span className='chart-axis'>{copy.dataAxes[0]}</span>}
    </div>
  );
}

export default function WorkspacePreview({
  copy,
  view,
  onChange,
}: {
  copy: Copy;
  view: WorkspaceView;
  onChange: (view: WorkspaceView) => void;
}): React.ReactElement {
  const selectedIndex = VIEWS.indexOf(view);
  return (
    <div className='workspace-window'>
      <div className='window-bar'>
        <div className='window-dots' aria-hidden='true'>
          <i />
          <i />
          <i />
        </div>
        <span>
          <FolderOpen size={13} /> {copy.previewProject}
        </span>
        <span className='window-app-name'>Open Lecturer</span>
      </div>
      <div className='workspace-shell'>
        <aside className='demo-sidebar'>
          <div className='demo-brand'>
            <img src='./brand/brand-84.webp' alt='' />
            <span>Open Lecturer</span>
          </div>
          <span className='demo-group'>{copy.previewSections[0]}</span>
          <div className='demo-project'>
            <FolderOpen size={16} />
            {copy.previewOther[0]}
          </div>
          {VIEWS.map((item, i) => {
            const Icon = VIEW_ICONS[i];
            return (
              <Button
                key={item}
                className={`demo-nav ${view === item ? 'is-active' : ''}`}
                type='text'
                aria-pressed={view === item}
                onClick={() => onChange(item)}
                icon={<Icon size={16} />}
              >
                {copy.previewNav[i]}
              </Button>
            );
          })}
          <span className='demo-group demo-group--lower'>{copy.previewSections[2]}</span>
          <div className='demo-project'>
            <Experiment size={16} />
            {copy.previewOther[1]}
          </div>
          <div className='demo-project'>
            <FolderOpen size={16} />
            {copy.previewOther[2]}
          </div>
          <div className='demo-sidebar-bottom'>
            <span className='mini-monogram'>OL</span>
            <span>{copy.previewSaved}</span>
          </div>
        </aside>
        <div className='demo-workarea'>
          <div className='demo-toolbar'>
            <span>{copy.previewNav[selectedIndex]}</span>
            <span className='demo-search'>
              <Search size={14} />
              {copy.previewProject}
            </span>
            <span className='demo-profile'>JD</span>
          </div>
          <div className='demo-main'>
            <div className='demo-content' key={view}>
              {view === 'references' && (
                <>
                  <div className='demo-content-heading'>
                    <div>
                      <span className='demo-overline'>{copy.collection}</span>
                      <h3>{copy.projectTitle}</h3>
                    </div>
                    <span className='zotero-badge'>Zotero</span>
                  </div>
                  <table className='demo-table'>
                    <thead>
                      <tr>
                        {copy.tableHeads.map((head) => (
                          <th key={head}>{head}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {copy.papers.map((paper, index) => (
                        <tr key={paper}>
                          <td>
                            <BookOpen size={14} />
                            <span>{paper}</span>
                          </td>
                          <td>{copy.authors[index]}</td>
                          <td>{2024 - index}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className='demo-table-footer'>
                    {copy.paperCount}
                    <span>
                      <Check size={12} />
                      {copy.featureNote}
                    </span>
                  </div>
                  <div className='demo-callout'>
                    <BookOpen size={20} />
                    <span>{copy.evidence}</span>
                  </div>
                </>
              )}
              {view === 'research' && (
                <>
                  <span className='demo-overline'>{copy.previewProject}</span>
                  <h3 className='demo-page-title'>{copy.researchHeading}</h3>
                  <p className='demo-page-body'>{copy.projectDesc}</p>
                  <div className='demo-research-cards'>
                    {copy.researchCards.map((title, i) => (
                      <div key={title}>
                        <span className={`small-icon small-icon--${i}`}>
                          <BookOpen size={18} />
                        </span>
                        <h4>{title}</h4>
                        <p>{copy.researchDetails[i]}</p>
                      </div>
                    ))}
                  </div>
                  <div className='demo-note'>
                    <span className='demo-overline'>{copy.collection}</span>
                    <h4>{copy.projectTitle}</h4>
                    <div className='note-line' />
                    <div className='note-line note-line--short' />
                    <div className='note-line' />
                  </div>
                </>
              )}
              {view === 'data' && (
                <>
                  <span className='demo-overline'>{copy.dataCaption}</span>
                  <h3 className='demo-page-title'>{copy.dataHeading}</h3>
                  <div className='demo-data-tabs'>
                    {copy.dataTools.map((tab, i) => (
                      <span key={tab} className={i === 0 ? 'is-active' : ''}>
                        {tab}
                      </span>
                    ))}
                  </div>
                  <SpectrumChart copy={copy} />
                  <div className='demo-chart-caption'>
                    <span className='sample-key' />
                    <span>{copy.dataCaption}</span>
                  </div>
                </>
              )}
              {view === 'writing' && (
                <>
                  <span className='demo-overline'>{copy.writingHeading}</span>
                  <article className='demo-manuscript'>
                    <span className='manuscript-rule' />
                    <h3>{copy.writingTitle}</h3>
                    <p className='manuscript-subtitle'>{copy.writingSubtitle}</p>
                    <h4>{copy.writingSection}</h4>
                    <p>{copy.writingParagraph}</p>
                    <div className='note-line' />
                    <div className='note-line' />
                    <div className='note-line note-line--short' />
                  </article>
                </>
              )}
            </div>
            <aside className='demo-assistant'>
              <div className='assistant-header'>
                <img
                  className='assistant-avatar'
                  src='./assistants/research/zotero-references-128.webp'
                  alt=''
                  width='30'
                  height='30'
                />
                <span>
                  <strong>Cita</strong>
                  <small>{copy.assistantRole}</small>
                </span>
              </div>
              <div className='demo-user-message'>{copy.assistantQuestion}</div>
              <div className='demo-cita-message'>
                <span className='cita-label'>Cita</span>
                <p>{copy.assistantReply}</p>
                <div className='evidence-chip'>
                  <BookOpen size={12} />
                  {copy.collection}
                </div>
              </div>
              <div className='demo-composer'>
                {copy.composer}
                <span>
                  <BookOpen size={14} />
                  <span className='composer-dot' />
                </span>
              </div>
            </aside>
          </div>
        </div>
      </div>
      <div className='demo-mobile-tabs'>
        {VIEWS.map((item, i) => (
          <Button
            key={item}
            type='text'
            className={view === item ? 'is-active' : ''}
            onClick={() => onChange(item)}
            aria-pressed={view === item}
          >
            {copy.previewNav[i]}
          </Button>
        ))}
      </div>
    </div>
  );
}
