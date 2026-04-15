'use client';

import { Spinner } from '@heroui/react';
import { useLayoutEffect, useRef } from 'react';
import type { ChatMessage, ChatStatus, DecideFn } from '@/types/chat';
import { Message } from './message';

type Props = {
  messages: ChatMessage[];
  status: ChatStatus;
  error?: Error;
  onDecide: DecideFn;
};

export function MessageList({ messages, status, error, onDecide }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);

  useLayoutEffect(() => {
    if (!stickToBottomRef.current) return;
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages, status]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    stickToBottomRef.current = distance < 48;
  };

  if (messages.length === 0) {
    return <EmptyState />;
  }

  return (
    <div
      ref={scrollRef}
      onScroll={onScroll}
      className="flex-1 min-h-0 overflow-y-auto pr-1"
    >
      <div className="flex flex-col gap-4">
        {messages.map((message) => (
          <Message key={message.id} message={message} onDecide={onDecide} />
        ))}
        {status === 'submitted' && (
          <div className="flex items-center gap-2 pl-11 text-sm text-default-500">
            <Spinner size="sm" /> thinking…
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-sm text-danger-600"
          >
            {error.message || 'Something went wrong streaming the response.'}
          </div>
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-1 items-center justify-center">
      <div className="max-w-sm text-center">
        <p className="text-default-600">
          Ask anything, or try a scheduling request:
        </p>
        <p className="mt-2 text-sm italic text-default-500">
          &quot;Schedule a team standup tomorrow at 10am for 30 minutes.&quot;
        </p>
        <p className="mt-3 text-xs text-default-400">
          Tool calls render as an approval card — nothing is booked until you
          click Accept.
        </p>
      </div>
    </div>
  );
}
