/**
 * @license
 * Copyright 2026 Open Lecturer
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

type FeedbackButtonProps = {
  module?: string;
  feedbackTags?: Record<string, string>;
  feedbackExtra?: Record<string, unknown>;
  className?: string;
};

/** Reporting entry points are disabled in Open Lecturer. */
const FeedbackButton: React.FC<FeedbackButtonProps> = () => null;

export default FeedbackButton;
