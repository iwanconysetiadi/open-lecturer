/**
 * @license
 * Copyright 2025 AionUi (aionui.com)
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { IMessageAcpToolCall, IMessageToolCall } from '@/common/chat/chatLib';
import MessageToolGroupSummary, {
  WorkspaceActivityDrawer,
} from '@/renderer/pages/conversation/Messages/components/MessageToolGroupSummary';

const mockDownloadFileFromPath = vi.fn().mockResolvedValue(undefined);
const mockMessageSuccess = vi.fn();
const mockMessageError = vi.fn();
const mockLaunchPreview = vi.fn();

vi.mock('@/renderer/hooks/file/usePreviewLauncher', () => ({
  usePreviewLauncher: () => ({ launchPreview: mockLaunchPreview }),
}));
vi.mock('@/common', () => ({ ipcBridge: { database: { getConversationMessage: { invoke: vi.fn() } } } }));
vi.mock('@/renderer/pages/conversation/Messages/acp/MessageAcpTerminalOutput', () => ({ default: () => null }));

vi.mock('@/renderer/components/media/LocalImageView', () => ({
  __esModule: true,
  default: ({ src, alt, className }: { src: string; alt: string; className?: string }) => (
    <img src={src} alt={alt} className={className} data-testid='local-image' />
  ),
}));

vi.mock('@/renderer/utils/file/download', () => ({
  downloadFileFromPath: (...args: unknown[]) => mockDownloadFileFromPath(...args),
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

vi.mock('@arco-design/web-react', async () => {
  const actual = await vi.importActual<typeof import('@arco-design/web-react')>('@arco-design/web-react');

  return {
    ...actual,
    Message: {
      useMessage: () => [{ success: mockMessageSuccess, error: mockMessageError }, null],
    },
  };
});

describe('MessageToolGroupSummary ACP image output', () => {
  beforeEach(() => {
    mockDownloadFileFromPath.mockReset();
    mockDownloadFileFromPath.mockResolvedValue(undefined);
    mockMessageSuccess.mockClear();
    mockMessageError.mockClear();
  });

  it('renders generated image preview when an ACP image tool call is expanded', () => {
    const message: IMessageAcpToolCall = {
      id: 'ig_test_image',
      conversation_id: 'conv-1',
      type: 'acp_tool_call',
      content: {
        sessionId: 'sess-1',
        update: {
          sessionUpdate: 'tool_call_update',
          tool_call_id: 'ig_test_image',
          status: 'completed',
          title: 'Image generation',
          kind: 'execute',
          raw_output: {
            image: {
              path: '/Users/test/.codex/generated_images/session/ig_test_image.png',
            },
          },
          content: [
            {
              type: 'content',
              content: {
                type: 'text',
                text: 'Revised prompt: 一张小猫照片',
              },
            },
          ],
        },
      },
    };

    render(<MessageToolGroupSummary messages={[message]} />);
    fireEvent.click(screen.getByText('conversation.activity.viewSteps'));

    const image = screen.getByTestId('local-image');
    expect(image).toHaveAttribute('src', '/Users/test/.codex/generated_images/session/ig_test_image.png');
    expect(image).toHaveAttribute('alt', 'ig_test_image.png');
  });

  it('downloads the generated image from its local path', () => {
    const imagePath = '/Users/test/.codex/generated_images/session/ig_test_image.png';
    const message: IMessageAcpToolCall = {
      id: 'ig_test_image',
      conversation_id: 'conv-1',
      type: 'acp_tool_call',
      content: {
        sessionId: 'sess-1',
        update: {
          sessionUpdate: 'tool_call_update',
          tool_call_id: 'ig_test_image',
          status: 'completed',
          title: 'Image generation',
          kind: 'execute',
          raw_output: {
            image: {
              path: imagePath,
            },
          },
        },
      },
    };

    render(<MessageToolGroupSummary messages={[message]} />);
    fireEvent.click(screen.getByText('conversation.activity.viewSteps'));
    fireEvent.click(screen.getByLabelText('acp.image.download_aria'));

    expect(mockDownloadFileFromPath).toHaveBeenCalledWith(imagePath, 'ig_test_image.png');
  });

  it('shows an error when generated image download fails', async () => {
    const imagePath = '/Users/test/.codex/generated_images/session/ig_test_image.png';
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockDownloadFileFromPath.mockRejectedValueOnce(new Error('denied'));
    const message: IMessageAcpToolCall = {
      id: 'ig_test_image',
      conversation_id: 'conv-1',
      type: 'acp_tool_call',
      content: {
        sessionId: 'sess-1',
        update: {
          sessionUpdate: 'tool_call_update',
          tool_call_id: 'ig_test_image',
          status: 'completed',
          title: 'Image generation',
          kind: 'execute',
          raw_output: {
            image: {
              path: imagePath,
            },
          },
        },
      },
    };

    render(<MessageToolGroupSummary messages={[message]} />);
    fireEvent.click(screen.getByText('conversation.activity.viewSteps'));
    fireEvent.click(screen.getByLabelText('acp.image.download_aria'));

    await waitFor(() => {
      expect(mockMessageError).toHaveBeenCalledWith('acp.image.download_error');
    });
    expect(consoleError).toHaveBeenCalledWith('[MessageToolGroupSummary] Failed to download image:', expect.any(Error));
    expect(mockMessageSuccess).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it('uses i18n keys for the image download control', () => {
    const message: IMessageAcpToolCall = {
      id: 'ig_test_image',
      conversation_id: 'conv-1',
      type: 'acp_tool_call',
      content: {
        sessionId: 'sess-1',
        update: {
          sessionUpdate: 'tool_call_update',
          tool_call_id: 'ig_test_image',
          status: 'completed',
          title: 'Image generation',
          kind: 'execute',
          raw_output: {
            image: {
              path: '/Users/test/.codex/generated_images/session/ig_test_image.png',
            },
          },
        },
      },
    };

    render(<MessageToolGroupSummary messages={[message]} />);
    fireEvent.click(screen.getByText('conversation.activity.viewSteps'));

    expect(screen.getByLabelText('acp.image.download_aria')).toBeInTheDocument();
  });

  it('does not render image controls for tool calls without image output', () => {
    const message: IMessageToolCall = {
      id: 'tool-1',
      conversation_id: 'conv-1',
      type: 'tool_call',
      content: {
        call_id: 'tool-1',
        name: 'Shell Command',
        args: {},
        status: 'completed',
      },
    };

    render(<MessageToolGroupSummary messages={[message]} />);
    fireEvent.click(screen.getByText('conversation.activity.viewSteps'));

    expect(screen.queryByTestId('local-image')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('acp.image.download_aria')).not.toBeInTheDocument();
  });

  it('updates one inline step list from actual tool statuses while active', () => {
    const readMessage: IMessageAcpToolCall = {
      id: 'read-1',
      conversation_id: 'conv-1',
      type: 'acp_tool_call',
      content: {
        sessionId: 'sess-1',
        update: {
          sessionUpdate: 'tool_call_update',
          tool_call_id: 'read-1',
          status: 'completed',
          title: 'Read file',
          kind: 'read',
          raw_input: { file_path: '/workspace/chapter-06.md' },
        },
      },
    };
    const editMessage: IMessageAcpToolCall = {
      id: 'edit-1',
      conversation_id: 'conv-1',
      type: 'acp_tool_call',
      content: {
        sessionId: 'sess-1',
        update: {
          sessionUpdate: 'tool_call_update',
          tool_call_id: 'edit-1',
          status: 'in_progress',
          title: 'Edit file',
          kind: 'edit',
          raw_input: { file_path: '/workspace/chapter-06.md' },
        },
      },
    };

    render(<MessageToolGroupSummary messages={[readMessage, editMessage]} active />);

    expect(screen.getByText('conversation.workspace.agentWorking')).toBeInTheDocument();
    expect(screen.getByText('conversation.activity.step.read.done')).toBeInTheDocument();
    expect(screen.getByText('conversation.activity.step.update.active')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
  });

  it('names the invoked skill even when the completed step list is collapsed', () => {
    const message: IMessageAcpToolCall = {
      id: 'skill-1',
      conversation_id: 'conv-1',
      type: 'acp_tool_call',
      content: {
        sessionId: 'sess-1',
        update: {
          sessionUpdate: 'tool_call_update',
          tool_call_id: 'skill-1',
          status: 'completed',
          title: 'skill',
          kind: 'execute',
          raw_input: { id: 'lecture-notes' },
          raw_output: { metadata: { name: 'lecture-notes' } },
        },
      },
    };

    render(<MessageToolGroupSummary messages={[message]} />);

    expect(screen.getByLabelText('conversation.activity.skillsUsed')).toBeInTheDocument();
    expect(screen.getByText('lecture-notes')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('keeps completed progress collapsed until the user requests its steps', () => {
    const message: IMessageToolCall = {
      id: 'read',
      conversation_id: 'conv-1',
      type: 'tool_call',
      content: {
        call_id: 'read',
        name: 'read_file',
        status: 'completed',
        args: { path: 'manuscript.tex' },
      },
    };
    render(<MessageToolGroupSummary messages={[message]} agentName='Risa' />);
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { expanded: false, name: 'conversation.activity.completedSteps' }));
    expect(screen.getByRole('list')).toBeInTheDocument();
  });

  it('groups repeated edits of a file while preserving both diffs for Review', () => {
    const messages: IMessageAcpToolCall[] = ['first', 'second'].map((id, index) => ({
      id,
      conversation_id: 'conv-1',
      type: 'acp_tool_call',
      content: {
        sessionId: 'session',
        update: {
          sessionUpdate: 'tool_call_update',
          tool_call_id: id,
          title: 'edit',
          kind: 'edit',
          status: 'completed',
          content: [
            { type: 'diff', path: 'chapters/ch06.tex', old_text: `before-${index}`, new_text: `after-${index}` },
          ],
        },
      },
    }));
    render(<WorkspaceActivityDrawer messages={messages} view='review' onViewChange={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getAllByText('ch06.tex')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'conversation.workspace.review' }));
    expect(mockLaunchPreview).toHaveBeenCalledWith(
      expect.objectContaining({ diffContent: expect.stringContaining('after-0') })
    );
    expect(mockLaunchPreview).toHaveBeenCalledWith(
      expect.objectContaining({ diffContent: expect.stringContaining('after-1') })
    );
  });
});
