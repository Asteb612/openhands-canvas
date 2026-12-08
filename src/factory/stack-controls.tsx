/**
 * Factory fork: the ticket's dev stack in the Preview tab: its state, start / stop /
 * restart by the owner, the automatic stop the orchestrator plans after the project's
 * idle time, and the start log while it starts or after a failure.
 */
import React from "react";
import {
  ChevronDown,
  ChevronRight,
  Play,
  RotateCcw,
  Square,
} from "lucide-react";
import { cn } from "#/utils/utils";
import {
  reportFactoryError,
  useRunStack,
  useStartStack,
  useStopStack,
  type RunStack,
  type StackState,
} from "./api";
import { useFactoryLocale, useFactoryT, type FactoryKey } from "./i18n";
import { Button, Pill, type StatusTone } from "./ui";

const TONE: Record<StackState, StatusTone | "neutral"> = {
  running: "success",
  starting: "info",
  stopped: "neutral",
  absent: "neutral",
  unavailable: "warning",
};

export interface StackControl {
  /** Undefined while loading or when the orchestrator has no stack endpoint. */
  stack: RunStack | undefined;
  /** The orchestrator answered (an older one has no /stack: controls hidden). */
  supported: boolean;
  busy: boolean;
  start: () => void;
  stop: () => void;
  restart: () => void;
}

/** The stack of a run, polled while mounted, and its actions (errors as toasts). */
export function useStackControl(runId: number): StackControl {
  const { data, isError } = useRunStack(runId);
  const start = useStartStack();
  const stop = useStopStack();
  const [restarting, setRestarting] = React.useState(false);
  const opts = { onError: reportFactoryError };
  return {
    stack: data,
    supported: !isError,
    busy: start.isPending || stop.isPending || restarting,
    start: () => start.mutate(runId, opts),
    stop: () => stop.mutate(runId, opts),
    restart: () => {
      setRestarting(true);
      stop
        .mutateAsync(runId)
        .then(() => start.mutateAsync(runId))
        .catch(reportFactoryError)
        .finally(() => setRestarting(false));
    },
  };
}

const canStart = (s: StackState) => s === "absent" || s === "stopped";
const canStop = (s: StackState) => s === "running" || s === "starting";

function useTime() {
  const locale = useFactoryLocale();
  return (iso: string) =>
    new Date(iso).toLocaleTimeString(locale, {
      hour: "2-digit",
      minute: "2-digit",
    });
}

const toolClass =
  "inline-flex items-center gap-1 rounded px-1.5 py-1 text-xs text-muted hover:bg-interactive-hover hover:text-content disabled:cursor-not-allowed disabled:opacity-50";

/** The log tail, collapsed unless asked (open by default while starting). */
export function StackLog({ log, open }: { log: string; open?: boolean }) {
  const t = useFactoryT();
  const [shown, setShown] = React.useState(!!open);
  return (
    <div
      className="flex min-w-0 flex-col gap-1"
      data-testid="factory-stack-log"
    >
      <button
        type="button"
        className={cn(toolClass, "self-start px-0")}
        onClick={() => setShown((v) => !v)}
        aria-expanded={shown}
        data-testid="factory-stack-log-toggle"
      >
        {shown ? (
          <ChevronDown className="size-3.5" aria-hidden />
        ) : (
          <ChevronRight className="size-3.5" aria-hidden />
        )}
        {t("stackLog")}
      </button>
      {shown && (
        <pre
          className="max-h-48 overflow-auto whitespace-pre-wrap break-all rounded border border-border bg-surface-raised p-2 font-mono text-xs text-content"
          data-testid="factory-stack-log-text"
        >
          {log}
        </pre>
      )}
    </div>
  );
}

/** Toolbar row above the frame: state, actions, planned automatic stop. */
export function StackBar({ control }: { control: StackControl }) {
  const t = useFactoryT();
  const time = useTime();
  const { stack, busy } = control;
  if (!stack) return null;
  const { state } = stack;
  const showLog = !!stack.log && state !== "running";
  return (
    <div
      className="flex shrink-0 flex-col gap-1 border-b border-border px-2 py-1.5"
      data-testid="factory-stack-bar"
      data-state={state}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted">{t("stackLabel")}</span>
        <Pill
          tone={TONE[state]}
          testId="factory-stack-state"
          title={stack.reason}
          icon={
            state === "starting" ? (
              <span
                className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent"
                aria-hidden
                data-testid="factory-stack-spinner"
              />
            ) : undefined
          }
        >
          {t(`stack${state}` as FactoryKey)}
        </Pill>
        {stack.reason && (
          <span
            className="min-w-0 truncate text-xs text-muted"
            title={stack.reason}
            data-testid="factory-stack-reason"
          >
            {stack.reason}
          </span>
        )}
        {stack.startedBy && canStop(state) && (
          <span className="text-xs text-muted">
            {t("stackStartedBy", {
              who: t(`stackBy${stack.startedBy}` as FactoryKey),
            })}
          </span>
        )}
        {stack.idleStopAt && canStop(state) && (
          <span className="text-xs text-muted" data-testid="factory-stack-idle">
            {t("stackIdleStop", { time: time(stack.idleStopAt) })}
          </span>
        )}
        <div className="ml-auto flex items-center gap-1">
          {canStart(state) && (
            <button
              type="button"
              className={toolClass}
              onClick={control.start}
              disabled={busy}
              data-testid="factory-stack-start"
            >
              <Play className="size-3.5" aria-hidden />
              {t("stackStart")}
            </button>
          )}
          {state === "running" && (
            <button
              type="button"
              className={toolClass}
              onClick={control.restart}
              disabled={busy}
              data-testid="factory-stack-restart"
            >
              <RotateCcw className="size-3.5" aria-hidden />
              {t("stackRestart")}
            </button>
          )}
          {canStop(state) && (
            <button
              type="button"
              className={toolClass}
              onClick={control.stop}
              disabled={busy}
              data-testid="factory-stack-stop"
            >
              <Square className="size-3.5" aria-hidden />
              {t("stackStop")}
            </button>
          )}
        </div>
      </div>
      {showLog && (
        <StackLog key={state} log={stack.log!} open={state === "starting"} />
      )}
    </div>
  );
}

const EMPTY: Record<Exclude<StackState, "running">, FactoryKey> = {
  starting: "stackEmptyStarting",
  stopped: "stackEmptyStopped",
  absent: "stackEmptyAbsent",
  unavailable: "stackEmptyUnavailable",
};

/** In place of the frame while the stack does not run. */
export function StackEmptyState({ control }: { control: StackControl }) {
  const t = useFactoryT();
  const { stack } = control;
  if (!stack || stack.state === "running") return null;
  return (
    <div
      className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-6 text-center"
      data-testid="factory-stack-empty"
    >
      <p className="max-w-md text-sm text-muted">{t(EMPTY[stack.state])}</p>
      {(stack.state === "unavailable" || stack.state === "stopped") &&
        stack.reason && (
          <p
            className="max-w-md text-xs text-muted"
            data-testid="factory-stack-empty-reason"
          >
            {stack.reason}
          </p>
        )}
      {canStart(stack.state) && (
        <Button
          type="button"
          variant="primary"
          onClick={control.start}
          isDisabled={control.busy}
          startContent={<Play className="size-4" aria-hidden />}
          testId="factory-stack-empty-start"
        >
          {t("stackStart")}
        </Button>
      )}
    </div>
  );
}
