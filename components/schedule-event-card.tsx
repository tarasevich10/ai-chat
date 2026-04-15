'use client';

import {
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Chip,
  Spinner,
} from '@heroui/react';
import type { ScheduleEventInput } from '@/lib/tools';
import type { DecideFn, SchedulePart } from '@/types/chat';

type ViewState =
  | { kind: 'preparing' }
  | { kind: 'needs-approval' }
  | { kind: 'confirmed'; id: string }
  | { kind: 'rejected' }
  | { kind: 'error'; message: string };

type Props = {
  part: SchedulePart;
  onDecide: DecideFn;
};

export function ScheduleEventCard({ part, onDecide }: Props) {
  const view = toViewState(part);
  const input = part.input as
    | ScheduleEventInput
    | Partial<ScheduleEventInput>
    | undefined;
  const title = input?.title?.trim() || 'Untitled event';

  return (
    <Card className="w-full max-w-md border border-default-200 shadow-sm">
      <CardHeader className="flex items-start justify-between gap-3 pb-2">
        <div className="flex flex-col">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-default-400">
            Calendar event
          </span>
          <h3 className="text-base font-semibold leading-tight text-foreground">
            {title}
          </h3>
        </div>
        <StateChip view={view} />
      </CardHeader>

      <CardBody className="gap-1.5 pt-0 text-sm">
        {input?.date ? (
          <Row label="When" value={formatDate(input.date)} />
        ) : null}
        {input?.duration ? (
          <Row label="Duration" value={formatDuration(input.duration)} />
        ) : null}
        {input?.description ? (
          <Row label="Notes" value={input.description} />
        ) : null}
      </CardBody>

      <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-default-100 pt-3">
        <StateFooter view={view} part={part} onDecide={onDecide} />
      </CardFooter>
    </Card>
  );
}

function toViewState(part: SchedulePart): ViewState {
  switch (part.state) {
    case 'input-streaming':
      return { kind: 'preparing' };
    case 'input-available':
      return { kind: 'needs-approval' };
    case 'output-available':
      return part.output.status === 'confirmed'
        ? { kind: 'confirmed', id: part.output.id }
        : { kind: 'rejected' };
    case 'output-error':
      return { kind: 'error', message: part.errorText ?? 'tool failed' };
  }
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <span className="w-16 shrink-0 text-default-400">{label}</span>
      <span className="text-foreground">{value}</span>
    </div>
  );
}

function StateFooter({
  view,
  part,
  onDecide,
}: {
  view: ViewState;
  part: SchedulePart;
  onDecide: DecideFn;
}) {
  switch (view.kind) {
    case 'preparing':
      return (
        <span className="flex items-center gap-2 text-sm text-default-500">
          <Spinner size="sm" /> Preparing request…
        </span>
      );
    case 'needs-approval': {
      if (part.state !== 'input-available') return null;
      const input = part.input;
      return (
        <div className="flex w-full items-center justify-end gap-2">
          <Button
            size="sm"
            color="danger"
            variant="flat"
            onPress={() => onDecide(part.toolCallId, input, false)}
          >
            Reject
          </Button>
          <Button
            size="sm"
            color="success"
            onPress={() => onDecide(part.toolCallId, input, true)}
          >
            Accept
          </Button>
        </div>
      );
    }
    case 'confirmed':
      return (
        <p className="text-xs text-success-600">
          Booked · id {view.id.slice(0, 8)}
        </p>
      );
    case 'rejected':
      return (
        <p className="text-xs text-warning-600">
          Rejected — tell the assistant what you&apos;d like to change.
        </p>
      );
    case 'error':
      return <p className="text-xs text-danger-600">Error: {view.message}</p>;
  }
}

function StateChip({ view }: { view: ViewState }) {
  switch (view.kind) {
    case 'preparing':
      return <Chip size="sm" variant="flat">Preparing</Chip>;
    case 'needs-approval':
      return (
        <Chip size="sm" color="warning" variant="flat">
          Needs approval
        </Chip>
      );
    case 'confirmed':
      return (
        <Chip size="sm" color="success" variant="flat">
          Confirmed
        </Chip>
      );
    case 'rejected':
      return (
        <Chip size="sm" color="warning" variant="flat">
          Rejected
        </Chip>
      );
    case 'error':
      return (
        <Chip size="sm" color="danger" variant="flat">
          Error
        </Chip>
      );
  }
}

function formatDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}
