# AI Chat

A minimal-but-production-quality AI chat interface that streams responses token-by-token and gates a tool call behind an explicit human approval step before execution.

Built with **Next.js (App Router)**, the **Vercel AI SDK v5**, **HeroUI v2**, **Tailwind CSS**, and **TypeScript**.

---

## Setup

**Prerequisites:** Node.js 18.18+ (Node 20 LTS recommended) and npm.

```bash
npm install
cp .env.example .env.local
# paste your OpenAI key into .env.local
npm run dev
```

Open <http://localhost:3000>.

### Environment variables

| Name             | Required | Purpose                                        |
| ---------------- | -------- | ---------------------------------------------- |
| `OPENAI_API_KEY` | yes      | Used server-side by `@ai-sdk/openai`. Create one at <https://platform.openai.com/api-keys>. |

The default model is `gpt-4o-mini`. Change it in `app/api/chat/route.ts`.

---

## Try this

- **Plain streaming:** `Hi, what can you do?` — reply streams token-by-token.
- **Tool happy path:** `Schedule a team standup tomorrow at 10am for 30 minutes.` — a calendar-event card appears in a `Needs approval` state. Click **Accept** and the card transitions to `Confirmed`; the assistant then confirms the booking in a follow-up streamed reply.
- **Tool rejection:** Ask to schedule something, then click **Reject**. The card switches to `Rejected` and the assistant asks what you'd like to change.
- **Stop mid-stream:** Ask for a long reply, then press **Stop** — the stream aborts and the input re-enables.

---

## Architecture

### Streaming

- `app/api/chat/route.ts` POSTs through `streamText()` and returns a UI message stream via `result.toUIMessageStreamResponse()`.
- The client uses `useChat()` from `@ai-sdk/react` with `DefaultChatTransport({ api: '/api/chat' })`. Assistant messages arrive as a list of typed parts (`text`, `tool-scheduleEvent`, …) that accrue character-by-character as the model streams.

### Human-in-the-loop tool approval

The single tool `scheduleEvent` is declared in `lib/tools.ts` with an `inputSchema`, an `outputSchema`, and **no `execute` function** on the server. That's the switch that makes it client-side: the model streams a tool call, the server emits it, and the client is responsible for producing the tool result.

On the client:

- `useChat({ sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls })` auto-resumes the conversation as soon as the tool result is added.
- The card renders while the tool part is in `input-streaming` / `input-available`. Buttons call `addToolResult({ tool: 'scheduleEvent', toolCallId, output })` with one of two outputs:
  - **Accept** → `{ status: 'confirmed', id, title, date, duration, confirmedAt }` — the result the model will see and confirm back to the user.
  - **Reject** → `{ status: 'rejected' }` — the model receives the denial and asks what to change.
- The same card then re-renders in `output-available` state showing Confirmed / Rejected.

`outputSchema` is a zod `discriminatedUnion('status', [...])` so `part.output.status === 'confirmed'` narrows to the typed confirmation object (no `any`).

### Typed messages

`types/chat.ts` uses `InferUITools<...>` + `UIMessage<...>` so `part.type === 'tool-scheduleEvent'` narrows `part.input` to the zod-inferred shape (no `any` on the critical path).

### UI

- `Input` and `Button` from HeroUI drive the composer (`components/message-composer.tsx`).
- `Card` + `CardHeader` / `CardBody` / `CardFooter` renders the approval card with four visual states: preparing → needs-approval → confirmed / rejected (`components/schedule-event-card.tsx`).
- A small sticky-bottom ref keeps the thread pinned to the newest tokens **only when the user is already at the bottom**, so scrolling up to re-read earlier messages does not yank the view during a stream (`components/message-list.tsx`).

### File map

```
app/
  api/chat/route.ts           # streaming endpoint + tool registration
  layout.tsx / page.tsx / globals.css
components/
  chat.tsx                    # useChat, wires everything
  chat-header.tsx             # status chip
  message-list.tsx            # sticky-bottom scroll, empty state, errors
  message.tsx                 # role + parts dispatcher
  schedule-event-card.tsx     # HITL card, Accept / Reject
  message-composer.tsx        # HeroUI Input + Send/Stop Button
  providers.tsx               # HeroUIProvider
  types.ts
lib/
  tools.ts                    # scheduleEventTool (zod + needsApproval + execute)
types/
  chat.ts                     # ChatMessage, ChatTools
```

---

## Decisions & tradeoffs

The reasoning behind non-obvious choices — stack, the mid-build pivot from the cookbook's `needsApproval` pattern to the released `addToolResult` pattern, TypeScript strategy, what was deliberately cut — lives in [`DECISIONS.md`](./DECISIONS.md).

---

## Known limits

- **In-memory only.** Approved events are not persisted; they live inside the single `execute` return. Refreshing the page loses the conversation.
- **No auth, no rate limiting.** Add both before deploying publicly.
- **Single tool.** A real product would define more (and likely let the model choose which need approval based on stakes, e.g. `needsApproval: async ({ amount }) => amount > 1000`).
- **No automated tests.** Verified manually — see `Try this` above.

---

## Scripts

| Script              | What it does                |
| ------------------- | --------------------------- |
| `npm run dev`       | Start the dev server        |
| `npm run build`     | Production build            |
| `npm run start`     | Run the production build    |
| `npm run typecheck` | `tsc --noEmit`, no emit     |
| `npm run lint`      | Next.js ESLint              |
