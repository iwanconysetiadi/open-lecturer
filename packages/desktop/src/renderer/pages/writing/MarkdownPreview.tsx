import 'katex/dist/katex.min.css';
import React from 'react';
import ReactMarkdown from 'react-markdown';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import styles from './MarkdownPreview.module.css';

export type MarkdownPreviewProps = {
  markdown: string;
  emptyLabel: string;
};

const MarkdownPreview: React.FC<MarkdownPreviewProps> = ({ markdown, emptyLabel }) => {
  if (!markdown.trim()) {
    return <div className='p-12px text-12px text-t-tertiary'>{emptyLabel}</div>;
  }

  return (
    <div className={`${styles.preview} p-12px text-13px text-t-primary`}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>
        {markdown}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownPreview;
