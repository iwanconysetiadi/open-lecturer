import React, { useEffect, useState } from 'react';
import { Close, Minus } from '@icon-park/react';
import { ipcBridge } from '@/common';

type WindowIconProps = { size: number; strokeWidth: number };

// Drawn on an 18-unit grid; `strokeWidth` is given on the 48-unit grid of the other titlebar icons.
const WindowMaximizeIcon: React.FC<WindowIconProps> = ({ size, strokeWidth }) => (
  <svg
    width={size}
    height={size}
    viewBox='0 0 18 18'
    fill='none'
    stroke='currentColor'
    strokeWidth={(strokeWidth * 18) / 48}
  >
    <rect x='2.75' y='2.75' width='12.5' height='12.5' rx='1.4' />
  </svg>
);

const WindowRestoreIcon: React.FC<WindowIconProps> = ({ size, strokeWidth }) => (
  <svg
    width={size}
    height={size}
    viewBox='0 0 18 18'
    fill='none'
    stroke='currentColor'
    strokeWidth={(strokeWidth * 18) / 48}
  >
    <rect x='2.75' y='5.75' width='9.5' height='9.5' rx='1.2' />
    <path d='M5.75 4V3.75c0-.55.45-1 1-1h7.5c.55 0 1 .45 1 1v7.5c0 .55-.45 1-1 1H14' />
  </svg>
);

/** Window buttons drawn at the size and line weight of the titlebar tools beside them. */
const WindowControls: React.FC<{ iconSize?: number; strokeWidth?: number }> = ({
  iconSize = 17,
  strokeWidth = 2.5,
}) => {
  const [isMaximized, setIsMaximized] = useState(false);
  const [available, setAvailable] = useState(true);

  // 初始化时同步窗口状态并订阅最大化事件 / Sync current window state and subscribe to maximize events
  useEffect(() => {
    let isMounted = true;

    // 获取初始窗口状态 / Get initial window state
    ipcBridge.windowControls.isMaximized
      .invoke()
      .then((state) => {
        if (isMounted) {
          setIsMaximized(state);
        }
      })
      .catch(() => {
        if (isMounted) {
          setAvailable(false);
        }
      });

    // 订阅窗口最大化状态变化 / Subscribe to window maximize state changes
    const unsubscribe = ipcBridge.windowControls.maximizedChanged.on(({ is_maximized }) => {
      if (isMounted) {
        setIsMaximized(is_maximized);
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  // 桌面环境缺少控制接口时直接不渲染 / Hide when window controls are not available (non-desktop)
  if (!available) {
    return null;
  }

  // 以下处理三种窗口按钮点击事件 / Handle minimize, maximize/restore, and close button events
  const handleMinimize = () => {
    void ipcBridge.windowControls.minimize.invoke();
  };

  const handleClose = () => {
    void ipcBridge.windowControls.close.invoke();
  };

  const handleToggleMaximize = () => {
    if (isMaximized) {
      void ipcBridge.windowControls.unmaximize.invoke();
    } else {
      void ipcBridge.windowControls.maximize.invoke();
    }
  };

  return (
    <div className='app-window-controls'>
      <button type='button' className='app-window-controls__button' onClick={handleMinimize} aria-label='Minimize'>
        <Minus theme='outline' size={iconSize} fill='currentColor' strokeWidth={strokeWidth} />
      </button>
      <button
        type='button'
        className='app-window-controls__button'
        onClick={handleToggleMaximize}
        aria-label={isMaximized ? 'Restore' : 'Maximize'}
      >
        {isMaximized ? (
          <WindowRestoreIcon size={iconSize} strokeWidth={strokeWidth} />
        ) : (
          <WindowMaximizeIcon size={iconSize} strokeWidth={strokeWidth} />
        )}
      </button>
      <button
        type='button'
        className='app-window-controls__button app-window-controls__button--close'
        onClick={handleClose}
        aria-label='Close'
      >
        <Close theme='outline' size={iconSize} fill='currentColor' strokeWidth={strokeWidth} />
      </button>
    </div>
  );
};

export default WindowControls;
