import type { TooltipProps } from '@arco-design/web-react';

/**
 * 侧边栏内 Tooltip 的挂载容器：将 popup 挂到左侧边栏根节点，
 * 这样在收起/关闭侧边栏时 tooltip 会随侧边栏一起隐藏，避免残留在屏幕遮挡内容。
 */
export const getSiderPopupContainer = (_node: HTMLElement): Element => document.body;

const SIDER_TOOLTIP_CLASS = 'sider-tooltip-popup';

export const cleanupSiderTooltips = () => {
  if (typeof document === 'undefined') return;
  // Arco Tooltip occasionally leaves detached popup nodes; remove both scoped and global tooltip popups.
  document.querySelectorAll(`.${SIDER_TOOLTIP_CLASS}, .arco-tooltip-popup`).forEach((node) => node.remove());
};

export type SiderTooltipProps = Pick<
  TooltipProps,
  'className' | 'trigger' | 'disabled' | 'unmountOnExit' | 'popupHoverStay' | 'popupVisible' | 'getPopupContainer'
>;

export const getSiderTooltipProps = (enabled = false): SiderTooltipProps => {
  // Hover tooltips are only useful in the icon rail. Keep them enabled there even
  // on devices that report a coarse pointer: without a hover trigger they simply
  // never appear, and the old device check could silently disable them on
  // touchscreen laptops that still use a mouse.
  return {
    className: SIDER_TOOLTIP_CLASS,
    trigger: (enabled ? 'hover' : []) as 'hover' | 'hover'[],
    disabled: !enabled,
    unmountOnExit: true,
    popupHoverStay: false,
    // Arco treats the mere presence of `popupVisible` as "controlled", even when it is
    // undefined, and then never opens the popup on hover. Leave the key out when enabled.
    ...(enabled ? {} : { popupVisible: false }),
    getPopupContainer: getSiderPopupContainer,
  };
};
