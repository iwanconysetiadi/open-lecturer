import React from 'react';
import styles from './EditorSections.module.css';

type SectionCardProps = {
  title: string;
  legend?: { label: string; tone: 'now' | 'next' };
  readOnly?: boolean;
  readOnlyLabel?: string;
  extra?: React.ReactNode;
  testId?: string;
  children: React.ReactNode;
};

export const SectionCard: React.FC<SectionCardProps> = ({
  title,
  legend,
  readOnly,
  readOnlyLabel,
  extra,
  testId,
  children,
}) => {
  return (
    <section data-testid={testId} className={styles.card}>
      <div className={`${styles.heading} flex flex-wrap items-center gap-8px`}>
        <h2 className='m-0 text-14px font-600 text-t-primary'>{title}</h2>
        {legend && !readOnly ? (
          <span
            className={`rounded-full px-9px py-3px text-11px font-600 ${
              legend.tone === 'now'
                ? 'border border-solid border-[var(--workspace-line)] bg-1 text-t-primary'
                : 'bg-primary-1 text-primary-6'
            }`}
          >
            {legend.label}
          </span>
        ) : null}
        {readOnly && readOnlyLabel ? (
          <span className='ms-auto rounded-full border border-solid border-[var(--workspace-line)] bg-base px-8px py-3px text-11px font-500 text-t-secondary'>
            {readOnlyLabel}
          </span>
        ) : null}
        {extra ? <div className='ms-auto'>{extra}</div> : null}
      </div>
      {children ? <div className='px-16px py-14px'>{children}</div> : null}
    </section>
  );
};

export const FieldLabel: React.FC<{ children: React.ReactNode; required?: boolean; icon?: React.ReactNode }> = ({
  children,
  required = false,
  icon,
}) => {
  return (
    <div className='shrink-0 text-13px font-500 leading-20px text-t-primary sm:w-132px sm:pt-6px'>
      <span className='flex items-center gap-8px leading-20px'>
        {required ? <span className='text-[rgb(var(--danger-6))]'>*</span> : null}
        {icon ? <span className='inline-flex shrink-0 items-center text-t-tertiary'>{icon}</span> : null}
        <span>{children}</span>
      </span>
    </div>
  );
};

type ConfigRowProps = {
  label: React.ReactNode;
  children: React.ReactNode;
  hint?: React.ReactNode;
  /** Optional leading icon shown before the label text. */
  icon?: React.ReactNode;
};

export const ConfigRow: React.FC<ConfigRowProps> = ({ label, children, hint, icon }) => {
  return (
    <div className='flex flex-col gap-6px sm:flex-row sm:items-start sm:gap-12px'>
      <FieldLabel icon={icon}>{label}</FieldLabel>
      <div className={`${styles.fields} min-w-0 flex-1 space-y-6px`}>
        {children}
        {hint ? <div className='text-12px leading-18px text-t-secondary'>{hint}</div> : null}
      </div>
    </div>
  );
};

export const ReadonlySelectionField: React.FC<{ value: string }> = ({ value }) => {
  return (
    <div className='min-h-32px rounded-8px border border-border-2 bg-fill-1 px-12px py-8px text-13px leading-20px text-t-secondary'>
      {value}
    </div>
  );
};
