import type { InferUITools, UIDataTypes, UIMessage } from 'ai';
import type { ScheduleEventInput, scheduleEventTool } from '@/lib/tools';

export type { ChatStatus } from 'ai';

export type ChatTools = InferUITools<{
  scheduleEvent: typeof scheduleEventTool;
}>;

export type ChatMessage = UIMessage<unknown, UIDataTypes, ChatTools>;

export type SchedulePart = Extract<
  NonNullable<ChatMessage['parts']>[number],
  { type: 'tool-scheduleEvent' }
>;

export type DecideFn = (
  toolCallId: string,
  input: ScheduleEventInput,
  approved: boolean,
) => void;
