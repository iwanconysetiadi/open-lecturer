/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import { Close } from '@icon-park/react';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatByteSize } from '@/renderer/services/i18n/format';
import { getFileExtension } from '@/renderer/services/FileService';
import { ipcBridge } from '@/common';
import { Button, Image, Tooltip } from '@arco-design/web-react';
import fileIcon from '@/renderer/assets/icons/file-icon.svg';

const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.svg']);

// Substring from the base64-encoded "Image not found" placeholder SVG returned by getImageBase64 on ENOENT.
// This is the aligned base64 encoding of ">Image not found<" within the SVG data URL.
const IMAGE_NOT_FOUND_B64_MARKER = 'kltYWdlIG5vdCBmb3VuZD';
const MAX_IMAGE_RETRIES = 5;
const IMAGE_RETRY_DELAY_MS = 800;

const isImageFile = (path: string): boolean => {
  const ext = path.toLowerCase().slice(path.lastIndexOf('.'));
  return IMAGE_EXTS.has(ext);
};

interface FilePreviewProps {
  path: string;
  onRemove: () => void;
  readonly?: boolean;
  /** Optional tooltip shown on the chip (e.g. "sent as a file path"). */
  hint?: string;
}

const FilePreview: React.FC<FilePreviewProps> = ({ path, onRemove, readonly = false, hint }) => {
  // Defensive check: ensure path is a string
  if (typeof path !== 'string') {
    console.error('[FilePreview] Invalid path type:', typeof path, path);
    return null;
  }

  const isImage = isImageFile(path);
  // 直接从路径中提取文件名，不清理时间戳后缀
  // Extract filename directly from path without cleaning timestamp suffix
  const file_name = path.split(/[\\/]/).pop() || '';
  const fileExt = getFileExtension(path).toUpperCase().replace('.', '');
  const { i18n, t } = useTranslation();
  const [imageUrl, setImageUrl] = useState<string>('');
  const [fileSize, setFileSize] = useState<string>('');

  useEffect(() => {
    // 获取文件大小
    ipcBridge.fs.getFileMetadata
      .invoke({ path })
      .then((metadata) => {
        setFileSize(formatByteSize(metadata.size, i18n.language));
      })
      .catch((error) => {
        console.error('[FilePreview] Failed to get file metadata:', { path, error });
      });

    // 如果是图片，获取图片的base64
    // Retry when the file is not found yet (race condition: display message rendered
    // before the backend finishes copying the pasted image to the workspace).
    if (isImage) {
      let cancelled = false;
      let retryCount = 0;
      let retryTimer: ReturnType<typeof setTimeout>;

      const loadImage = () => {
        ipcBridge.fs.getImageBase64
          .invoke({ path })
          .then((base64) => {
            if (cancelled) return;
            if (!base64) {
              setImageUrl('');
              return;
            }
            if (base64.includes(IMAGE_NOT_FOUND_B64_MARKER) && retryCount < MAX_IMAGE_RETRIES) {
              retryCount++;
              retryTimer = setTimeout(loadImage, IMAGE_RETRY_DELAY_MS);
            } else {
              setImageUrl(base64);
            }
          })
          .catch((error) => {
            if (cancelled) return;
            console.error('[FilePreview] Failed to load image:', { path, error });
          });
      };

      loadImage();

      return () => {
        cancelled = true;
        clearTimeout(retryTimer);
      };
    }

    return undefined;
  }, [isImage, path]);

  const handleRemove = (e: Event) => {
    e.stopPropagation();
    onRemove();
  };

  const removeButton = !readonly && (
    <Button
      htmlType='button'
      size='mini'
      shape='circle'
      icon={<Close theme='outline' size='12' />}
      aria-label={t('common.remove')}
      title={t('common.remove')}
      className='absolute -top-6px -end-6px z-10 !flex !h-24px !w-24px !items-center !justify-center !border !border-solid !b-color-border-2 !bg-bg-1 !text-t-secondary !shadow-md hover:!text-t-primary'
      onClick={handleRemove}
    />
  );

  const withHint = (chip: React.ReactElement) => (hint ? <Tooltip content={hint}>{chip}</Tooltip> : chip);

  if (isImage) {
    return withHint(
      <div className='group relative inline-flex w-96px shrink-0 flex-col gap-5px'>
        <div className='flex h-72px items-center justify-center overflow-hidden rd-10px border-1 border-solid b-color-border-2 bg-bg-2 transition-shadow group-hover:shadow-sm'>
          <Image
            src={imageUrl}
            alt={file_name}
            width={94}
            height={70}
            className='h-full w-full cursor-pointer object-cover'
            style={{ display: imageUrl ? 'block' : 'none', objectFit: 'cover' }}
            preview={Boolean(imageUrl)}
          />
          {!imageUrl && <div className='h-full w-full animate-pulse bg-bg-3' aria-hidden='true' />}
        </div>
        <span className='truncate px-1px text-11px leading-14px text-t-secondary' title={file_name}>
          {file_name}
        </span>
        {removeButton}
      </div>
    );
  }

  return withHint(
    <div className='group relative inline-flex h-72px w-240px shrink-0 items-center gap-10px rd-10px border-1 border-solid b-color-border-2 bg-bg-1 px-10px transition-shadow hover:shadow-sm'>
      <div className='flex h-44px w-44px shrink-0 items-center justify-center rd-8px bg-bg-2 p-8px'>
        <img className='h-full w-full object-contain' src={fileIcon} alt='' />
      </div>
      <div className='flex min-w-0 flex-1 flex-col gap-3px'>
        <span className='truncate text-13px font-500 text-t-primary' title={file_name}>
          {file_name}
        </span>
        <span className='text-11px leading-15px text-t-secondary'>
          {fileExt || t('common.file')} <span aria-hidden='true'>·</span> {fileSize || '…'}
        </span>
      </div>
      {removeButton}
    </div>
  );
};

export default FilePreview;
