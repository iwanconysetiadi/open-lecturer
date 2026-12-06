import { ipcBridge } from '@/common';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  applySubmittedComparison,
  findSubmittedComparison,
  refreshComparisonSources,
  type CellEvidence,
} from './comparisonModel';

type Options = {
  conversationId: string | null;
  runId: string;
  questions: string[];
  rows: CellEvidence[][] | null;
  locked: Set<string>;
  onRows: (rows: CellEvidence[][]) => void;
};

/** Import completed tool results into the current table, never into another run. */
export function useComparisonResult(options: Options) {
  const latest = useRef(options);
  latest.current = options;
  const [syncing, setSyncing] = useState(false);
  const [failed, setFailed] = useState(false);
  const inFlight = useRef(false);
  const imported = useRef('');
  const sync = useCallback(async (): Promise<void> => {
    const current = latest.current;
    if (!current.conversationId || !current.rows || inFlight.current) return;
    inFlight.current = true;
    setSyncing(true);
    setFailed(false);
    try {
      const page = await ipcBridge.database.getConversationMessages.invoke({
        conversation_id: current.conversationId,
        limit: 100,
        content_mode: 'full',
      });
      const submission = findSubmittedComparison(page.items, current.runId);
      if (!submission) return;
      const fingerprint = JSON.stringify(submission);
      if (fingerprint === imported.current) return;
      const rows = await applySubmittedComparison(current.rows, submission, current.questions, current.locked);
      if (latest.current.runId !== current.runId || latest.current.conversationId !== current.conversationId) return;
      imported.current = fingerprint;
      latest.current.onRows(
        rows.map((row, rowIndex) =>
          row.map((cell, columnIndex) => {
            const existing = latest.current.rows?.[rowIndex]?.[columnIndex];
            return existing && !existing.stale && latest.current.locked.has(`${existing.reference.key}:${columnIndex}`)
              ? existing
              : cell;
          })
        )
      );
    } catch (error) {
      console.error('Could not apply Cita comparison result:', error);
      if (latest.current.runId === current.runId) setFailed(true);
    } finally {
      inFlight.current = false;
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    if (!options.conversationId || !options.rows) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    void sync();
    const unsubscribe = ipcBridge.conversation.responseStream.on((message) => {
      if (message.conversation_id !== options.conversationId) return;
      if (
        message.type === 'finish' ||
        (message.type.includes('tool') && (JSON.stringify(message.data) ?? '').includes('library_submit_comparison'))
      ) {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => void sync(), 400);
      }
    });
    return () => {
      unsubscribe();
      if (timer) clearTimeout(timer);
    };
  }, [options.conversationId, options.runId, Boolean(options.rows), sync]);

  const revalidate = useCallback(async (): Promise<CellEvidence[][] | null> => {
    const current = latest.current;
    if (!current.rows) return null;
    const rows = await refreshComparisonSources(current.rows);
    if (latest.current.runId !== current.runId || latest.current.rows !== current.rows) return null;
    latest.current.onRows(rows);
    return rows;
  }, []);
  useEffect(() => {
    const refresh = () => {
      void revalidate();
    };
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [revalidate]);

  return { sync, revalidate, syncing, failed };
}
