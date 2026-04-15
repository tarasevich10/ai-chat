'use client';

import { useChat } from '@ai-sdk/react';
import {
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithToolCalls,
} from 'ai';
import { useCallback } from 'react';
import type { ScheduleEventInput, ScheduleEventOutput } from '@/lib/tools';
import type { ChatMessage, DecideFn } from '@/types/chat';
import { ChatHeader } from './chat-header';
import { MessageComposer } from './message-composer';
import { MessageList } from './message-list';

const transport = new DefaultChatTransport({ api: '/api/chat' });

export function Chat() {
  const { messages, sendMessage, addToolResult, status, stop, error } =
    useChat<ChatMessage>({
      transport,
      sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
    });

  const decide = useCallback<DecideFn>(
    (toolCallId, input: ScheduleEventInput, approved) => {
      const output: ScheduleEventOutput = approved
        ? {
            status: 'confirmed',
            id: crypto.randomUUID(),
            title: input.title,
            date: input.date,
            duration: input.duration,
            description: input.description,
            confirmedAt: new Date().toISOString(),
          }
        : { status: 'rejected' };

      addToolResult({ tool: 'scheduleEvent', toolCallId, output });
    },
    [addToolResult],
  );

  return (
    <section className="flex h-full min-h-0 flex-col gap-4">
      <ChatHeader status={status} />
      <MessageList
        messages={messages}
        status={status}
        error={error}
        onDecide={decide}
      />
      <MessageComposer
        status={status}
        onSubmit={(text) => sendMessage({ text })}
        onStop={stop}
      />
    </section>
  );
}
