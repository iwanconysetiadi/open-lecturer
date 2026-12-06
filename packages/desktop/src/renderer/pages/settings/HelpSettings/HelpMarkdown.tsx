import { Button } from '@arco-design/web-react';
import { Attention, Caution, CheckOne, Copy, Info, Tips } from '@icon-park/react';
import classNames from 'classnames';
import React, { useState } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import styles from './HelpSettings.module.css';
import type { HelpCalloutKind, HelpTranslate } from './helpContent';

type HelpMarkdownProps = {
  markdown: string;
  t: HelpTranslate;
};

const AUTO_CODE = /(?<![A-Za-z0-9:/])\/[a-z][\w-]*(?:\/[\w-]+)*|SKILL\.md|(?:Cmd|Ctrl|Shift|Alt)\+[A-Za-z0-9]+/g;

function renderTextWithCode(text: string): React.ReactNode {
  return text.split(AUTO_CODE).map((part, index) => {
    if (!part) return null;
    if (/^(\/[a-z]|SKILL\.md$|(Cmd|Ctrl|Shift|Alt)\+)/i.test(part)) {
      return (
        <code key={index} className={styles.inlineCode}>
          {part}
        </code>
      );
    }
    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
}

function renderChildren(children: React.ReactNode): React.ReactNode {
  return React.Children.toArray(children).map((child, index) =>
    typeof child === 'string' ? <React.Fragment key={index}>{renderTextWithCode(child)}</React.Fragment> : child
  );
}

function flattenText(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(flattenText).join('');
  if (React.isValidElement(node)) {
    return flattenText((node.props as { children?: React.ReactNode }).children);
  }
  return '';
}

const CALLOUT_LABEL = /^(Note|Tip|Important|Warning):\s*([\s\S]*)$/i;
const CALLOUT_KIND: Record<string, HelpCalloutKind> = {
  note: 'note',
  tip: 'tip',
  important: 'important',
  warning: 'warning',
};

const CalloutIcon: React.FC<{ kind: HelpCalloutKind }> = ({ kind }) => {
  switch (kind) {
    case 'tip':
      return <Tips theme='outline' size={15} />;
    case 'important':
      return <Attention theme='outline' size={15} />;
    case 'warning':
      return <Caution theme='outline' size={15} />;
    default:
      return <Info theme='outline' size={15} />;
  }
};

const Callout: React.FC<{ children: React.ReactNode; t: HelpTranslate }> = ({ children, t }) => {
  const raw = flattenText(children).trim();
  const match = raw.match(CALLOUT_LABEL);
  if (!match) {
    return <blockquote className={styles.blockquote}>{children}</blockquote>;
  }

  const kind = CALLOUT_KIND[match[1].toLowerCase()] ?? 'note';
  const tone =
    kind === 'tip'
      ? styles.calloutTip
      : kind === 'important'
        ? styles.calloutImportant
        : kind === 'warning'
          ? styles.calloutWarning
          : undefined;

  return (
    <div className={classNames(styles.callout, tone)}>
      <span className={styles.calloutIcon}>
        <CalloutIcon kind={kind} />
      </span>
      <div className='min-w-0'>
        <div className={styles.calloutLabel}>{t(`settings.help.callouts.${kind}`)}</div>
        <p className={styles.calloutText}>{renderTextWithCode(match[2].trim())}</p>
      </div>
    </div>
  );
};

const CodeBlock: React.FC<{ children: React.ReactNode; t: HelpTranslate }> = ({ children, t }) => {
  const [copied, setCopied] = useState(false);
  const text = flattenText(children).replace(/\n$/, '');

  const copy = () => {
    const clipboard = navigator.clipboard;
    if (!clipboard) return;
    clipboard
      .writeText(text)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      })
      .catch(() => {});
  };

  return (
    <div className={styles.codeBlockWrap}>
      <Button
        type='text'
        size='mini'
        className={styles.codeCopy}
        icon={copied ? <CheckOne size={12} /> : <Copy size={12} />}
        onClick={copy}
      >
        {copied ? t('common.copySuccess') : t('common.copy')}
      </Button>
      <pre className={styles.codeBlock}>{children}</pre>
    </div>
  );
};

const HelpMarkdown: React.FC<HelpMarkdownProps> = ({ markdown, t }) => {
  const components: Components = {
    p: ({ children }) => <p className={styles.paragraph}>{renderChildren(children)}</p>,
    ul: ({ children }) => <ul className={styles.markdownList}>{children}</ul>,
    ol: ({ children }) => <ol className={styles.steps}>{children}</ol>,
    li: ({ children }) => <li>{renderChildren(children)}</li>,
    h2: ({ children }) => <h2 className={styles.h2}>{children}</h2>,
    h3: ({ children }) => <h3 className={styles.h3}>{children}</h3>,
    blockquote: ({ children }) => <Callout t={t}>{children}</Callout>,
    pre: ({ children }) => <CodeBlock t={t}>{children}</CodeBlock>,
    code: ({ className, children }) => <code className={classNames(styles.inlineCode, className)}>{children}</code>,
    a: ({ href, children }) => (
      <a className={styles.link} href={href} target='_blank' rel='noreferrer'>
        {children}
      </a>
    ),
    table: ({ children }) => (
      <div className={styles.tableWrap}>
        <table className={styles.table}>{children}</table>
      </div>
    ),
    th: ({ children }) => <th>{children}</th>,
    td: ({ children }) => <td>{children}</td>,
    hr: () => <hr className={styles.hr} />,
  };

  return (
    <div className={styles.markdown}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {markdown}
      </ReactMarkdown>
    </div>
  );
};

export default HelpMarkdown;
