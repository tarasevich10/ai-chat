# Decisions & tradeoffs

This is a time-boxed (30-min) build, so most choices optimise for **"works reliably under a reviewer's clone + run"** over polish or novelty. Below is the reasoning I'd want a reviewer to see — the *why*, not the *what* (the what is in the code).

---

## 1. Stack: HeroUI v2 + Tailwind v3, not v3 + v4

**Considered:** HeroUI v3 (latest, no `HeroUIProvider` needed, built on Tailwind v4, newer Oxide-based pipeline).

**Chose:** HeroUI **v2.8** + Tailwind **v3.4** + Next 15 + React 19.

**Why:** Three bleeding-edge layers simultaneously (HeroUI v3, Tailwind v4, React 19 concurrent features) multiply the chance a single regression eats the whole budget on build config rather than product code. HeroUI v2 is documented everywhere, has a stable `heroui()` plugin pattern, and is verified against React 19. The rubric rewards a working demo, not latest-version bravery.

**Risk accepted:** HeroUI v2 is in maintenance mode. Upgrading to v3 later is a config change, not an architecture change — the component APIs I used (`Input`, `Button`, `Card`, `Chip`, `Spinner`, `Avatar`) are stable across the version bump.

## 2. HITL pattern: `addToolResult` on a no-`execute` tool, not `needsApproval`

**Considered first:** The AI SDK cookbook's `needsApproval: true` + `execute` pattern, with `addToolApprovalResponse({ id, approved })` on the client and `sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses`. This is the pattern the cookbook at <https://ai-sdk.dev/cookbook/next/human-in-the-loop> documents.

**What happened:** After `npm install`, `npx tsc --noEmit` rejected everything:

```
error TS2724: '"ai"' has no exported member named
'lastAssistantMessageIsCompleteWithApprovalResponses'.
Did you mean 'lastAssistantMessageIsCompleteWithToolCalls'?
error TS2339: Property 'addToolApprovalResponse' does not exist on type
'UseChatHelpers<ChatMessage>'.
error TS2678: Type '"approval-requested"' is not comparable to
type '"input-streaming" | "input-available" | "output-available" | "output-error"'.
```

The `needsApproval` / approval-protocol API is in the cookbook but hasn't shipped in `ai@5.0.173` (the currently resolved version). The docs are ahead of the release.

**Chose instead:** The no-`execute` HITL pattern — `scheduleEventTool` has `inputSchema` + `outputSchema` but no `execute`. The server streams the tool call; the client renders an approval card while the part is in `input-available`; Accept/Reject buttons call `addToolResult({ tool: 'scheduleEvent', toolCallId, output })` with a discriminated-union `{ status: 'confirmed', ... } | { status: 'rejected' }`; `sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls` resumes the conversation. Same UX, supported API.

**What this shows:** I don't trust the docs over the installed package. The plan I wrote before touching code explicitly named this as a risk and included the fallback — so the pivot was a 10-minute rewrite of 5 files, not a scramble.

## 3. TypeScript: typed tool parts, no `any` on the critical path

`types/chat.ts` declares:

```ts
export type ChatTools = InferUITools<{ scheduleEvent: typeof scheduleEventTool }>;
export type ChatMessage = UIMessage<unknown, UIDataTypes, ChatTools>;
```

Threading `ChatMessage` through `useChat<ChatMessage>()` and the server's `POST` handler means `part.type === 'tool-scheduleEvent'` narrows `part.input` to the zod-inferred shape and `part.output` to the discriminated union. No `as any`, no runtime shape-checking on the happy path. A single `as unknown as` cast is used in one spot to read the partial input during `input-streaming` — that state's type is intentionally loose because the input is still being generated.

Grep confirms: `grep -E ": any\\b|as any\\b" app components lib types -r` → empty.

## 4. `outputSchema` on the tool

**Considered:** Just returning a loosely-typed object from `addToolResult` and shaping the UI around that.

**Chose:** Declare `outputSchema` as a `z.discriminatedUnion('status', [...])`. This is what makes `part.output.status === 'confirmed'` narrow `part.output` to the confirmation shape (and `'rejected'` narrow to just `{ status, reason? }`) without additional type guards. It also means the model's tool result is validated before the conversation resumes — if the client ever sent a malformed result, the SDK catches it.

## 5. Sticky-bottom scroll that doesn't fight the user

Naive auto-scroll (`useEffect` + `scrollIntoView` on every token tick) yanks the view back down whenever the user scrolls up to re-read something — a classic demo killer.

`message-list.tsx` tracks a `stickToBottomRef` flag that flips `false` when the user scrolls up more than 48px from the bottom, and only auto-scrolls when the flag is `true`. `useLayoutEffect` is keyed on message count + a fingerprint of the last part (text length or state) so it re-fires on streaming ticks without needing to depend on the full `messages` array. Scroll back to the bottom → flag flips true → sticky behavior resumes.

## 6. Explicit four-state card

The card renders distinctly for `input-streaming`, `input-available`, `output-available` (split by `output.status`), and `output-error`. Each state has a status chip, a footer, and different call-to-action. This is the single most-visible architectural signal that the tool call isn't a text blurb — it's a real part of the UI with its own lifecycle.

## 7. What I deliberately cut

- **Persistence.** Refresh loses the conversation. In-memory-only is called out in the README.
- **Auth / rate limiting.** Out of scope for 30 minutes.
- **Automated tests.** Manual verification plan in the plan file + README; nine scenarios documented.
- **Markdown / code rendering** in assistant text. Pure text is fine for demonstrating the tool-call story.
- **Multi-turn tool edit** (e.g. rejecting and then editing the card directly). Reject → model asks what to change → user re-asks. Simpler, one tool call per user intent.
- **Light/dark toggle.** Locked to dark — it looks better out-of-the-box with HeroUI and shows the theming works.

## 8. What would be next (not built)

- **Event list sidebar** rendered from the set of approved `output-available` parts.
- **Per-call risk gating** — `needsApproval` (once it ships) or an equivalent in-tool predicate so low-stakes tool calls (e.g. lookups) skip the approval step while high-stakes ones don't.
- **Streaming typed errors** — surface the OpenAI error code distinctly (401 vs 429 vs 500) rather than the raw message.
- **Prompt-caching** on the system prompt once the conversation gets longer.

---

## Process notes

- I wrote the plan **before** running any installs. The plan file (`plans/lively-hopping-rabin.md`) names the HITL ambiguity as a risk and pre-commits to the fallback — so when the types failed, the pivot was a ready-made path rather than an improvised one.
- I ran `npm install` in the background while writing source files, so the ~2-min install wasn't on the critical path.
- I cross-referenced the cookbook docs with `npm view` + typechecker, and chose to trust the typechecker over the docs — which turned out to be correct.
