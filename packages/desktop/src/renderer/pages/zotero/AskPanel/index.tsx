import { Alert, Button, Message, Popover, Select, Tag } from '@arco-design/web-react';
import { Close, Copy, Info, Search } from '@icon-park/react';
import React, { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { findPassages } from '@/common/utils/textRetrieval';
import { getZoteroAttachments, getZoteroFulltext, type ZoteroReference } from '@renderer/services/zotero';
import { openExternalUrl } from '@renderer/utils/platform';
import LibraryPanel from '../LibraryPanel';
import {
  answerLanguage,
  buildAskEvidencePrompt,
  buildAskSearchPrompt,
  buildRitaSynthesisPrompt,
  type ResearchRun,
  type SourceEvidence,
} from './prompt';
import { uploadEvidencePdfs } from './handoff';
import ReferencesChatPanel from './ReferencesChatPanel';
import ResearchQuestionPicker from './ResearchQuestionPicker';
import { useReferencesConversation } from './useReferencesConversation';
import styles from './AskPanel.module.css';

const MAX_SELECTED = 8;
const MAX_CHARS_PER_SOURCE = 2400;

const AskPanel: React.FC = () => {
  const { t, i18n } = useTranslation();
  const cita = useReferencesConversation('ask', 'zotero-references');
  const rita = useReferencesConversation('ask-rita', 'research-reader');
  const [activeAssistant, setActiveAssistant] = useState<'cita' | 'rita'>('cita');
  const [synthesizing, setSynthesizing] = useState(false);
  const [references, setReferences] = useState<ZoteroReference[]>([]);
  const [question, setQuestion] = useState('');
  const [collectionKey, setCollectionKey] = useState('');
  const [asking, setAsking] = useState(false);
  const [searched, setSearched] = useState(0);
  const [run, setRun] = useState<ResearchRun | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const evidence = useMemo(
    () => run?.sources.flatMap((source) => source.passages.map((passage) => ({ source, passage }))) ?? [],
    [run]
  );
  const selected = evidence[selectedIndex];
  const sourceLabel = (reference: ZoteroReference): string => {
    const authors =
      reference.creators.length > 2 ? `${reference.creators[0]}, ${t('zotero.etAl')}` : reference.creators.join(', ');
    return [authors || t('zotero.unknownAuthors'), reference.year?.match(/\d{4}/u)?.[0]].filter(Boolean).join(' · ');
  };

  const retrieve = useCallback(async () => {
    const normalizedQuestion = question.trim();
    if (!normalizedQuestion || !references.length || asking) return;
    setAsking(true);
    setSearched(0);
    try {
      const sources = await Promise.all(
        references.map(async (reference): Promise<SourceEvidence> => {
          let attachmentKey: string | null = null;
          let version: number | null = null;
          try {
            const attachments = await getZoteroAttachments(reference.key);
            const attachment =
              attachments.find((item) => (item.contentType ?? '').toLowerCase().includes('pdf')) ?? attachments[0];
            attachmentKey = attachment?.key ?? null;
            version = attachment?.version ?? null;
            const text = attachment ? await getZoteroFulltext(attachment.key) : null;
            const passages = findPassages(text?.content ?? '', normalizedQuestion, {
              maxPassages: 4,
              maxChars: MAX_CHARS_PER_SOURCE,
              maxQuoteChars: 1200,
              contextSentences: 1,
            });
            return {
              reference,
              attachmentKey,
              version,
              passages,
              state: !text?.content.trim() ? 'noText' : passages.length ? 'matched' : 'noMatch',
            };
          } catch (error) {
            console.error('Could not retrieve Ask Library source:', reference.key, error);
            return { reference, attachmentKey, version, passages: [], state: 'failed' };
          } finally {
            setSearched((count) => count + 1);
          }
        })
      );
      setRun({ question: normalizedQuestion, sources });
      setSelectedIndex(0);
    } finally {
      setAsking(false);
    }
  }, [asking, question, references]);

  const language = answerLanguage(i18n.language);
  const prompt = useMemo(() => {
    if (!run || !evidence.length) return '';
    return buildAskEvidencePrompt({ question: run.question, sources: run.sources, language });
  }, [evidence, language, run]);
  const ritaPrompt = useMemo(() => {
    if (!run || !evidence.length) return '';
    return buildRitaSynthesisPrompt({ question: run.question, sources: run.sources, language });
  }, [evidence, language, run]);

  const handoffToRita = useCallback(async (): Promise<void> => {
    if (!run || !evidence.length || !ritaPrompt || synthesizing) return;
    setSynthesizing(true);
    try {
      if (rita.assistant && !rita.assistant.state.enabled) await rita.enable();
      const files = await uploadEvidencePdfs(run.sources);
      const created = await rita.create(ritaPrompt, run.question.slice(0, 100), files, { replace: true });
      if (created) setActiveAssistant('rita');
    } catch (error) {
      console.error('Could not hand off References evidence to Rita:', error);
      Message.error(t('zotero.ritaHandoffFailed'));
    } finally {
      setSynthesizing(false);
    }
  }, [evidence.length, rita, run, ritaPrompt, synthesizing, t]);

  const openSource = async (): Promise<void> => {
    if (!selected?.source.attachmentKey) return;
    try {
      await openExternalUrl(`zotero://open-pdf/library/items/${encodeURIComponent(selected.source.attachmentKey)}`);
    } catch (error) {
      console.error('Could not open Ask Library source:', error);
      Message.error(t('zotero.openInZoteroFailed'));
    }
  };

  const initialPrompt =
    prompt ||
    buildAskSearchPrompt({
      question: question.trim(),
      references,
      collectionKey,
      language,
    });

  return (
    <LibraryPanel
      onCollectionChange={setCollectionKey}
      selection={{
        references,
        max: MAX_SELECTED,
        disabled: asking || synthesizing || activeAssistant === 'rita' || cita.creating || Boolean(cita.conversationId),
        onChange: (next) => {
          setReferences(next);
          setRun(null);
          setActiveAssistant('cita');
        },
      }}
      toolbarExtra={
        <Tag size='small'>{t('zotero.compareSelected', { count: references.length, max: MAX_SELECTED })}</Tag>
      }
      inspector={
        activeAssistant === 'rita' ? (
          <ReferencesChatPanel
            chat={rita}
            prompt={ritaPrompt}
            name={run?.question || question.trim()}
            disabled={synthesizing}
            assistantId='research-reader'
            fallbackName='Rita'
            fallbackRole={t('zotero.ritaRole')}
            showSetup={false}
            onBack={() => setActiveAssistant('cita')}
            backLabel={t('zotero.backToCita')}
            emptyMessage={t('zotero.ritaHandoffFailed')}
            errorMessage={t('zotero.ritaHandoffFailed')}
          />
        ) : (
          <ReferencesChatPanel
            chat={cita}
            prompt={initialPrompt}
            name={question.trim()}
            disabled={asking || !question.trim()}
            assistantId='zotero-references'
            fallbackName={t('zotero.citaName')}
            fallbackRole={t('zotero.citaRole')}
            onSynthesize={evidence.length > 0 ? () => void handoffToRita() : undefined}
            synthesizeLabel={t('zotero.synthesizeWithRita')}
            synthesizeLoading={synthesizing}
            synthesizeDisabled={
              asking ||
              synthesizing ||
              rita.creating ||
              rita.loadingAssistant ||
              (rita.backend === 'open-lecturer' && !rita.modelSelection.current_model) ||
              !ritaPrompt
            }
          >
            <section className={styles.controls} aria-label={t('zotero.askQuestion')} aria-busy={asking}>
              <div className={styles.toolbar}>
                <span className='font-600 text-t-primary'>{t('zotero.askQuestion')}</span>
                <Popover content={<span className='text-12px'>{t('zotero.askMethod')}</span>}>
                  <Button type='text' size='mini' icon={<Info size={14} />} aria-label={t('zotero.askMethod')} />
                </Popover>
              </div>
              <span className='text-t-tertiary'>
                {references.length
                  ? t('zotero.askScope', { count: references.length })
                  : t(collectionKey ? 'zotero.askCollectionScope' : 'zotero.askLibraryScope')}
              </span>
              <div className={styles.selectedPapers}>
                {references.map((reference) => (
                  <div key={reference.key} className={styles.selectedPaper}>
                    <span className='truncate' title={reference.title}>
                      {reference.title}
                    </span>
                    <Button
                      type='text'
                      size='mini'
                      icon={<Close size={12} />}
                      aria-label={t('common.remove')}
                      disabled={asking}
                      onClick={() => {
                        setReferences((current) => current.filter((item) => item.key !== reference.key));
                        setRun(null);
                        setActiveAssistant('cita');
                      }}
                    />
                  </div>
                ))}
              </div>
              <ResearchQuestionPicker
                label={t('zotero.askQuestion')}
                value={question}
                onChange={(value) => {
                  setQuestion(value);
                  setRun(null);
                  setActiveAssistant('cita');
                }}
                disabled={asking}
                maxLength={1000}
                placeholder={t('zotero.askQuestionPlaceholder')}
              />
              <Button
                type='secondary'
                size='small'
                long
                icon={<Search size={14} />}
                loading={asking}
                disabled={!references.length || !question.trim()}
                onClick={() => void retrieve()}
              >
                {t('zotero.compareRun')}
              </Button>
              {asking && (
                <span role='status'>{t('zotero.askProgress', { count: searched, total: references.length })}</span>
              )}
              <span className='text-t-tertiary'>{t('zotero.askLocalOnly')}</span>
              {run && (
                <div className={styles.results}>
                  <span className='font-600 text-t-primary'>{run.question}</span>
                  <span className='text-t-tertiary'>
                    {t('zotero.askRetrievalSummary', {
                      papers: run.sources.length,
                      sources: run.sources.filter((source) => source.passages.length > 0).length,
                      passages: evidence.length,
                    })}
                  </span>
                  {!evidence.length && (
                    <Alert
                      type='warning'
                      title={t('zotero.insufficientEvidence')}
                      content={t('zotero.askNoEvidence')}
                    />
                  )}
                  {evidence.length > 0 && (
                    <Select
                      size='small'
                      aria-label={t('zotero.askInspectEvidence')}
                      value={selectedIndex}
                      onChange={setSelectedIndex}
                      options={evidence.map(({ source }, index) => ({
                        value: index,
                        label: `[${index + 1}] ${source.reference.title}`,
                      }))}
                    />
                  )}
                  {selected && (
                    <>
                      <span className='font-600 text-t-primary'>{selected.source.reference.title}</span>
                      <span>{sourceLabel(selected.source.reference)}</span>
                      <blockquote className={styles.quote}>{selected.passage.quote}</blockquote>
                      <span className={styles.locator}>
                        {t('zotero.compareLocator', {
                          attachment: selected.source.attachmentKey,
                          start: selected.passage.start,
                          end: selected.passage.end,
                        })}
                      </span>
                      {selected.source.version !== null && (
                        <span className='text-t-tertiary'>
                          {t('zotero.compareVersion', { version: selected.source.version })}
                        </span>
                      )}
                      <div className={styles.sourceActions}>
                        <Button size='mini' disabled={!selected.source.attachmentKey} onClick={() => void openSource()}>
                          {t('zotero.openInZotero')}
                        </Button>
                        <Button
                          size='mini'
                          icon={<Copy size={12} />}
                          onClick={() =>
                            void navigator.clipboard
                              .writeText(selected.passage.quote)
                              .catch(() => Message.error(t('zotero.copyFailed')))
                          }
                        >
                          {t('common.copy')}
                        </Button>
                      </div>
                    </>
                  )}
                  {run.sources
                    .filter((source) => source.state !== 'matched')
                    .map((source) => (
                      <div key={source.reference.key} className={styles.unavailableSource}>
                        <span className='truncate' title={source.reference.title}>
                          {source.reference.title}
                        </span>
                        <span className='text-t-tertiary'>
                          {t(
                            source.state === 'failed'
                              ? 'zotero.askFailed'
                              : source.state === 'noText'
                                ? 'zotero.sourceNoText'
                                : 'zotero.compareNoMatch'
                          )}
                        </span>
                      </div>
                    ))}
                  {evidence.length > 0 && (
                    <>
                      <span className='text-t-tertiary'>
                        {t('zotero.askTokenEstimate', { count: Math.ceil(prompt.length / 4) })}
                      </span>
                      <Button
                        type='primary'
                        size='small'
                        long
                        loading={synthesizing}
                        disabled={
                          asking ||
                          synthesizing ||
                          rita.creating ||
                          rita.loadingAssistant ||
                          (rita.backend === 'open-lecturer' && !rita.modelSelection.current_model) ||
                          !ritaPrompt
                        }
                        onClick={() => void handoffToRita()}
                      >
                        {t('zotero.synthesizeWithRita')}
                      </Button>
                      {synthesizing && <span role='status'>{t('zotero.synthesizingWithRita')}</span>}
                      <span className='text-t-tertiary'>{t('zotero.ritaSynthesisHint')}</span>
                    </>
                  )}
                </div>
              )}
            </section>
          </ReferencesChatPanel>
        )
      }
    />
  );
};

export default AskPanel;
