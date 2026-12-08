/**
 * An agent's `factory_ask` questions as a card (like Claude Code's AskUserQuestion):
 * per question, its options (one, or several with multiSelect), the agent's
 * recommendation, and a free answer always offered. Sent to the orchestrator
 * (POST /questions/:id/answer), which passes the answer on to the ticket conversation.
 * Shown above the composer of the ticket conversation and in the inbox.
 */
import React from "react";
import { Check, MessageCircleQuestion } from "lucide-react";
import { formControlMultilineFieldClassName } from "#/utils/form-control-classes";
import { cn } from "#/utils/utils";
import { useOptionalConversationId } from "#/hooks/use-conversation-id";
import {
  reportFactoryError,
  useAnswerQuestion,
  useQuestions,
  type FactoryQuestion,
  type QuestionAnswer,
} from "../api";
import { useFactoryT } from "../i18n";
import { useConversationRun } from "../run-status";
import { Button } from "../ui";

interface Draft {
  choices: string[];
  other: string;
}

/** Whether a draft answers its question (one choice or a free answer; several with multiSelect). */
export function draftComplete(d: Draft, multi: boolean): boolean {
  const other = d.other.trim();
  if (multi) return d.choices.length > 0 || !!other;
  return (d.choices.length === 1 && !other) || (!d.choices.length && !!other);
}

export function toAnswer(d: Draft): QuestionAnswer {
  const other = d.other.trim();
  return other ? { choices: d.choices, other } : { choices: d.choices };
}

export function QuestionCardView({
  question,
  sending,
  sent,
  onSend,
  heading,
}: {
  question: FactoryQuestion;
  sending: boolean;
  /** Answer recorded: the card shrinks to a line. */
  sent: boolean;
  onSend: (answers: QuestionAnswer[], comment: string) => void;
  /** Optional line above the questions (the inbox shows the ticket). */
  heading?: React.ReactNode;
}) {
  const t = useFactoryT();
  const titleId = React.useId();
  const [drafts, setDrafts] = React.useState<Draft[]>(() =>
    question.questions.map(() => ({ choices: [], other: "" })),
  );
  const [comment, setComment] = React.useState("");

  if (sent)
    return (
      <section
        className="mx-auto my-3 flex w-full max-w-3xl items-center gap-2 rounded-xl border border-border bg-surface p-3 text-sm text-muted"
        data-testid="factory-question-sent"
      >
        <Check className="size-4 text-success" aria-hidden />
        {t("questionSent", { id: question.id })}
      </section>
    );

  const set = (i: number, d: Draft) =>
    setDrafts((all) => all.map((x, j) => (j === i ? d : x)));
  const pick = (i: number, label: string) => {
    const q = question.questions[i]!;
    const d = drafts[i]!;
    if (q.multiSelect)
      set(i, {
        ...d,
        choices: d.choices.includes(label)
          ? d.choices.filter((c) => c !== label)
          : [...d.choices, label],
      });
    else set(i, { choices: d.choices[0] === label ? [] : [label], other: "" });
  };
  const ready = question.questions.every((q, i) =>
    draftComplete(drafts[i]!, q.multiSelect),
  );

  return (
    <section
      aria-labelledby={titleId}
      className="mx-auto my-3 flex w-full max-w-3xl min-w-0 flex-col gap-4 rounded-xl border border-warning bg-surface p-4 text-sm text-contrast"
      data-testid="factory-question-card"
    >
      {heading}
      <div className="flex items-start gap-2">
        <MessageCircleQuestion
          className="mt-0.5 size-4 shrink-0 text-warning"
          aria-hidden
        />
        <div className="min-w-0 flex-1">
          <h3 id={titleId} className="font-medium">
            {t("questionTitle", { id: question.id })}
          </h3>
          {question.context && (
            <p className="mt-1 text-muted wrap-anywhere">{question.context}</p>
          )}
        </div>
      </div>
      <fieldset disabled={sending} className="flex min-w-0 flex-col gap-4">
        {question.questions.map((q, i) => {
          const d = drafts[i]!;
          return (
            <div
              key={i}
              className="flex min-w-0 flex-col gap-2"
              role="group"
              aria-label={q.header}
              data-testid={`factory-question-${i}`}
            >
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="rounded bg-interactive-hover px-1.5 py-0.5 text-xs text-muted">
                  {q.header}
                </span>
                <span className="font-medium wrap-anywhere">{q.question}</span>
                {q.multiSelect && (
                  <span className="text-xs text-muted">
                    {t("questionMulti")}
                  </span>
                )}
              </div>
              {q.options.map((o) => {
                const on = d.choices.includes(o.label);
                return (
                  <button
                    key={o.label}
                    type="button"
                    role={q.multiSelect ? "checkbox" : "radio"}
                    aria-checked={on}
                    onClick={() => pick(i, o.label)}
                    className={cn(
                      "min-w-0 cursor-pointer rounded-lg border p-3 text-start hover:bg-interactive-hover disabled:cursor-wait disabled:opacity-60",
                      on
                        ? "border-primary bg-interactive-hover"
                        : "border-control",
                    )}
                    data-testid={`factory-question-${i}-option`}
                  >
                    <span className="font-medium">{o.label}</span>
                    {q.recommended === o.label && (
                      <span className="ml-2 rounded border border-success px-1.5 py-0.5 text-xs text-success">
                        {t("questionRecommended")}
                      </span>
                    )}
                    {o.description && (
                      <span className="mt-1 block text-muted">
                        {o.description}
                      </span>
                    )}
                  </button>
                );
              })}
              <input
                type="text"
                value={d.other}
                placeholder={t("questionOther")}
                aria-label={`${q.header} : ${t("questionOther")}`}
                onChange={(e) =>
                  set(i, {
                    choices: q.multiSelect || !e.target.value ? d.choices : [],
                    other: e.target.value,
                  })
                }
                className="min-w-0 rounded-lg border border-control bg-transparent px-3 py-2"
                data-testid={`factory-question-${i}-other`}
              />
            </div>
          );
        })}
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${titleId}-c`} className="text-muted">
            {t("decisionComment")}
          </label>
          <textarea
            id={`${titleId}-c`}
            rows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className={formControlMultilineFieldClassName}
            data-testid="factory-question-comment"
          />
        </div>
        <div className="self-end">
          <Button
            type="button"
            variant="primary"
            isDisabled={!ready || sending}
            onClick={() => onSend(drafts.map(toAnswer), comment.trim())}
            testId="factory-question-send"
          >
            {t("questionSend")}
          </Button>
        </div>
      </fieldset>
    </section>
  );
}

/** One question with its answer mutation. */
export function FactoryQuestionCard({
  question,
  heading,
}: {
  question: FactoryQuestion;
  heading?: React.ReactNode;
}) {
  const answer = useAnswerQuestion();
  const [sent, setSent] = React.useState(false);
  return (
    <QuestionCardView
      question={question}
      heading={heading}
      sending={answer.isPending}
      sent={sent}
      onSend={(answers, comment) =>
        answer.mutate(
          { id: question.id, answers, comment },
          { onSuccess: () => setSent(true), onError: reportFactoryError },
        )
      }
    />
  );
}

/** The open questions of the current ticket conversation, above the composer. */
export function FactoryQuestionCards() {
  const { conversationId } = useOptionalConversationId();
  const run = useConversationRun(conversationId ?? undefined);
  const { data } = useQuestions(run?.project);
  const mine = data?.filter((q) => q.runId === run?.id) ?? [];
  if (!run || !mine.length) return null;
  return (
    <>
      {mine.map((q) => (
        <FactoryQuestionCard key={q.id} question={q} />
      ))}
    </>
  );
}
