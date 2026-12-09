/**
 * The one decision UI (Ticket tab and dashboard): files of the human node, comment,
 * one button per outcome, through the orchestrator API (it posts "/decide" where the
 * engine reads decisions). Approvals and rejections are confirmed in the Canvas modal.
 */
import React from "react";
import { FileCode, FileText, Image as ImageIcon, X } from "lucide-react";
import { ModalBackdrop } from "#/components/shared/modals/modal-backdrop";
import { displaySuccessToast } from "#/utils/custom-toast-handlers";
import { cn } from "#/utils/utils";
import {
  reportFactoryError,
  useDecide,
  useReview,
  type ReviewData,
} from "./api";
import { useFactoryT } from "./i18n";
import { Button, StateMessage, textareaClassName, useConfirm } from "./ui";
import { isVisual, reviewKind, ReviewFileView } from "./review-file-view";
import { ReviewTriage } from "./review-triage";

type Outcome = ReviewData["node"]["outcomes"][number];

const VARIANT: Record<string, "primary" | "secondary" | "danger"> = {
  approve: "primary",
  changes: "secondary",
  reject: "danger",
  other: "secondary",
};

export function needsConfirmation(o: Pick<Outcome, "kind">): boolean {
  return o.kind === "approve" || o.kind === "reject";
}

export function DecisionPanel({
  runId,
  onDecided,
  onOpenFile,
}: {
  runId: number;
  onDecided?: () => void;
  /**
   * Inside a conversation: open a review file in Canvas' file viewer instead (mockups,
   * HTML and images, are still shown here: the viewer would show their source).
   */
  onOpenFile?: (path: string) => void;
}) {
  const t = useFactoryT();
  const { data, error, isLoading } = useReview(runId);
  const decide = useDecide();
  const { ask, modal } = useConfirm();
  const [fileIdx, setFileIdx] = React.useState(0);
  const [comment, setComment] = React.useState("");

  if (isLoading) return <StateMessage kind="loading" />;
  if (error || !data)
    return (
      <StateMessage kind="error">
        {(error as Error | null)?.message}
      </StateMessage>
    );

  const send = (o: Outcome, text = comment.trim()) => {
    if (o.requireComment && !text) {
      reportFactoryError(t("commentRequired", { label: o.label }));
      return;
    }
    const go = () =>
      decide.mutate(
        { runId, outcome: o.id, comment: text },
        {
          onSuccess: () => {
            displaySuccessToast(t("decisionSent", { label: o.label }));
            setComment("");
            onDecided?.();
          },
          onError: reportFactoryError,
        },
      );
    if (needsConfirmation(o))
      ask(t("decideConfirm", { label: o.label, what: data.node.what }), go, {
        confirmText: o.label,
      });
    else go();
  };

  const file = data.files[fileIdx];
  const shownHere = (f: (typeof data.files)[number]) =>
    !onOpenFile || isVisual(f);
  return (
    <div className="flex min-h-0 flex-col gap-3" data-testid="factory-decision">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-base font-medium text-content">
          {data.node.title}
        </h3>
        <p className="text-sm text-muted">
          {t("decisionWaiting", { what: data.node.what })}
        </p>
        {data.node.instructions && (
          <p className="whitespace-pre-wrap text-sm text-muted">
            {data.node.instructions}
          </p>
        )}
      </div>
      {data.findings ? (
        <ReviewTriage
          findings={data.findings}
          outcomes={data.node.outcomes}
          sending={decide.isPending}
          onSend={(o, text) => send(o, text)}
        />
      ) : data.files.length > 0 ? (
        <>
          <div
            className="flex flex-wrap gap-1"
            role="tablist"
            aria-label={t("approvedFiles")}
          >
            {data.files.map((f, i) => {
              const kind = reviewKind(f);
              const Icon =
                kind === "image"
                  ? ImageIcon
                  : kind === "html"
                    ? FileCode
                    : FileText;
              return (
                <button
                  key={f.path}
                  type="button"
                  role="tab"
                  aria-selected={i === fileIdx && shownHere(f)}
                  onClick={() =>
                    shownHere(f) ? setFileIdx(i) : onOpenFile?.(f.path)
                  }
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 font-mono text-xs",
                    i === fileIdx && shownHere(f)
                      ? "bg-surface-raised text-content"
                      : "text-muted hover:text-content",
                  )}
                >
                  <Icon className="size-3" aria-hidden />
                  {f.path}
                  {f.mockup && (
                    <span className="rounded bg-surface-raised px-1 font-sans text-3xs text-muted">
                      {t("mockup")}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {file && shownHere(file) && (
            <div
              className="min-h-40 overflow-y-auto rounded-lg border border-border bg-canvas-base p-3 text-sm"
              data-testid="review-file"
            >
              <ReviewFileView file={file} />
            </div>
          )}
        </>
      ) : (
        <p className="text-sm text-muted">{t("noReviewFiles")}</p>
      )}
      {!data.findings && (
        <DecisionComment
          comment={comment}
          setComment={setComment}
          outcomes={data.node.outcomes}
          disabled={decide.isPending}
          onPick={(o) => send(o)}
        />
      )}
      {modal}
    </div>
  );
}

function DecisionComment({
  comment,
  setComment,
  outcomes,
  disabled,
  onPick,
}: {
  comment: string;
  setComment: (c: string) => void;
  outcomes: Outcome[];
  disabled: boolean;
  onPick: (o: Outcome) => void;
}) {
  const t = useFactoryT();
  return (
    <>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm text-content">{t("comment")}</span>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={3}
          className={textareaClassName}
          data-testid="review-comment"
        />
      </label>
      <div className="flex flex-wrap justify-end gap-2">
        {outcomes.map((o) => (
          <Button
            key={o.id}
            type="button"
            variant={VARIANT[o.kind] ?? "secondary"}
            isDisabled={disabled || (o.requireComment && !comment.trim())}
            onClick={() => onPick(o)}
            testId={`review-outcome-${o.id}`}
          >
            {o.label}
          </Button>
        ))}
      </div>
    </>
  );
}

/** The decision panel in a modal (dashboard, tickets). */
export function DecisionModal({
  runId,
  onClose,
}: {
  runId: number;
  onClose: () => void;
}) {
  const t = useFactoryT();
  return (
    <ModalBackdrop onClose={onClose} aria-label={t("decisionTitle")}>
      <div
        className="flex max-h-[85vh] w-[min(56rem,92vw)] flex-col gap-3 overflow-y-auto rounded-xl border border-border bg-base-secondary p-4"
        data-testid="review-panel"
      >
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            aria-label={t("cancel")}
            className="cursor-pointer text-muted hover:text-content"
          >
            <X className="size-4" />
          </button>
        </div>
        <DecisionPanel runId={runId} onDecided={onClose} />
      </div>
    </ModalBackdrop>
  );
}
