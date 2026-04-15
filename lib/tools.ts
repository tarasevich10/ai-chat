import { tool } from 'ai';
import { z } from 'zod';

export const scheduleEventInputSchema = z.object({
  title: z
    .string()
    .min(1)
    .describe('Human-readable event title, e.g. "Team standup"'),
  date: z
    .string()
    .describe(
      'Start datetime in ISO 8601 format, e.g. "2026-04-16T10:00:00". Use the user\'s local time if unspecified.',
    ),
  duration: z
    .number()
    .int()
    .positive()
    .describe('Duration in whole minutes'),
  description: z
    .string()
    .optional()
    .describe('Optional short note about the event'),
});

export const scheduleEventOutputSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('confirmed'),
    id: z.string(),
    title: z.string(),
    date: z.string(),
    duration: z.number(),
    description: z.string().optional(),
    confirmedAt: z.string(),
  }),
  z.object({
    status: z.literal('rejected'),
    reason: z.string().optional(),
  }),
]);

export type ScheduleEventInput = z.infer<typeof scheduleEventInputSchema>;
export type ScheduleEventOutput = z.infer<typeof scheduleEventOutputSchema>;

export const scheduleEventTool = tool({
  description:
    'Schedule a calendar event. Use whenever the user asks to book, schedule, or create a meeting, appointment, or reminder. Supply a clear title, an ISO 8601 start datetime, and duration in minutes.',
  inputSchema: scheduleEventInputSchema,
  outputSchema: scheduleEventOutputSchema,
});
