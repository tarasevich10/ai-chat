import { openai } from '@ai-sdk/openai';
import { convertToModelMessages, stepCountIs, streamText } from 'ai';
import { scheduleEventTool } from '@/lib/tools';
import type { ChatMessage } from '@/types/chat';

export const runtime = 'nodejs';
export const maxDuration = 30;

const SYSTEM_PROMPT_PREFIX = [
  'You are a concise, friendly scheduling assistant.',
  'When the user asks to book, schedule, or create a calendar event, meeting, or appointment, ALWAYS call the scheduleEvent tool with a clear title, ISO 8601 start datetime, and duration in minutes.',
  'Never confirm scheduling in plain text — always use the tool.',
  'For questions or conversation not involving scheduling, answer directly in plain text.',
  'After a successful tool result, confirm in one short sentence. After a denied tool result, ask the user what they would like to change.',
].join(' ');

export async function POST(req: Request) {
  const { messages } = (await req.json()) as { messages: ChatMessage[] };

  const result = streamText({
    model: openai('gpt-4o-mini'),
    system: `${SYSTEM_PROMPT_PREFIX} Interpret relative dates against the current moment: ${new Date().toISOString()}.`,
    messages: convertToModelMessages(messages),
    tools: { scheduleEvent: scheduleEventTool },
    stopWhen: stepCountIs(5),
  });

  return result.toUIMessageStreamResponse();
}
