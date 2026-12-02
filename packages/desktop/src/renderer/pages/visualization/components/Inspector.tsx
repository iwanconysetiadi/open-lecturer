import { Button } from '@arco-design/web-react';
import { Down, Right } from '@icon-park/react';
import React, { useState } from 'react';

type InspectorShellProps = {
  eyebrow: string;
  title: string;
  children: React.ReactNode;
  width?: number;
};

/** Stable, scrollable property panel used by every scientific object inspector. */
export const InspectorShell: React.FC<InspectorShellProps> = ({ eyebrow, title, children, width = 304 }) => (
  <aside
    data-studio='inspector'
    className='flex min-h-0 shrink-0 flex-col border-l border-border-2 bg-base'
    style={{ width }}
    aria-label={title}
  >
    <div className='shrink-0 border-b border-border-2 px-14px pb-10px pt-12px'>
      <div className='text-10px font-600 uppercase tracking-wide text-t-tertiary'>{eyebrow}</div>
      <h2 className='m-0 mt-2px text-14px font-600 text-t-primary'>{title}</h2>
    </div>
    <div className='min-h-0 flex-1 overflow-y-auto'>{children}</div>
  </aside>
);

type InspectorSectionProps = {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  action?: React.ReactNode;
};

/** Collapsible inspector group. Closed by default keeps secondary controls out of the way. */
export const InspectorSection: React.FC<InspectorSectionProps> = ({ title, children, defaultOpen = false, action }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section data-studio='inspector-section' className='border-b border-border-2 last:border-b-0'>
      <div className='flex items-center'>
        <Button
          type='text'
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          className='!flex !h-32px !flex-1 !items-center !justify-between !rounded-0 !px-14px !text-11px !font-600 !tracking-wide !text-t-tertiary'
        >
          <span className='uppercase'>{title}</span>
          {open ? <Down size='12' /> : <Right size='12' />}
        </Button>
        {action ? <div className='pr-10px'>{action}</div> : null}
      </div>
      {open ? <div className='px-14px pb-12px'>{children}</div> : null}
    </section>
  );
};

type MetaRowProps = {
  label: string;
  value: React.ReactNode;
  muted?: boolean;
};

/** Dense label/value row for read-only scientific metadata. */
export const MetaRow: React.FC<MetaRowProps> = ({ label, value, muted = false }) => (
  <div data-studio='property' className='flex items-baseline justify-between gap-10px py-3px'>
    <span className='shrink-0 text-11px text-t-tertiary'>{label}</span>
    <span
      className={`min-w-0 truncate text-right text-12px ${muted ? 'text-t-tertiary' : 'font-500 text-t-primary'}`}
      title={typeof value === 'string' ? value : undefined}
    >
      {value}
    </span>
  </div>
);

type FieldProps = {
  label: string;
  hint?: string;
  children: React.ReactNode;
};

/** Labelled control with an optional scientific hint underneath. */
export const InspectorField: React.FC<FieldProps> = ({ label, hint, children }) => (
  <div className='mb-10px last:mb-0'>
    <div className='mb-4px flex items-baseline justify-between gap-8px'>
      <span className='text-11px font-500 text-t-secondary'>{label}</span>
      {hint ? <span className='truncate text-10px text-t-tertiary'>{hint}</span> : null}
    </div>
    {children}
  </div>
);

type SectionButtonProps = {
  children: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
};

/** Full-width text action for inspector footers (lineage, diagnostics, hand-off). */
export const SectionButton: React.FC<SectionButtonProps> = ({ children, onClick, danger = false }) => (
  <Button
    type='text'
    size='mini'
    onClick={onClick}
    className={`!h-24px !px-0 !text-11px ${danger ? '!text-danger' : '!text-primary'}`}
  >
    {children}
  </Button>
);
