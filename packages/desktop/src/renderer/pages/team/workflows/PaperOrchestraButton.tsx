import { Alert, Button, Form, Input, InputNumber, Modal, Switch } from '@arco-design/web-react';
import { MusicList } from '@icon-park/react';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { buildPaperOrchestraBrief } from './paperOrchestra';

type Props = { disabled?: boolean; onPrepare: (prompt: string) => void };

/** Configure a paper-writing brief and hand it to the normal leader composer. */
export default function PaperOrchestraButton({ disabled, onPrepare }: Props) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const [brief, setBrief] = useState('');
  const [materials, setMaterials] = useState('');
  const [guidelines, setGuidelines] = useState('');
  const [plotting, setPlotting] = useState(false);
  const [rounds, setRounds] = useState(1);
  return (
    <>
      <Button
        type='text'
        size='small'
        disabled={disabled}
        icon={<MusicList size={16} />}
        onClick={() => setVisible(true)}
      >
        {t('team.paperOrchestra.title')}
      </Button>
      <Modal
        title={t('team.paperOrchestra.title')}
        visible={visible}
        style={{ width: 'min(640px, 94vw)' }}
        okText={t('team.paperOrchestra.prepare')}
        cancelText={t('common.cancel')}
        okButtonProps={{ disabled: !brief.trim() }}
        onCancel={() => setVisible(false)}
        onOk={() => {
          onPrepare(buildPaperOrchestraBrief({ brief, materials, guidelines, plotting, reviewRounds: rounds }));
          setVisible(false);
        }}
      >
        <p className='mt-0 text-13px text-t-secondary'>{t('team.paperOrchestra.description')}</p>
        <Form layout='vertical'>
          <Form.Item label={t('team.paperOrchestra.brief')} required>
            <Input.TextArea
              value={brief}
              onChange={setBrief}
              autoSize={{ minRows: 3, maxRows: 6 }}
              aria-label={t('team.paperOrchestra.brief')}
            />
          </Form.Item>
          <Form.Item label={t('team.paperOrchestra.materials')} extra={t('team.paperOrchestra.materialsHint')}>
            <Input.TextArea
              value={materials}
              onChange={setMaterials}
              autoSize={{ minRows: 2, maxRows: 4 }}
              aria-label={t('team.paperOrchestra.materials')}
            />
          </Form.Item>
          <Form.Item label={t('team.paperOrchestra.guidelines')}>
            <Input value={guidelines} onChange={setGuidelines} aria-label={t('team.paperOrchestra.guidelines')} />
          </Form.Item>
          <div className='flex flex-wrap items-center gap-24px'>
            <Form.Item label={t('team.paperOrchestra.plotting')}>
              <Switch checked={plotting} onChange={setPlotting} aria-label={t('team.paperOrchestra.plotting')} />
            </Form.Item>
            <Form.Item label={t('team.paperOrchestra.rounds')}>
              <InputNumber
                min={1}
                max={3}
                precision={0}
                value={rounds}
                onChange={(value) => setRounds(value ?? 1)}
                aria-label={t('team.paperOrchestra.rounds')}
              />
            </Form.Item>
          </div>
        </Form>
        <Alert type='info' content={t('team.paperOrchestra.draftHint')} />
      </Modal>
    </>
  );
}
