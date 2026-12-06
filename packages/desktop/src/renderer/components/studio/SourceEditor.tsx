import { Button, Tooltip } from '@arco-design/web-react';
import { indentSelection, redo, undo } from '@codemirror/commands';
import { openSearchPanel } from '@codemirror/search';
import { RangeSet } from '@codemirror/state';
import { Decoration, EditorView, GutterMarker, gutter } from '@codemirror/view';
import { Code, FileText, Formula, Pic, Quote, Redo, Search, Undo } from '@icon-park/react';
import { langs } from '@uiw/codemirror-extensions-langs';
import CodeMirror from '@uiw/react-codemirror';
import React, { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { LatexDiagnosticDto } from '@/common/adapter/ipcBridge';
import { useThemeContext } from '@renderer/hooks/context/ThemeContext';
import styles from './Studio.module.css';

export type SourceEditorHandle = { jumpToLine: (line: number) => void; insert: (text: string) => void };
type Props = {
  source: string;
  name?: string;
  path?: string;
  editable: boolean;
  diagnostics: LatexDiagnosticDto[];
  onChange: (value: string) => void;
  onCitations?: () => void;
  onAssets?: () => void;
};

class ProblemMarker extends GutterMarker {
  constructor(
    private severity: string,
    private message: string
  ) {
    super();
  }
  toDOM(): HTMLElement {
    const marker = document.createElement('span');
    marker.className = this.severity === 'error' ? styles.errorMarker : styles.warningMarker;
    marker.textContent = '●';
    marker.title = this.message;
    return marker;
  }
}

const SourceEditor = forwardRef<SourceEditorHandle, Props>(function SourceEditor(
  { source, name, path, editable, diagnostics, onChange, onCitations, onAssets },
  ref
) {
  const { t } = useTranslation();
  const { theme } = useThemeContext();
  const editor = useRef<EditorView | null>(null);
  const insert = (text: string) => {
    const view = editor.current;
    if (!view || !editable) return;
    const selection = view.state.selection.main;
    view.dispatch({
      changes: { from: selection.from, to: selection.to, insert: text },
      selection: { anchor: selection.from + text.length },
    });
    view.focus();
  };
  useImperativeHandle(ref, () => ({
    insert,
    jumpToLine: (number) => {
      const view = editor.current;
      if (!view) return;
      const line = view.state.doc.line(Math.max(1, Math.min(number, view.state.doc.lines)));
      view.dispatch({
        selection: { anchor: line.from },
        effects: EditorView.scrollIntoView(line.from, { y: 'center' }),
      });
      view.focus();
    },
  }));
  const extensions = useMemo(
    () => [
      langs.tex(),
      EditorView.theme({
        '&': { height: '100%', fontSize: '13px', backgroundColor: 'var(--bg-base)', color: 'var(--text-primary)' },
        '.cm-scroller': {
          overflow: 'auto',
          fontFamily: 'var(--code-font-family, ui-monospace, SFMono-Regular, Consolas, monospace)',
          lineHeight: '1.6',
        },
        '.cm-content': { padding: '10px 0' },
        '.cm-gutters': {
          backgroundColor: 'var(--bg-1)',
          color: 'var(--text-secondary)',
          borderRight: '1px solid var(--border-base)',
        },
        '.cm-activeLine, .cm-activeLineGutter': {
          backgroundColor: 'color-mix(in srgb, var(--primary) 5%, var(--bg-base))',
        },
        '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': {
          backgroundColor: 'color-mix(in srgb, var(--primary) 16%, var(--bg-base))',
        },
      }),
      EditorView.decorations.compute(['doc'], (state) =>
        Decoration.set(
          diagnostics.flatMap((diagnostic) => {
            if (!diagnostic.line || diagnostic.line < 1 || diagnostic.line > state.doc.lines) return [];
            const line = state.doc.line(diagnostic.line);
            if (line.from === line.to) return [];
            return [
              Decoration.mark({
                class: diagnostic.severity === 'error' ? styles.errorUnderline : styles.warningUnderline,
                attributes: { title: diagnostic.message },
              }).range(line.from, line.to),
            ];
          }),
          true
        )
      ),
      gutter({
        class: styles.problemGutter,
        markers: (view) =>
          RangeSet.of(
            diagnostics.flatMap((diagnostic) => {
              if (!diagnostic.line || diagnostic.line < 1 || diagnostic.line > view.state.doc.lines) return [];
              return [
                new ProblemMarker(diagnostic.severity, diagnostic.message).range(
                  view.state.doc.line(diagnostic.line).from
                ),
              ];
            }),
            true
          ),
      }),
    ],
    [diagnostics]
  );
  const actions = [
    { key: 'undo', Icon: Undo, run: () => editor.current && undo(editor.current) },
    { key: 'redo', Icon: Redo, run: () => editor.current && redo(editor.current) },
    { key: 'find', Icon: Search, run: () => editor.current && openSearchPanel(editor.current) },
    { key: 'indent', Icon: Code, run: () => editor.current && indentSelection(editor.current) },
    { key: 'equation', Icon: Formula, run: () => insert('\\begin{equation}\n  \n  \\label{eq:}\n\\end{equation}\n') },
    ...(onCitations ? [{ key: 'citation', Icon: Quote, run: onCitations }] : []),
    ...(onAssets ? [{ key: 'figure', Icon: Pic, run: onAssets }] : []),
  ] as const;
  return (
    <section className={styles.editorPane}>
      <div className={styles.paneHeader}>
        <FileText size={15} className='text-primary' />
        <span className={styles.fileTitle} title={path}>
          {name ?? t('studio.latex.source')}
        </span>
        <span className={styles.subtleLabel}>{t('studio.latex.source')}</span>
      </div>
      <div className={styles.editorTools}>
        {actions.map(({ key, Icon, run }) => (
          <Tooltip key={key} content={t(`studio.latex.ui.${key}`)}>
            <Button
              type='text'
              size='mini'
              disabled={!editable}
              aria-label={t(`studio.latex.ui.${key}`)}
              icon={<Icon size={15} />}
              onClick={run}
            />
          </Tooltip>
        ))}
      </div>
      <div className={styles.editorContent}>
        <CodeMirror
          className={styles.editorHost}
          value={source}
          onChange={onChange}
          extensions={extensions}
          theme={theme === 'dark' ? 'dark' : 'light'}
          height='100%'
          basicSetup={{ lineNumbers: true, foldGutter: true }}
          editable={editable}
          onCreateEditor={(view) => {
            editor.current = view;
          }}
        />
      </div>
    </section>
  );
});

export default SourceEditor;
