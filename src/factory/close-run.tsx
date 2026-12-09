/**
 * Close a run by hand (orchestrator POST /runs/:id/close): an open or failed run is
 * cancelled, its agent stopped and its trigger label removed, so the factory lets the
 * ticket go; the GitHub issue is closed too on demand. It can still be resumed.
 */
import React from "react";
import { displaySuccessToast } from "#/utils/custom-toast-handlers";
import { reportFactoryError, useCloseRun, type FactoryRun } from "./api";
import { useRunSubject } from "./describe";
import { useFactoryT } from "./i18n";
import { Field, textareaClassName, useConfirm } from "./ui";

interface Choice {
  closeIssue: boolean;
  comment: string;
}

function CloseForm({
  canCloseIssue,
  onChange,
}: {
  canCloseIssue: boolean;
  onChange: (c: Choice) => void;
}) {
  const t = useFactoryT();
  const [closeIssue, setCloseIssue] = React.useState(false);
  const [comment, setComment] = React.useState("");
  React.useEffect(() => {
    onChange({ closeIssue, comment });
  }, [closeIssue, comment, onChange]);
  return (
    <div className="flex flex-col gap-3 text-left text-sm">
      <p className="text-muted">{t("closeHint")}</p>
      {canCloseIssue && (
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={closeIssue}
            onChange={(e) => setCloseIssue(e.target.checked)}
            data-testid="close-issue"
          />
          {t("closeIssue")}
        </label>
      )}
      <Field label={t("closeComment")}>
        <textarea
          className={textareaClassName}
          rows={2}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          data-testid="close-comment"
        />
      </Field>
    </div>
  );
}

/** A run still followed by the factory (open, or failed and kept on the board). */
export function canCloseRun(run: Pick<FactoryRun, "state">) {
  return run.state !== "COMPLETED" && run.state !== "CANCELLED";
}

export function useClose(run: FactoryRun) {
  const t = useFactoryT();
  const close = useCloseRun();
  const subject = useRunSubject()(run);
  const { ask, modal } = useConfirm();
  const choice = React.useRef<Choice>({ closeIssue: false, comment: "" });
  const onChange = React.useCallback((c: Choice) => {
    choice.current = c;
  }, []);
  const canCloseIssue = run.kind !== "scheduled" && run.issue !== null;
  const open = () => {
    choice.current = { closeIssue: false, comment: "" };
    ask(
      t("closeTitle", { subject }),
      () => {
        const { closeIssue, comment } = choice.current;
        close.mutate(
          { runId: run.id, closeIssue, comment },
          {
            onSuccess: () => displaySuccessToast(t("closed", { subject })),
            onError: reportFactoryError,
          },
        );
      },
      {
        confirmText: t("closeConfirm"),
        body: <CloseForm canCloseIssue={canCloseIssue} onChange={onChange} />,
      },
    );
  };
  return {
    canClose: canCloseRun(run),
    open,
    modal,
    closing: close.isPending,
  };
}
