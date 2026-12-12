import React from 'react';
import { Button } from '@arco-design/web-react';
import type { Copy } from '../copy';
import styles from './sections.module.css';
import { Download } from '../icons';
import { splitRemaining, useLaunchRemaining } from '../launch';

type Platform = 'windows' | 'macos' | 'linux';
type Release = { version: string; published: boolean } & Record<Platform, { url: string | null; urlIntel?: string; format: string }>;
declare const __DESKTOP_RELEASE__: Release;
const RELEASE = __DESKTOP_RELEASE__;
const PLATFORMS: Platform[] = ['windows', 'macos', 'linux'];
const NAMES = ['Windows', 'macOS (Apple Silicon)', 'Linux'];

export default function DownloadsSection({ copy }: { copy: Copy }): React.ReactElement {
  const remaining = useLaunchRemaining();
  const launched = remaining <= 0;
  const t = splitRemaining(remaining);
  return (
    <section className={`container section-space ${styles.downloadCompact}`} id='downloads'>
      {!launched && (
        <div className={styles.launchCountdown} role='timer' aria-live='off'>
          <span className={styles.launchLabel}>{copy.launchIn}</span>
          <div className={styles.launchCells}>
            {[t.d, t.h, t.m, t.s].map((v, i) => (
              <div key={i} className={styles.launchCell}>
                <strong>{String(v).padStart(2, '0')}</strong>
                <small>{copy.launchUnits[i]}</small>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className={styles.downloadPlatforms}>
        {PLATFORMS.map((platform, index) => {
          const asset = RELEASE[platform];
          const available = launched && RELEASE.published && asset.url?.startsWith('https://');
          return available ? (
            <React.Fragment key={platform}>
              <a href={asset.url!} className={styles.downloadCompactLink}>
                <Download size={18} aria-hidden='true' />
                {copy.downloadFor} {NAMES[index]}
              </a>
              {asset.urlIntel?.startsWith('https://') && (
                <a href={asset.urlIntel} className={styles.downloadCompactLink}>
                  <Download size={18} aria-hidden='true' />
                  {copy.downloadFor} macOS (Intel)
                </a>
              )}
            </React.Fragment>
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
