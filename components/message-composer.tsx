'use client';

import { Button, Input } from '@heroui/react';
import { type FormEvent, useState } from 'react';
import type { ChatStatus } from '@/types/chat';

export function MessageComposer({
  status,
  onSubmit,
  onStop,
}: {
  status: ChatStatus;
  onSubmit: (text: string) => void;
  onStop: () => void;
}) {
  const [value, setValue] = useState('');
  const busy = status === 'streaming' || status === 'submitted';

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = value.trim();
    if (!text || busy) return;
    onSubmit(text);
    setValue('');
  };

  return (
    <form onSubmit={handleSubmit} className="flex items-end gap-2">
      <Input
        autoFocus
        aria-label="Message"
        value={value}
        onValueChange={setValue}
        placeholder={
          busy
            ? 'Assistant is working…'
            : 'Ask anything — try "Schedule a team standup tomorrow at 10am for 30 minutes."'
        }
        variant="bordered"
        radius="lg"
        size="lg"
        classNames={{ inputWrapper: 'bg-content1' }}
      />
      {busy ? (
        <Button
          type="button"
          color="danger"
          variant="flat"
          size="lg"
          onPress={onStop}
        >
          Stop
        </Button>
      ) : (
        <Button
          type="submit"
          color="primary"
          size="lg"
          isDisabled={!value.trim()}
        >
          Send
        </Button>
      )}
    </form>
  );
}
