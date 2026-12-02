import { Button, Input, Modal } from '@arco-design/web-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

export type CommandItem = {
  id: string;
  label: string;
  hint?: string;
  run: () => void;
};

type CommandPaletteProps = {
  visible: boolean;
  commands: CommandItem[];
  onClose: () => void;
};

/** Keyboard-first command surface for advanced users; the visible UI stays uncluttered. */
const CommandPalette: React.FC<CommandPaletteProps> = ({ visible, commands, onClose }) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return commands;
    return commands.filter((command) => command.label.toLowerCase().includes(needle));
  }, [commands, query]);

  useEffect(() => {
    if (visible) {
      setQuery('');
      setCursor(0);
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) return undefined;
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setCursor((current) => (filtered.length ? (current + 1) % filtered.length : 0));
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setCursor((current) => (filtered.length ? (current - 1 + filtered.length) % filtered.length : 0));
        return;
      }
      if (event.key === 'Enter') {
        const command = filtered[cursor];
        if (!command) return;
        event.preventDefault();
        onClose();
        command.run();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [visible, filtered, cursor, onClose]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [cursor]);

  return (
    <Modal
      visible={visible}
      onCancel={onClose}
      footer={null}
      closable={false}
      alignCenter
      style={{ width: 520 }}
      className='command-palette-modal'
    >
      <div className='flex flex-col'>
        <div className='border-b border-border-2 px-12px py-8px'>
          <Input
            autoFocus
            value={query}
            onChange={(value) => {
              setQuery(value);
              setCursor(0);
            }}
            placeholder={t('common.visualization.command.placeholder')}
            aria-label={t('common.visualization.command.placeholder')}
          />
        </div>
        <div ref={listRef} className='max-h-360px overflow-y-auto py-4px' role='listbox'>
          {filtered.map((command, index) => (
            <Button
              key={command.id}
              type='text'
              long
              role='option'
              aria-selected={index === cursor}
              data-active={index === cursor}
              onMouseEnter={() => setCursor(index)}
              onClick={() => {
                onClose();
                command.run();
              }}
              className={`!flex !h-30px !justify-between !px-12px !text-12px ${
                index === cursor ? '!bg-1 !text-t-primary' : '!text-t-secondary'
              }`}
            >
              <span className='min-w-0 truncate'>{command.label}</span>
              {command.hint ? <span className='shrink-0 text-10px text-t-tertiary'>{command.hint}</span> : null}
            </Button>
          ))}
          {!filtered.length ? (
            <p className='m-0 px-12px py-14px text-11px text-t-tertiary'>
              {t('common.visualization.command.noResults')}
            </p>
          ) : null}
        </div>
        <div className='flex items-center justify-between border-t border-border-2 px-12px py-5px text-10px text-t-tertiary'>
          <span>{t('common.visualization.command.title')}</span>
          <span>{t('common.visualization.command.shortcut')}</span>
        </div>
      </div>
    </Modal>
  );
};

export default CommandPalette;
