/**
 * Tickets: the runs of the active project (its own columns), or of every project
 * (`?scope=all`), by column. Deciding, retrying and creating happen here; a ticket's
 * conversation opens on its project's backend.
 */
import React from "react";
import { Link, useSearchParams } from "react-router";
import { ChevronDown, Play, Plus, SlidersHorizontal } from "lucide-react";
import { cn } from "#/utils/utils";
import { displaySuccessToast } from "#/utils/custom-toast-handlers";
import {
  readStoredAutomationViewMode,
  writeStoredAutomationViewMode,
} from "#/components/features/automations/automation-view-mode";
import { extensionModuleCardSurfaceClassName } from "#/utils/extension-module-card-classes";
import {
  reportFactoryError,
  useCreateTicket,
  useRunNow,
  useRuns,
  useStartRun,
  type FactoryRun,
  useFactoryStatus,
} from "../api";
import { DecisionModal } from "../decision-panel";
import { isScheduledRun, useRunSubject } from "../describe";
import { since } from "../format";
import { useFactoryT } from "../i18n";
import { useSelectedProject } from "../project-context";
import { RunConversationLink } from "../sandbox";
import { RunStateChip } from "../run-status";
import { useResume } from "../resume-run";
import { useClose } from "../close-run";
import { isTerminal } from "../states";
import { splitTask, useFactoryTaskOptions } from "../task-type";
import {
  ActivityList,
  ActivityRow,
  Button,
  FactoryShell,
  Field,
  Notice,
  PageHeading,
  Pill,
  StateMessage,
  ViewToggle,
  type ViewMode,
  fieldClassName,
  selectClassName,
  textActionClassName,
  textareaClassName,
  useConfirm,
} from "../ui";
import { defaultColumns, groupRuns, isHistoryColumn } from "./columns";
import { FactoryStatusBar } from "./status-bar";

const HISTORY_SHOWN = 8;

function TicketCard({
  run,
  highlighted,
  showProject,
  onReview,
}: {
  run: FactoryRun;
  highlighted: boolean;
  showProject: boolean;
  onReview: (runId: number) => void;
}) {
  const t = useFactoryT();
  const { ask, modal, retry, retrying } = useRetry(run);
  const resume = useResume(run);
  const close = useClose(run);
  const subject = useRunSubject()(run);
  const scheduled = isScheduledRun(run);
  const ref = React.useRef<HTMLLIElement>(null);
  React.useEffect(() => {
    if (highlighted) ref.current?.scrollIntoView({ block: "center" });
  }, [highlighted]);
  const issueUrl =
    run.repo && !scheduled
      ? `https://github.com/${run.repo}/issues/${run.issue}`
      : null;
  const prUrl =
    run.repo && run.prNumber
      ? `https://github.com/${run.repo}/pull/${run.prNumber}`
      : null;
  const editor = `/factory/workflows/${encodeURIComponent(run.workflow)}/edit${run.node ? `?node=${encodeURIComponent(run.node)}` : ""}`;
  void ask;
  return (
    <li
      ref={ref}
      data-testid={`ticket-card-${run.id}`}
      className={cn(
        "flex flex-col gap-2 border p-3 text-sm",
        extensionModuleCardSurfaceClassName,
        run.state === "HUMAN" ? "border-warning" : "border-transparent",
        highlighted && "ring-2 ring-primary",
      )}
    >
      <div className="flex items-start gap-1.5">
        {issueUrl ? (
          <a
            href={issueUrl}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 font-semibold text-content underline underline-offset-2"
          >
            {subject}
          </a>
        ) : (
          <span className="shrink-0 font-semibold text-content">{subject}</span>
        )}
        <span className="min-w-0 flex-1 text-content">
          {scheduled ? (run.workflowName ?? run.title) : run.title}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 text-muted">
        <RunStateChip state={run.state} />
        {showProject && <Pill>{t("otherProject", { p: run.project })}</Pill>}
        <span>{run.workflowName ?? run.workflow}</span>
        {run.nodeLabel && !isTerminal(run.state) && (
          <>
            <span aria-hidden>›</span>
            <span className="text-content">{run.nodeLabel}</span>
          </>
        )}
        <span className="ml-auto" title={run.nodeEnteredAt ?? run.updatedAt}>
          {since(t, run.nodeEnteredAt ?? run.updatedAt)}
        </span>
      </div>
      {run.state === "FAILED" && run.failureMessage && (
        <p className="line-clamp-3 text-danger">{run.failureMessage}</p>
      )}
      {run.state === "QUEUED" && !run.conversationId && (
        <p className="text-muted">{t("opensWhenPicked")}</p>
      )}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {run.state === "HUMAN" && (
          <Button
            type="button"
            variant="primary"
            onClick={() => onReview(run.id)}
            testId={`ticket-decide-${run.id}`}
          >
            {t("decide")}
          </Button>
        )}
        <RunConversationLink run={run} testId={`ticket-open-${run.id}`} />
        {prUrl && (
          <a
            href={prUrl}
            target="_blank"
            rel="noreferrer"
            className={textActionClassName}
          >
            {t("prNumber", { n: run.prNumber! })}
          </a>
        )}
        <Link to={editor} className={textActionClassName}>
          {t("workflow")}
        </Link>
        {resume.canResume && (
          <button
            type="button"
            onClick={resume.open}
            disabled={resume.resuming}
            className={cn(textActionClassName, "ml-auto")}
            data-testid={`ticket-resume-${run.id}`}
          >
            {t("resumeRun")}
          </button>
        )}
        {close.canClose && (
          <button
            type="button"
            onClick={close.open}
            disabled={close.closing}
            className={cn(textActionClassName, !resume.canResume && "ml-auto")}
            data-testid={`ticket-close-${run.id}`}
          >
            {t("closeRun")}
          </button>
        )}
        {run.state === "FAILED" && (
          <button
            type="button"
            onClick={retry}
            disabled={retrying}
            className={textActionClassName}
            data-testid={`ticket-retry-${run.id}`}
          >
            {t("retry")}
          </button>
        )}
      </div>
      {modal}
      {resume.modal}
      {close.modal}
    </li>
  );
}

/** Retry a failed run: the same workflow again on the issue, or "run now" when scheduled. */
function useRetry(run: FactoryRun) {
  const t = useFactoryT();
  const start = useStartRun();
  const runNow = useRunNow();
  const { ask, modal } = useConfirm();
  const scheduled = isScheduledRun(run);
  const retry = () =>
    ask(
      scheduled
        ? t("retryScheduledConfirm", { wf: run.workflowName ?? run.workflow })
        : t("retryConfirm", {
            issue: run.issue ?? "",
            wf: run.workflowName ?? run.workflow,
          }),
      () =>
        scheduled
          ? runNow.mutate(
              { project: run.project, id: run.workflow },
              {
                onSuccess: (r) =>
                  displaySuccessToast(
                    t("runStarted", {
                      id: r.runId,
                      name: run.workflowName ?? run.workflow,
                    }),
                  ),
                onError: reportFactoryError,
              },
            )
          : start.mutate(
              {
                projectId: run.project,
                issue: run.issue!,
                workflowId: run.workflow,
              },
              {
                onSuccess: () =>
                  displaySuccessToast(t("retried", { issue: run.issue ?? "" })),
                onError: reportFactoryError,
              },
            ),
    );
  return { ask, modal, retry, retrying: start.isPending || runNow.isPending };
}

/** List view: one activity row per run, like the automations list. */
function TicketRow({
  run,
  showProject,
  onReview,
}: {
  run: FactoryRun;
  showProject: boolean;
  onReview: (runId: number) => void;
}) {
  const t = useFactoryT();
  const subject = useRunSubject()(run);
  const scheduled = isScheduledRun(run);
  return (
    <ActivityRow testId={`ticket-row-${run.id}`}>
      <RunStateChip state={run.state} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm text-content">
          <span className="font-semibold">{subject}</span>{" "}
          {scheduled ? (run.workflowName ?? run.title) : run.title}
        </span>
        <span className="truncate text-xs text-muted">
          {showProject ? `${run.project} · ` : ""}
          {run.workflowName ?? run.workflow}
          {run.nodeLabel && !isTerminal(run.state) ? ` › ${run.nodeLabel}` : ""}
        </span>
      </div>
      <span className="shrink-0 text-xs text-muted">
        {since(t, run.nodeEnteredAt ?? run.updatedAt)}
      </span>
      {run.state === "HUMAN" && (
        <Button
          type="button"
          variant="primary"
          onClick={() => onReview(run.id)}
          testId={`ticket-row-decide-${run.id}`}
        >
          {t("decide")}
        </Button>
      )}
      <RunConversationLink run={run} className="shrink-0" />
    </ActivityRow>
  );
}

function NewTicketForm({ onDone }: { onDone: () => void }) {
  const t = useFactoryT();
  const options = useFactoryTaskOptions().filter(
    (o) => o.project.status === "ok",
  );
  const create = useCreateTicket();
  const [target, setTarget] = React.useState("");
  const [text, setText] = React.useState("");
  const value =
    target ||
    (options[0]
      ? `${options[0].project.id}/${options[0].workflows[0]!.id}`
      : "");
  if (options.length === 0)
    return <StateMessage kind="empty">{t("noActiveProject")}</StateMessage>;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const [projectId, workflowId] = value.split("/");
    const { title, body } = splitTask(text);
    if (title.length < 3) {
      reportFactoryError(t("titleTooShort"));
      return;
    }
    create.mutate(
      { projectId: projectId!, workflowId: workflowId!, title, body },
      {
        onSuccess: (r) => {
          displaySuccessToast(t("ticketCreated", { issue: r.issue }));
          setText("");
          onDone();
        },
        onError: reportFactoryError,
      },
    );
  };
  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-3 rounded-xl border border-border bg-base-secondary p-4"
      data-testid="new-ticket-form"
    >
      <Field label={t("taskType")}>
        <select
          value={value}
          onChange={(e) => setTarget(e.target.value)}
          className={selectClassName}
        >
          {options.map((o) => (
            <optgroup key={o.project.id} label={o.project.name}>
              {o.workflows.map((w) => (
                <option key={w.id} value={`${o.project.id}/${w.id}`}>
                  {w.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </Field>
      <Field label={t("description")}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          className={textareaClassName}
          data-testid="new-ticket-text"
        />
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onDone}>
          {t("cancel")}
        </Button>
        <Button type="submit" variant="primary" isDisabled={create.isPending}>
          {t("createAndStart")}
        </Button>
      </div>
    </form>
  );
}

/** Manual start of an enabled workflow on an existing issue of the active project. */
function StartOnIssueForm({ onDone }: { onDone: () => void }) {
  const t = useFactoryT();
  const { project } = useSelectedProject();
  const start = useStartRun();
  const [issue, setIssue] = React.useState("");
  const [workflow, setWorkflow] = React.useState("");
  if (!project)
    return <StateMessage kind="empty">{t("chooseProject")}</StateMessage>;
  const wf =
    workflow || project.defaultWorkflow || project.enabledWorkflows[0] || "";
  return (
    <form
      className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-base-secondary p-4"
      onSubmit={(e) => {
        e.preventDefault();
        start.mutate(
          { projectId: project.id, issue: Number(issue), workflowId: wf },
          {
            onSuccess: (r) => {
              displaySuccessToast(t("runCreated", { run: r.runId, issue }));
              onDone();
            },
            onError: reportFactoryError,
          },
        );
      }}
      data-testid="start-on-issue-form"
    >
      <Field label={t("issueNumber")} className="w-32">
        <input
          className={fieldClassName}
          inputMode="numeric"
          value={issue}
          onChange={(e) => setIssue(e.target.value.replace(/\D/g, ""))}
        />
      </Field>
      <Field label={t("workflow")} className="min-w-48 flex-1">
        <select
          className={selectClassName}
          value={wf}
          onChange={(e) => setWorkflow(e.target.value)}
        >
          {project.enabledWorkflows.map((id) => (
            <option key={id} value={id}>
              {id}
            </option>
          ))}
        </select>
      </Field>
      <Button type="button" variant="secondary" onClick={onDone}>
        {t("cancel")}
      </Button>
      <Button
        type="submit"
        variant="primary"
        isDisabled={!issue || !wf || start.isPending}
      >
        {t("start")}
      </Button>
    </form>
  );
}

const FILTERS_OPEN_KEY = "factory.tickets.filtersOpen";

/** Mobile: filters, view and status folded under one button (remembered); desktop: always shown. */
function useFiltersOpen(): [boolean, () => void] {
  const [open, setOpen] = React.useState(() => {
    try {
      return localStorage.getItem(FILTERS_OPEN_KEY) === "1";
    } catch {
      return false;
    }
  });
  const toggle = () =>
    setOpen((v) => {
      try {
        localStorage.setItem(FILTERS_OPEN_KEY, v ? "0" : "1");
      } catch {
        // private mode: not remembered
      }
      return !v;
    });
  return [open, toggle];
}

export default function TicketsPage() {
  const t = useFactoryT();
  const [params, setParams] = useSearchParams();
  const highlight = Number(params.get("run") ?? 0);
  const reviewId = Number(params.get("review") ?? 0) || null;
  const { projectId, project, projects } = useSelectedProject();
  // Every project when asked, or when no project is active.
  const allProjects = params.get("scope") === "all" || !projectId;
  const { data: runs, error, isLoading } = useRuns();
  const [workflow, setWorkflow] = React.useState("");
  const [text, setText] = React.useState("");
  const [expanded, setExpanded] = React.useState<Record<string, boolean>>({});
  const [form, setForm] = React.useState<"new" | "start" | null>(null);
  const [filtersOpen, toggleFilters] = useFiltersOpen();
  const { data: status } = useFactoryStatus();
  // Folded on mobile, a paused factory or a subscription at its quota still shows (dot).
  const statusWarning =
    !!status &&
    (status.control.paused ||
      status.subscriptions.some((s) => s.suspendedUntil));
  const filtering = !!text || !!workflow || allProjects;
  const [view, setView] = React.useState<ViewMode>(() =>
    readStoredAutomationViewMode(),
  );
  const changeView = (v: ViewMode) => {
    setView(v);
    writeStoredAutomationViewMode(v);
  };

  const customColumns = !allProjects ? project?.settings?.columns : undefined;
  const board = React.useMemo(
    () =>
      groupRuns(
        runs ?? [],
        { project: allProjects ? undefined : projectId, text, workflow },
        customColumns?.length ? customColumns : defaultColumns(t),
        { title: t("colOther"), hint: t("colOtherHint") },
      ),
    [runs, allProjects, projectId, text, workflow, customColumns, t],
  );
  const visible = React.useMemo(
    () => (runs ?? []).filter((r) => allProjects || r.project === projectId),
    [runs, allProjects, projectId],
  );
  const needMe = visible.filter((r) => r.state === "HUMAN").length;
  const workflows = React.useMemo(
    () =>
      [
        ...new Map(
          visible.map((r) => [r.workflow, r.workflowName ?? r.workflow]),
        ),
      ].sort((a, b) => a[1].localeCompare(b[1])),
    [visible],
  );
  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (value === null) next.delete(key);
    else next.set(key, value);
    setParams(next);
  };

  return (
    <FactoryShell fullWidth>
      <div
        className="flex min-h-0 flex-1 flex-col gap-2 sm:gap-4"
        data-testid="factory-tickets-page"
      >
        <PageHeading
          title={t("ticketsTitle")}
          description={
            <span className="hidden sm:inline">{t("ticketsHint")}</span>
          }
          badge={
            <Pill
              tone={needMe ? "warning" : "neutral"}
              testId="tickets-need-me"
            >
              {t("decisionsWaiting", { n: needMe })}
            </Pill>
          }
          actions={
            <>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setForm((f) => (f === "start" ? null : "start"))}
                testId="tickets-start"
                ariaLabel={t("startOnIssue")}
                startContent={<Play className="size-4" aria-hidden />}
              >
                <span className="hidden sm:inline">{t("startOnIssue")}</span>
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={() => setForm((f) => (f === "new" ? null : "new"))}
                testId="tickets-new"
                ariaLabel={t("newTicket")}
                startContent={<Plus className="size-4" aria-hidden />}
              >
                <span className="hidden sm:inline">{t("newTicket")}</span>
              </Button>
            </>
          }
        />
        <div className="flex items-center gap-2 sm:hidden">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t("search")}
            className={cn(fieldClassName, "min-w-0 flex-1")}
            data-testid="tickets-search-mobile"
          />
          <button
            type="button"
            onClick={toggleFilters}
            aria-expanded={filtersOpen}
            aria-controls="tickets-filters"
            className="relative inline-flex shrink-0 items-center gap-1 rounded-lg border border-control px-3 py-2 text-sm text-content hover:bg-interactive-hover"
            data-testid="tickets-filters-toggle"
          >
            <SlidersHorizontal className="size-4" aria-hidden />
            {t("ticketsFilters")}
            <ChevronDown
              className={cn(
                "size-4 transition-transform",
                filtersOpen && "rotate-180",
              )}
              aria-hidden
            />
            {!filtersOpen && (statusWarning || filtering) && (
              <span
                className={cn(
                  "absolute -top-1 -right-1 size-2.5 rounded-full",
                  statusWarning ? "bg-warning" : "bg-primary",
                )}
                data-testid="tickets-filters-dot"
              />
            )}
          </button>
        </div>
        <div
          id="tickets-filters"
          className={cn(
            "flex-col gap-2 sm:flex sm:gap-4",
            filtersOpen ? "flex" : "hidden",
          )}
          data-testid="tickets-filters"
        >
          <div className="flex flex-wrap items-center gap-2">
            {projectId && (
              <select
                className={cn(
                  selectClassName,
                  "min-w-0 flex-1 sm:w-auto sm:flex-none",
                )}
                value={allProjects ? "all" : "project"}
                onChange={(e) =>
                  setParam("scope", e.target.value === "all" ? "all" : null)
                }
                data-testid="tickets-scope"
              >
                <option value="project">{project?.name ?? projectId}</option>
                <option value="all">{t("allProjects")}</option>
              </select>
            )}
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t("search")}
              className={cn(fieldClassName, "hidden sm:block sm:w-56")}
              data-testid="tickets-search"
            />
            {workflows.length > 1 && (
              <select
                value={workflow}
                onChange={(e) => setWorkflow(e.target.value)}
                className={cn(
                  selectClassName,
                  "min-w-0 flex-1 sm:w-auto sm:flex-none",
                )}
                data-testid="tickets-workflow-filter"
              >
                <option value="">{t("allWorkflows")}</option>
                {workflows.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            )}
            <span className="ml-auto">
              <ViewToggle view={view} onChange={changeView} />
            </span>
          </div>
          <FactoryStatusBar />
        </div>
        {!projectId && projects.length > 0 && (
          <Notice tone="info" testId="tickets-no-project">
            {t("notProjectBackend")}
          </Notice>
        )}
        {form === "new" && (
          <div className="max-w-xl">
            <NewTicketForm onDone={() => setForm(null)} />
          </div>
        )}
        {form === "start" && <StartOnIssueForm onDone={() => setForm(null)} />}
        {!allProjects && customColumns?.length ? (
          <p className="hidden text-sm text-muted sm:block">
            {t("projectColumns")} ·{" "}
            <Link to="/factory/project" className={textActionClassName}>
              {t("configure")}
            </Link>
          </p>
        ) : null}
        {isLoading && <StateMessage kind="loading" />}
        {error && (
          <StateMessage kind="error">
            {t("apiUnreachable", { msg: (error as Error).message })}
          </StateMessage>
        )}
        {runs && view === "list" && (
          <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto">
            <ActivityList testId="tickets-list">
              {visible
                .filter(
                  (r) =>
                    (!workflow || r.workflow === workflow) &&
                    (!text ||
                      `${r.issue ?? ""} ${r.title} ${r.workflowName ?? ""} ${r.nodeLabel ?? ""}`
                        .toLowerCase()
                        .includes(text.toLowerCase())),
                )
                .map((r) => (
                  <TicketRow
                    key={r.id}
                    run={r}
                    showProject={allProjects}
                    onReview={(id) => setParam("review", String(id))}
                  />
                ))}
            </ActivityList>
          </div>
        )}
        {runs && view !== "list" && (
          <div
            className="custom-scrollbar grid min-h-0 flex-1 grid-cols-1 content-start gap-3 overflow-y-auto md:grid-cols-2 xl:auto-cols-[minmax(15rem,1fr)] xl:grid-flow-col xl:grid-cols-none xl:overflow-x-auto xl:pb-2"
            data-testid="tickets-board"
          >
            {board.columns.map((c) => {
              const all = board.groups[c.id]!;
              const history = isHistoryColumn(c);
              const shown =
                history && !expanded[c.id] ? all.slice(0, HISTORY_SHOWN) : all;
              return (
                <section
                  key={c.id}
                  className="flex min-w-0 flex-col gap-2"
                  data-testid={`tickets-column-${c.id}`}
                >
                  <header className="flex items-baseline gap-2">
                    <h2 className="text-sm font-medium text-content">
                      {c.title}
                    </h2>
                    <span
                      className="text-sm text-muted"
                      data-testid={`tickets-count-${c.id}`}
                    >
                      {all.length}
                    </span>
                    {c.hint && (
                      <span className="truncate text-xs text-muted">
                        {c.hint}
                      </span>
                    )}
                  </header>
                  <ul className="flex flex-col gap-2">
                    {shown.map((r) => (
                      <TicketCard
                        key={r.id}
                        run={r}
                        highlighted={r.id === highlight}
                        showProject={allProjects}
                        onReview={(id) => setParam("review", String(id))}
                      />
                    ))}
                    {all.length === 0 && (
                      <li>
                        <StateMessage kind="empty">{t("none")}</StateMessage>
                      </li>
                    )}
                  </ul>
                  {history && all.length > HISTORY_SHOWN && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpanded((v) => ({ ...v, [c.id]: !v[c.id] }))
                      }
                      className={textActionClassName}
                    >
                      {expanded[c.id]
                        ? t("showLess")
                        : t("showMore", { n: all.length - HISTORY_SHOWN })}
                    </button>
                  )}
                </section>
              );
            })}
          </div>
        )}
        {reviewId && (
          <DecisionModal
            runId={reviewId}
            onClose={() => setParam("review", null)}
          />
        )}
      </div>
    </FactoryShell>
  );
}
