import { Help } from '@icon-park/react';
import { Tooltip } from '@arco-design/web-react';
import classNames from 'classnames';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import type { SiderTooltipProps } from '@renderer/utils/ui/siderTooltip';
import { findHelpArticleIdForPath } from '@renderer/pages/settings/HelpSettings/helpRoutes';

type ContextualHelpButtonProps = {
  collapsed: boolean;
  isMobile: boolean;
  siderTooltipProps: SiderTooltipProps;
};

/** Opens the Help article that documents the current route. */
const ContextualHelpButton: React.FC<ContextualHelpButtonProps> = ({ collapsed, isMobile, siderTooltipProps }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const articleId = findHelpArticleIdForPath(pathname);
  if (!articleId) return null;

  const label = t('settings.help.contextual');

  return (
    <Tooltip {...siderTooltipProps} content={label} position='right'>
      <div
        role='button'
        tabIndex={0}
        data-testid='contextual-help'
        aria-label={label}
        className={classNames(
          'h-32px w-40px shrink-0 flex items-center justify-center cursor-pointer rd-0.5rem transition-colors text-t-secondary hover:bg-fill-2 hover:text-t-primary active:bg-fill-3',
          collapsed && 'mx-auto',
          isMobile && 'sider-footer-btn-mobile'
        )}
        onClick={() => {
          Promise.resolve(navigate(`/settings/help/${articleId}`)).catch((error) =>
            console.error('Navigation failed:', error)
          );
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            Promise.resolve(navigate(`/settings/help/${articleId}`)).catch((error) =>
              console.error('Navigation failed:', error)
            );
          }
        }}
      >
        <span className='w-28px h-28px flex items-center justify-center shrink-0'>
          <Help theme='outline' size='18' fill='currentColor' className='block leading-none' />
        </span>
      </div>
    </Tooltip>
  );
};

export default ContextualHelpButton;
