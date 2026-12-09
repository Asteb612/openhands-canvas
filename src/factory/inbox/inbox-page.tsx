/**
 * The owner's inbox, mobile first: what waits on the owner across the project's
 * tickets. Agents' questions (answered in place), decisions at human steps (spec,
 * demo, PR: opened in their conversation, where the decision form is) and failed
 * runs (resumed in place, never recreated).
 */
import React from "react";
import { Link } from "react-router";
import { AlertTriangle, Gavel, MessageCircleQuestion } from "lucide-react";
import { useQuestions, useRuns, type FactoryRun } from "../api";
import { useFactoryT } from "../i18n";
import { conversationPath, useSelectedProject } from "../project-context";
import { FactoryQuestionCard } from "../questions/question-card";
import { useResume } from "../resume-run";
import { useClose } from "../close-run";
import { Button, FactoryShell, PageHeading, StateMessage } from "../ui";

function ticketLabel(r: { issue?: number | null; title?: string }) {
  return `${r.issue ? `#${r.issue} ` : ""}${r.title ?? ""}`.trim();
}

function Section({
  icon,
  title,
  count,
  children,
  testId,
}: {
  icon: React.ReactNode;
  title: string;
  count: number;
  children: React.ReactNode;
  testId: string;
}) {
  return (
    <section className="flex flex-col gap-2" data-testid={testId}>
      <h2 className="flex items-center gap-2 text-base font-semibold text-content">
        {icon}
        {title}
        <span className="text-sm font-normal text-muted">{count}</span>
      </h2>
      {children}
    </section>
  );
}

function RunRow({
  run,
  action,
  detail,
}: {
  run: FactoryRun;
  action: React.ReactNode;
  detail?: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-3 rounded-xl border border-border bg-surface p-3 text-sm">
      <div className="min-w-0 flex-1">
        <div className="font-medium wrap-anywhere">{ticketLabel(run)}</div>
        <div className="text-xs text-muted">
          {run.nodeLabel ?? run.node ?? run.state}
        </div>
        {detail}
      </div>
      {action}
    </div>
  );
}

function FailedRow({ run }: { run: FactoryRun }) {
  const t = useFactoryT();
  const { canResume, open, modal, resuming } = useResume(run);
  const close = useClose(run);
  return (
    <>
      <RunRow
        run={run}
        detail={
          run.failureMessage && (
            <p className="mt-1 line-clamp-2 text-xs text-muted wrap-anywhere">
              {run.failureMessage}
            </p>
          )
        }
        action={
          <div className="flex shrink-0 flex-col gap-1">
            {canResume && (
              <Button
                type="button"
                variant="secondary"
                onClick={open}
                isDisabled={resuming}
                testId={`inbox-resume-${run.id}`}
              >
                {t("inboxResume")}
              </Button>
            )}
            {close.canClose && (
              <Button
                type="button"
                variant="secondary"
                onClick={close.open}
                isDisabled={close.closing}
                testId={`inbox-close-${run.id}`}
              >
                {t("closeRun")}
              </Button>
            )}
          </div>
        }
      />
      {modal}
      {close.modal}
    </>
  );
}

export default function InboxPage() {
  const t = useFactoryT();
  const { projectId } = useSelectedProject();
  const questions = useQuestions(projectId ?? undefined);
  const runs = useRuns(projectId ?? undefined);
  const mine = (runs.data ?? []).filter((r) => r.project === projectId);
  const decisions = mine.filter((r) => r.state === "HUMAN");
  const failed = mine.filter((r) => r.state === "FAILED");
  const open = questions.data ?? [];
  const runById = new Map(mine.map((r) => [r.id, r]));
  const empty =
    !questions.error &&
    !questions.isLoading &&
    !runs.isLoading &&
    !open.length &&
    !decisions.length &&
    !failed.length;

  return (
    <FactoryShell>
      <PageHeading title={t("navInbox")} description={t("inboxHint")} />
      {!projectId ? (
        <StateMessage kind="empty">{t("chooseProject")}</StateMessage>
      ) : questions.isLoading || runs.isLoading ? (
        <StateMessage kind="loading" />
      ) : runs.error ? (
        <StateMessage kind="error">
          {(runs.error as Error).message}
        </StateMessage>
      ) : empty ? (
        <StateMessage kind="empty">{t("inboxEmpty")}</StateMessage>
      ) : (
        <div className="flex flex-col gap-6">
          {/* Questions unavailable (orchestrator without factory_ask): the rest still shows. */}
          {questions.error && (
            <StateMessage kind="error">
              {(questions.error as Error).message}
            </StateMessage>
          )}
          {open.length > 0 && (
            <Section
              icon={<MessageCircleQuestion className="size-4" aria-hidden />}
              title={t("inboxQuestions")}
              count={open.length}
              testId="inbox-questions"
            >
              {open.map((q) => {
                const run = runById.get(q.runId);
                const conv = q.conversationId ?? run?.conversationId;
                return (
                  <FactoryQuestionCard
                    key={q.id}
                    question={q}
                    heading={
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                        <span className="wrap-anywhere">{ticketLabel(q)}</span>
                        {conv && (
                          <Link
                            to={conversationPath(q.project, conv)}
                            className="underline underline-offset-2"
                          >
                            {t("inboxOpenConversation")}
                          </Link>
                        )}
                      </div>
                    }
                  />
                );
              })}
            </Section>
          )}
          {decisions.length > 0 && (
            <Section
              icon={<Gavel className="size-4" aria-hidden />}
              title={t("inboxDecisions")}
              count={decisions.length}
              testId="inbox-decisions"
            >
              {decisions.map((r) => (
                <RunRow
                  key={r.id}
                  run={r}
                  action={
                    r.conversationId && (
                      <Link
                        to={conversationPath(r.project, r.conversationId)}
                        className="shrink-0 rounded-lg border border-control px-3 py-2 text-sm hover:bg-interactive-hover"
                        data-testid={`inbox-decide-${r.id}`}
                      >
                        {t("inboxDecide")}
                      </Link>
                    )
                  }
                />
              ))}
            </Section>
          )}
          {failed.length > 0 && (
            <Section
              icon={<AlertTriangle className="size-4" aria-hidden />}
              title={t("inboxFailed")}
              count={failed.length}
              testId="inbox-failed"
            >
              {failed.map((r) => (
                <FailedRow key={r.id} run={r} />
              ))}
            </Section>
          )}
        </div>
      )}
    </FactoryShell>
  );
}
