'use client';

import { Avatar } from '@heroui/react';
import { memo } from 'react';
import type { ChatMessage, DecideFn } from '@/types/chat';
import { ScheduleEventCard } from './schedule-event-card';

type Props = {
  message: ChatMessage;
  onDecide: DecideFn;
};

export const Message = memo(function Message({ message, onDecide }: Props) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      <Avatar
        size="sm"
        name={isUser ? 'You' : 'AI'}
        className={
          isUser
            ? 'bg-primary text-primary-foreground'
            : 'bg-default-200 text-foreground'
        }
      />
      <div
        className={`flex max-w-[85%] flex-col gap-2 ${
          isUser ? 'items-end' : 'items-start'
        }`}
      >
        {message.parts?.map((part, index) => {
          const key = `${message.id}-${index}`;

          if (part.type === 'text') {
            return (
              <div
                key={key}
                className={`whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm leading-relaxed ${
                  isUser
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-default-100 text-foreground'
                }`}
              >
                {part.text}
              </div>
            );
          }

          if (part.type === 'tool-scheduleEvent') {
            return (
              <ScheduleEventCard
                key={part.toolCallId ?? key}
                part={part}
                onDecide={onDecide}
              />
            );
          }

          return null;
        })}
      </div>
    </div>
  );
});
