import React from 'react';

type IconProps = { size?: number };

/** Windows logo: four panes. */
export function WindowsIcon({ size = 14 }: IconProps): React.ReactElement {
  return (
    <svg width={size} height={size} viewBox='0 0 16 16' fill='currentColor' aria-hidden='true'>
      <path d='M1 2.6 6.9 1.8v5.3H1zM7.7 1.7 15 .7v6.4H7.7zM1 7.9h5.9v5.3L1 12.4zM7.7 7.9H15v7.4l-7.3-1z' />
    </svg>
  );
}

/** Simplified Linux penguin silhouette. */
export function LinuxIcon({ size = 14 }: IconProps): React.ReactElement {
  return (
    <svg width={size} height={size} viewBox='0 0 16 16' fill='currentColor' aria-hidden='true'>
      <path d='M8 .8c-1.5 0-2.4 1.1-2.4 2.8 0 .8-.2 1.3-.8 2.1C4 6.8 3.2 8.2 3.5 10c.1.6.3 1.1.6 1.5-.5.3-1.3.7-1.3 1.3 0 .8 1.1.9 2.1 1.1.8.2 1.2.5 1.7.5.5 0 .8-.3 1.1-.3h.6c.3 0 .6.3 1.1.3.5 0 .9-.3 1.7-.5 1-.2 2.1-.3 2.1-1.1 0-.6-.8-1-1.3-1.3.3-.4.5-.9.6-1.5.3-1.800-.5-3.200-1.300-4.300-.6-.8-.8-1.300-.8-2.100C10.400 1.900 9.500.8 8 .8Zm-.9 2.200c.3 0 .5.3.5.7s-.2.7-.5.7-.5-.3-.5-.7.2-.7.5-.7Zm1.800 0c.3 0 .5.3.5.7s-.2.7-.5.7-.5-.3-.5-.7.2-.7.5-.7ZM8 5c.6 0 1.100.3 1.100.6S8.600 6.400 8 6.400s-1.100-.5-1.100-.8S7.400 5 8 5Z' />
    </svg>
  );
}
