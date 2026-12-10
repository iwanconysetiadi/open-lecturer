import React from 'react';
import { Button } from '@arco-design/web-react';
import type { Copy } from '../copy';
import styles from './sections.module.css';
import { Download } from '../icons';

type Platform = 'windows' | 'macos' | 'linux';
type Release = { version: string; published: boolean } & Record<Platform, { url: string | null; format: string }>;
declare const __DESKTOP_RELEASE__: Release;
const RELEASE = __DESKTOP_RELEASE__;
const PLATFORMS: Platform[] = ['windows', 'macos', 'linux'];
const NAMES = ['Windows', 'macOS', 'Linux'];

export default function DownloadsSection({ copy }: { copy: Copy }): React.ReactElement {
  return (
    <section className={`container section-space ${styles.downloadCompact}`} id='downloads'>
      <div className={styles.downloadPlatforms}>
        {PLATFORMS.map((platform, index) => {
          const asset = RELEASE[platform];
          const available = RELEASE.published && asset.url?.startsWith('https://');
          return available ? (
            <a key={platform} href={asset.url!} className={styles.downloadCompactLink}>
              <Download size={18} aria-hidden='true' />
              {copy.downloadFor} {NAMES[index]}
            </a>
          ) : (
            <Button
              key={platform}
              className={styles.downloadCompactLink}
              type='outline'
              disabled
              title={copy.releaseSoon}
            >
              <Download size={18} aria-hidden='true' />
              {copy.downloadFor} {NAMES[index]}
            </Button>
          );
        })}
      </div>
    </section>
  );
}
