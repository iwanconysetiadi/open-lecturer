import React from 'react';

type SiderRowSkeletonProps = {
  avatarSize?: number;
  rowHeight?: number;
};

/** Quiet placeholder row for the sidebar while a team/conversation list loads. */
const SiderRowSkeleton: React.FC<SiderRowSkeletonProps> = ({ avatarSize = 36, rowHeight = 44 }) => (
  <div className='flex items-center gap-8px ps-10px pe-12px' style={{ height: rowHeight }} aria-hidden='true'>
    <span className='shrink-0 animate-pulse rounded-full bg-fill-2' style={{ width: avatarSize, height: avatarSize }} />
    <span className='flex min-w-0 flex-1 flex-col gap-5px'>
      <span className='h-7px animate-pulse rounded-full bg-fill-2' style={{ width: '38%' }} />
      <span className='h-9px animate-pulse rounded-full bg-fill-2' style={{ width: '68%' }} />
    </span>
  </div>
);

export default SiderRowSkeleton;
