import { Button, Modal } from '@arco-design/web-react';
import { Down } from '@icon-park/react';
import React from 'react';
import { useTranslation } from 'react-i18next';
import type { DataOperation, PlotKind, ScientificDataset } from '../dataUtils';

type LineageDialogProps = {
  visible: boolean;
  source: ScientificDataset;
  dataset: ScientificDataset;
  operations: DataOperation[];
  xColumn: string;
  yColumns: string[];
  plotKind: PlotKind;
  onClose: () => void;
};

/** Provenance chain from the selected file to the current figure. Values are recorded, not inferred. */
const LineageDialog: React.FC<LineageDialogProps> = ({
  visible,
  source,
  dataset,
  operations,
  xColumn,
  yColumns,
  plotKind,
  onClose,
}) => {
  const { t } = useTranslation();
  const plotLabel = t(`common.visualization.${plotKind}`);

  return (
    <Modal
      title={t('common.visualization.lineage.title')}
      visible={visible}
      onCancel={onClose}
      style={{ width: 560 }}
      footer={<Button onClick={onClose}>{t('common.close')}</Button>}
    >
      <div className='flex flex-col'>
        <LineageNode
          label={t('common.visualization.lineage.source')}
          primary={source.source}
          secondary={`${source.name} · ${t('common.visualization.dataset.rows', { count: source.rows.length })}`}
        />
        {operations.map((operation, index) => (
          <React.Fragment key={`${operation.timestamp}-${index}`}>
            <Connector />
            <LineageNode
              label={t('common.visualization.lineage.step', { index: index + 1 })}
              primary={operation.label}
              secondary={operation.detail}
            />
          </React.Fragment>
        ))}
        <Connector />
        <LineageNode
          label={t('common.visualization.lineage.figure')}
          primary={t('common.visualization.figure.label')}
          secondary={`${plotLabel} · ${xColumn} → ${yColumns.join(', ') || '—'}`}
          accent
        />
        {!operations.length ? (
          <p className='mb-0 mt-10px text-10px leading-16px text-t-tertiary'>
            {t('common.visualization.lineage.noSteps')}
          </p>
        ) : (
          <p className='mb-0 mt-10px text-10px leading-16px text-t-tertiary'>
            {t('common.visualization.dataset.rows', { count: dataset.rows.length })}
            <span aria-hidden> · </span>
            {t('common.visualization.inspector.transformations', { count: operations.length })}
          </p>
        )}
      </div>
    </Modal>
  );
};

const Connector: React.FC = () => (
  <div className='ml-10px flex h-16px items-center text-t-tertiary' aria-hidden>
    <Down theme='outline' size='10' />
  </div>
);

const LineageNode: React.FC<{ label: string; primary: string; secondary: string; accent?: boolean }> = ({
  label,
  primary,
  secondary,
  accent = false,
}) => (
  <div className={`rounded-5px border px-10px py-7px ${accent ? 'border-primary bg-1' : 'border-border-2 bg-base'}`}>
    <div className='text-9px font-600 uppercase tracking-wide text-t-tertiary'>{label}</div>
    <div className='mt-2px truncate text-12px font-500 text-t-primary' title={primary}>
      {primary}
    </div>
    <div className='mt-1px truncate text-10px text-t-tertiary' title={secondary}>
      {secondary}
    </div>
  </div>
);

export default LineageDialog;
