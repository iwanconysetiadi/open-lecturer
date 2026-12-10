/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Open Lecturer 基础组件库统一导出 / Open Lecturer base components unified exports
 *
 * 提供所有基础组件和类型的统一导出入口
 * Provides unified export entry for all base components and types
 */

// ==================== 组件导出 / Component Exports ====================

export { default as OlModal } from './OlModal';
export { default as OlCollapse } from './OlCollapse';
export { default as OlSelect } from './OlSelect';
export { default as OlScrollArea } from './OlScrollArea';
export { default as OlSteps } from './OlSteps';
export { default as OlSearchInput } from './OlSearchInput';
export { default as OlInlineSearchInput } from './OlInlineSearchInput';

// ==================== 类型导出 / Type Exports ====================

// OlModal 类型 / OlModal types
export type { ModalSize, ModalHeaderConfig, ModalFooterConfig, ModalContentStyleConfig, OlModalProps } from './OlModal';
export { MODAL_SIZES } from './OlModal';

// OlCollapse 类型 / OlCollapse types
export type { OlCollapseProps, OlCollapseItemProps } from './OlCollapse';

// OlSelect 类型 / OlSelect types
export type { OlSelectProps } from './OlSelect';

// OlSteps 类型 / OlSteps types
export type { OlStepsProps } from './OlSteps';

// OlSearchInput 类型 / OlSearchInput types
export type { OlSearchInputProps } from './OlSearchInput';

// OlInlineSearchInput 类型 / OlInlineSearchInput types
export type { OlInlineSearchInputProps } from './OlInlineSearchInput';
