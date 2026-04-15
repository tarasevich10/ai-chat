import { Chip } from '@heroui/react';
import type { ChatStatus } from '@/types/chat';

const STATUS_META: Record<
  ChatStatus,
  { label: string; color: 'default' | 'primary' | 'success' | 'warning' | 'danger' }
> = {
  submitted: { label: 'thinking', color: 'warning' },
  streaming: { label: 'streaming', color: 'primary' },
  ready: { label: 'ready', color: 'success' },
  error: { label: 'error', color: 'danger' },
};

export function ChatHeader({ status }: { status: ChatStatus }) {
  const { label, color } = STATUS_META[status];

  return (
    <header className="flex items-center justify-between border-b border-default-200 pb-3">
      <div className="flex flex-col">
        <h1 className="text-lg font-semibold leading-tight">AI Chat</h1>
        <p className="text-xs text-default-500">
          Streaming replies with a human-approved scheduling tool.
        </p>
      </div>
      <Chip size="sm" color={color} variant="flat">
        {label}
      </Chip>
    </header>
  );
}
