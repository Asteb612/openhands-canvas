/**
 * Sandbox-runtime projects in the command center (phase 3 of the factory's sandbox plan):
 * - "Abonnement Claude" (project page): the owner pastes the token they generated with
 *   `claude setup-token` (the factory never generates one); sent once, never shown again,
 *   only who/when and an estimated expiry come back;
 * - a run's conversation: on its sandbox's Agent Server while it runs (a backend of its
 *   own, reached through the orchestrator, which adds that sandbox's key), read-only from
 *   the archive once the sandbox is released;
 * - the project's sandboxes and warm pool (dashboard).
 */
import React from "react";
import { Link, useNavigate } from "react-router";
import { Archive, X } from "lucide-react";
import { ModalBackdrop } from "#/components/shared/modals/modal-backdrop";
import { cn } from "#/utils/utils";
import {
  displayErrorToast,
  displaySuccessToast,
} from "#/utils/custom-toast-handlers";
import {
  fetchRunSandbox,
  reportFactoryError,
  useProjectSandboxes,
  useSandboxArchive,
  useSetSubscriptionToken,
  useSubscriptionToken,
  type FactoryProject,
  type FactoryRun,
} from "./api";
import { useFactoryLocale, useFactoryT } from "./i18n";
import {
  activateProjectBackend,
  conversationPath,
  dropSandboxBackend,
  isGatewayProject,
  openSandboxConversation,
} from "./project-context";
import {
  Button,
  Field,
  Notice,
  Pill,
  Section,
  StateMessage,
  fieldClassName,
  textActionClassName,
} from "./ui";

const DAY = 86_400_000;
/** Reminder shown this long before the estimated expiry. */
export const TOKEN_REMINDER_MS = 30 * DAY;

export function SubscriptionTokenSection({
  project,
  now: nowProp,
}: {
  project: FactoryProject;
  /** Tests: the reference instant of the expiry reminder. */
  now?: number;
}) {
  const t = useFactoryT();
  const [now] = React.useState(() => nowProp ?? Date.now());
  const locale = useFactoryLocale();
  const { data, error, isLoading } = useSubscriptionToken(project.id);
  const save = useSetSubscriptionToken();
  const [value, setValue] = React.useState("");
  const date = (iso: string) =>
    new Date(iso).toLocaleDateString(locale, {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const token = value.trim();
    if (!token) return;
    save.mutate(
      { projectId: project.id, token },
      {
        onSuccess: (r) => {
          setValue("");
          displaySuccessToast(t("tokenSaved", { n: r.woken }));
        },
        onError: reportFactoryError,
      },
    );
    // Never kept around once sent, success or not.
    setValue("");
  };
  const expiry = data?.estimatedExpiry
    ? Date.parse(data.estimatedExpiry)
    : null;
  return (
    <Section
      title={t("tokenSection")}
      description={t("tokenHint")}
      testId="factory-token-section"
    >
      {isLoading && <StateMessage kind="loading" />}
      {error && (
        <StateMessage kind="error">
          {t("apiUnreachable", { msg: (error as Error).message })}
        </StateMessage>
      )}
      {data &&
        (data.set && data.at && data.by ? (
          <div className="flex flex-col gap-1 text-sm text-content">
            <span data-testid="factory-token-set">
              {t("tokenSetBy", { at: date(data.at), by: data.by })}
            </span>
            {expiry !== null &&
              (expiry - now < TOKEN_REMINDER_MS ? (
                <Notice tone="warning" testId="factory-token-expiring">
                  {t("tokenExpirySoon", { at: date(data.estimatedExpiry!) })}
                </Notice>
              ) : (
                <span className="text-xs text-muted">
                  {t("tokenExpiry", { at: date(data.estimatedExpiry!) })}
                </span>
              ))}
          </div>
        ) : (
          <Notice tone="info" testId="factory-token-none">
            {t("tokenNone")}
          </Notice>
        ))}
      {data?.serviceError && (
        <Notice tone="danger">
          {t("tokenServiceError", { msg: data.serviceError })}
        </Notice>
      )}
      {data?.set && data.service === null && !data.serviceError && (
        <Notice tone="warning" testId="factory-token-service-missing">
          {t("tokenServiceMissing")}
        </Notice>
      )}
      <form className="flex flex-wrap items-end gap-2" onSubmit={submit}>
        <Field label={t("tokenLabel")} className="min-w-64 flex-1">
          <input
            type="password"
            autoComplete="off"
            spellCheck={false}
            className={fieldClassName}
            placeholder={t("tokenPlaceholder")}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            data-testid="factory-token-input"
          />
        </Field>
        <Button
          type="submit"
          variant="primary"
          isDisabled={!value.trim() || save.isPending}
          testId="factory-token-save"
        >
          {t("tokenSave")}
        </Button>
      </form>
    </Section>
  );
}

/**
 * "Conversation" of a run: the project's backend (runtime shared), the run's sandbox
 * while it runs, its archive once released.
 */
export function RunConversationLink({
  run,
  className,
  testId,
}: {
  run: FactoryRun;
  className?: string;
  testId?: string;
}) {
  const t = useFactoryT();
  const navigate = useNavigate();
  const [archive, setArchive] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  if (!run.conversationId) return null;
  const cls = cn(textActionClassName, className);
  if (!run.sandbox)
    return (
      <Link
        to={conversationPath(run.project, run.conversationId)}
        onClick={() => activateProjectBackend(run.project)}
        className={cls}
        data-testid={testId}
      >
        {t("conversation")}
      </Link>
    );
  const open = async () => {
    setBusy(true);
    try {
      const s = await fetchRunSandbox(run.id);
      if (s.released || !s.sandboxId) {
        if (s.sandboxId) dropSandboxBackend(sandboxBackendIdOf(run));
        setArchive(true);
      } else if (isGatewayProject(run.project) && run.conversationId) {
        // The project's backend routes to the sandbox owning the conversation.
        activateProjectBackend(run.project);
        navigate(conversationPath(run.project, run.conversationId));
      } else if (s.backend && run.conversationId) {
        navigate(
          openSandboxConversation(
            s.backend,
            `${run.project} · ${run.issue !== null ? `#${run.issue}` : run.title} (sandbox)`,
            run.conversationId,
          ),
        );
      } else {
        displayErrorToast(
          s.state === "paused" ? t("sbxPausedConversation") : t("sbxStarting"),
        );
      }
    } catch (e) {
      reportFactoryError(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <button
        type="button"
        className={cn(cls, "cursor-pointer")}
        onClick={open}
        disabled={busy}
        data-testid={testId}
      >
        {run.sandbox.released && (
          <Archive className="mr-1 inline size-3.5" aria-hidden />
        )}
        {t("conversation")}
      </button>
      {archive && (
        <SandboxArchiveDialog
          runId={run.id}
          onClose={() => setArchive(false)}
        />
      )}
    </>
  );
}

const sandboxBackendIdOf = (run: FactoryRun) =>
  `sandbox-run-${run.id}.${run.project}`;

interface ArchivedLine {
  key: string;
  who: string;
  text: string;
}

function texts(v: unknown, out: string[], depth = 0): void {
  if (depth > 6 || v === null || v === undefined) return;
  if (typeof v === "string") return;
  if (Array.isArray(v)) {
    for (const x of v) texts(x, out, depth + 1);
    return;
  }
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    if (typeof o.text === "string" && o.text.trim()) out.push(o.text);
    if (typeof o.command === "string") out.push(`$ ${o.command}`);
    for (const k of [
      "content",
      "llm_message",
      "thought",
      "action",
      "observation",
      "message",
    ])
      if (k in o) texts(o[k], out, depth + 1);
  }
}

/** Readable lines of archived Agent Server events (best effort, unknown kinds skipped). */
export function archivedLines(events: unknown): ArchivedLine[] {
  const list = Array.isArray(events)
    ? events
    : Array.isArray((events as { items?: unknown[] } | null)?.items)
      ? (events as { items: unknown[] }).items
      : [];
  const out: ArchivedLine[] = [];
  list.forEach((e, i) => {
    if (!e || typeof e !== "object") return;
    const o = e as Record<string, unknown>;
    const parts: string[] = [];
    texts(o, parts);
    const text = parts.join("\n").trim();
    if (!text) return;
    const kind = typeof o.kind === "string" ? o.kind : "";
    const source = typeof o.source === "string" ? o.source : "";
    out.push({
      key: typeof o.id === "string" ? o.id : String(i),
      who: [source, kind.replace(/Event$/, "")].filter(Boolean).join(" · "),
      text: text.length > 4000 ? `${text.slice(0, 4000)}…` : text,
    });
  });
  return out;
}

function ArchivedConversation({ runId, id }: { runId: number; id: string }) {
  const t = useFactoryT();
  const { data, error, isLoading } = useSandboxArchive(runId, id);
  if (isLoading) return <StateMessage kind="loading" />;
  if (error)
    return <StateMessage kind="error">{(error as Error).message}</StateMessage>;
  const lines = archivedLines(data?.events);
  if (!lines.length)
    return <StateMessage kind="empty">{t("archiveEmpty")}</StateMessage>;
  return (
    <ol className="flex flex-col gap-2" data-testid="archive-lines">
      {lines.map((l) => (
        <li key={l.key} className="rounded-lg border border-border px-3 py-2">
          {l.who && <p className="text-xs text-muted">{l.who}</p>}
          <p className="whitespace-pre-wrap break-words text-sm text-content">
            {l.text}
          </p>
        </li>
      ))}
    </ol>
  );
}

export function SandboxArchiveDialog({
  runId,
  onClose,
}: {
  runId: number;
  onClose: () => void;
}) {
  const t = useFactoryT();
  const locale = useFactoryLocale();
  const { data, error, isLoading } = useSandboxArchive(runId, null);
  const convs = data?.manifest.conversations ?? [];
  return (
    <ModalBackdrop onClose={onClose} aria-label={t("archiveTitle")}>
      <div
        className="flex max-h-[85vh] w-[min(56rem,92vw)] flex-col gap-3 overflow-y-auto rounded-xl border border-border bg-base-secondary p-4"
        data-testid="archive-dialog"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-sm font-medium text-content">
              {t("archiveTitle")}
            </h2>
            <p className="text-xs text-muted">
              {t("archiveHint")}
              {data?.manifest.at &&
                ` ${t("archiveFrom", { at: new Date(data.manifest.at).toLocaleString(locale) })}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("cancel")}
            className="cursor-pointer text-muted hover:text-content"
          >
            <X className="size-4" />
          </button>
        </div>
        {isLoading && <StateMessage kind="loading" />}
        {error && <StateMessage kind="empty">{t("archiveNone")}</StateMessage>}
        {convs.map((c) => (
          <ArchivedConversation key={c} runId={runId} id={c} />
        ))}
      </div>
    </ModalBackdrop>
  );
}

/** The project's sandboxes and warm pool (dashboard, runtime "sandbox" only). */
export function SandboxesPanel({ project }: { project: FactoryProject }) {
  const t = useFactoryT();
  const { data, error } = useProjectSandboxes(project.id);
  const list = data?.sandboxes ?? [];
  const active = list.filter(
    (s) => s.state === "ready" || s.state === "starting",
  );
  const paused = list.filter((s) => s.state === "paused");
  const pool = data?.pools
    ? Object.values(data.pools).reduce((n, p) => n + p.ready, 0)
    : null;
  const poolSize = data?.pools
    ? Object.values(data.pools).reduce((n, p) => n + p.size, 0)
    : null;
  return (
    <Section
      title={t("sbxSection")}
      description={t("sbxHint")}
      testId="factory-sandboxes"
    >
      {error ? (
        <StateMessage kind="error">{t("sbxUnavailable")}</StateMessage>
      ) : (
        <>
          <div className="flex flex-wrap gap-2 text-sm">
            <Pill tone="info" testId="sbx-active">
              {t("sbxActive")} {active.length}
            </Pill>
            <Pill tone="warning" testId="sbx-paused">
              {t("sbxPaused")} {paused.length}
            </Pill>
            {pool !== null && (
              <Pill tone="success" testId="sbx-pool">
                {t("sbxPool")} {pool}/{poolSize}
              </Pill>
            )}
          </div>
          {data && list.length === 0 && (
            <p className="text-sm text-muted">{t("sbxNone")}</p>
          )}
          {list.length > 0 && (
            <ul className="flex flex-col gap-1 text-sm">
              {list.map((s) => (
                <li key={s.id} className="flex items-center gap-2">
                  <span className="font-mono text-xs text-muted">{s.id}</span>
                  <Pill
                    tone={
                      s.state === "ready"
                        ? "success"
                        : s.state === "failed"
                          ? "danger"
                          : s.state === "paused"
                            ? "warning"
                            : "info"
                    }
                  >
                    {s.state}
                  </Pill>
                  {s.run !== null && (
                    <span className="text-xs text-muted">
                      {t("sbxRun", { id: s.run })}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Section>
  );
}
