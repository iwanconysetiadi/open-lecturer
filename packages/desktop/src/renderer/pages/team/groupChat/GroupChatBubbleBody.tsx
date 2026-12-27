/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Paperclip } from '@icon-park/react';
import { useTranslation } from 'react-i18next';
import MarkdownView from '@/renderer/components/Markdown';
import { clampStyle, useIsClamped } from '../activity/useIsClamped';
import styles from './groupChat.module.css';

/** Messages taller than this many lines are folded behind "Expand". */
const COLLAPSED_LINES = 12;

const baseName = (path: string): string => path.split(/[\\/]/).filter(Boolean).pop() ?? path;

type Props = {
  body: string;
  files: ReadonlyArray<string>;
  /** Reveal the text character by character, like a reply being typed. */
  typewriter?: boolean;
};

const TYPING_INTERVAL_MS = 38;

/** The first `revealed` characters of `text`, growing while `active`. */
const useTypedText = (text: string, active: boolean): string => {
  const [count, setCount] = useState(active ? 0 : text.length);
  useEffect(() => {
    if (!active) {
      setCount(text.length);
      return;
    }
    setCount(0);
    const timer = window.setInterval(() => {
      setCount((value) => {
        if (value >= text.length) {
          window.clearInterval(timer);
          return value;
        }
        return value + 1;
      });
    }, TYPING_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [text, active]);
  return text.slice(0, count);
};

/** Markdown text of a bubble (folded when long) followed by its attachment chips. */
const GroupChatBubbleBody: React.FC<Props> = ({ body, files, typewriter = false }) => {
  const { t } = useTranslation();
  const shownBody = useTypedText(body, typewriter);
  const [expanded, setExpanded] = useState(false);
  const textRef = useRef<HTMLDivElement>(null);
  const isClamped = useIsClamped(textRef, [body, expanded]);
  const folded = isClamped && !expanded;

  return (
    <>
      <div
        ref={textRef}
        className={`${styles.markdown} text-14px leading-relaxed text-t-primary`}
        style={{
          ...(expanded ? undefined : clampStyle(COLLAPSED_LINES)),
          ...(folded ? { maskImage: 'linear-gradient(to bottom, #000 72%, transparent)' } : undefined),
        }}
      >
        <MarkdownView hiddenCodeCopyButton>{shownBody}</MarkdownView>
      </div>
      {isClamped || expanded ? (
        <span
          role='button'
          tabIndex={0}
          data-testid='team-group-chat-expand'
          className='mt-4px cursor-pointer self-start text-12px font-500 text-[color:var(--brand)]'
          onClick={() => setExpanded((value) => !value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              setExpanded((value) => !value);
            }
          }}
        >
          {expanded
            ? t('team.activity.collapse', { defaultValue: 'Collapse' })
            : t('team.activity.expand', { defaultValue: 'Expand' })}
        </span>
      ) : null}
      {files.length > 0 ? (
        <div className='mt-6px flex flex-wrap gap-6px' data-testid='team-group-chat-files'>
          {files.map((file) => (
            <span key={file} className={styles.fileChip} title={file}>
              <Paperclip theme='outline' size='12' fill='currentColor' />
              <span className='truncate'>{baseName(file)}</span>
            </span>
          ))}
        </div>
      ) : null}
    </>
  );
};

export default GroupChatBubbleBody;
