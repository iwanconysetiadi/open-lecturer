import type { TooltipProps } from '@arco-design/web-react';

/**
 * 侧边栏内 Tooltip 的挂载容器：将 popup 挂到左侧边栏根节点，
 * 这样在收起/关闭侧边栏时 tooltip 会随侧边栏一起隐藏，避免残留在屏幕遮挡内容。
 */
export const getSiderPopupContainer = (_node: HTMLElement): Element => document.body;

const SIDER_TOOLTIP_CLASS = 'sider-tooltip-popup';

/**
 * Hides sidebar tooltips left open when a click navigates away before the mouse leaves.
 * Hide only, never remove: React still owns these nodes and throws
 * "Failed to execute 'removeChild'" when it later finds one already gone.
 */
export const cleanupSiderTooltips = () => {
  if (typeof document === 'undefined') return;
  document.querySelectorAll<HTMLElement>(`.${SIDER_TOOLTIP_CLASS}`).forEach((node) => {
    node.style.display = 'none';
  });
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
