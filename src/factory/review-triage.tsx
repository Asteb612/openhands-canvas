/**
 * Triage of the code review (human node whose findingsFrom names a review node): one card
 * per finding, applied, ignored or rewritten by the owner; the chosen ones go back to the
 * agent as ONE message through the node's "changes" outcome, or the run moves on through
 * its "other" outcome when every finding is ignored. Ticket tab, dashboard and chat.
 */
import React from "react";
import { formControlMultilineFieldClassName } from "#/utils/form-control-classes";
import { cn } from "#/utils/utils";
import type { ReviewData, ReviewFinding } from "./api";
import { useFactoryT } from "./i18n";
import { Button, Pill } from "./ui";

export type TriageAction = "apply" | "ignore" | "edit";
export interface TriageChoice {
  action: TriageAction;
  text: string;
}

type Outcome = ReviewData["node"]["outcomes"][number];

/** Default: important findings applied, nits ignored. */
export function defaultChoice(
  f: Pick<ReviewFinding, "severity">,
): TriageChoice {
  return { action: f.severity === "important" ? "apply" : "ignore", text: "" };
}

function where(f: ReviewFinding): string {
  return f.file ? ` ${f.file}${f.line ? `:${f.line}` : ""}` : "";
}

function head(f: ReviewFinding): string {
  return `${f.id}. [${f.severity}${f.category ? ` · ${f.category}` : ""}]${where(f)} — ${f.summary}`;
}

/**
 * The decision for the engine: the "changes" outcome with the kept findings (and the
 * ignored ones, so the reviewer does not raise them again), or the "other" outcome when
 * none is kept. Null when the node lacks the needed outcome.
 */
export function composeTriage(
  items: ReviewFinding[],
  choices: Record<number, TriageChoice>,
  outcomes: Outcome[],
  note = "",
): { outcome: Outcome; comment: string; kept: number } | null {
  const pick = (f: ReviewFinding) => choices[f.id] ?? defaultChoice(f);
  const kept = items.filter((f) => {
    const c = pick(f);
    return c.action === "apply" || (c.action === "edit" && c.text.trim());
  });
  const ignored = items.filter((f) => !kept.includes(f));
  const lines: string[] = [];
  if (kept.length) {
    lines.push("Tri de la revue de code par le propriétaire. À corriger :");
    for (const f of kept) {
      const c = pick(f);
      lines.push(head(f));
      if (c.action === "edit")
        lines.push(`   Consigne du propriétaire : ${c.text.trim()}`);
      else if (f.fix) lines.push(`   Correctif proposé : ${f.fix}`);
    }
  }
  if (ignored.length) {
    if (lines.length) lines.push("");
    lines.push("Ignorés par le propriétaire (ne pas traiter) :");
    for (const f of ignored) lines.push(`- ${head(f)}`);
  }
  if (note.trim()) lines.push("", note.trim());
  const outcome = kept.length
    ? outcomes.find((o) => o.kind === "changes")
    : (outcomes.find((o) => o.kind === "other") ??
      outcomes.find((o) => o.kind === "approve"));
  if (!outcome) return null;
  return { outcome, comment: lines.join("\n"), kept: kept.length };
}

const ACTIONS: TriageAction[] = ["apply", "ignore", "edit"];

function FindingCard({
  finding,
  choice,
  onChange,
}: {
  finding: ReviewFinding;
  choice: TriageChoice;
  onChange: (c: TriageChoice) => void;
}) {
  const t = useFactoryT();
  const label: Record<TriageAction, string> = {
    apply: t("triageApply"),
    ignore: t("triageIgnore"),
    edit: t("triageEdit"),
  };
  return (
    <li
      className={cn(
        "flex flex-col gap-2 rounded-lg border p-3 text-sm",
        choice.action === "ignore"
          ? "border-border opacity-70"
          : "border-control",
      )}
      data-testid={`triage-finding-${finding.id}`}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-medium">{finding.id}.</span>
        <Pill tone={finding.severity === "important" ? "danger" : "neutral"}>
          {finding.severity === "important"
            ? t("triageImportant")
            : t("triageNit")}
        </Pill>
        {finding.category && (
          <span className="text-xs text-muted">{finding.category}</span>
        )}
        {finding.file && (
          <span className="min-w-0 font-mono text-xs text-muted wrap-anywhere">
            {where(finding).trim()}
          </span>
        )}
      </div>
      <p className="whitespace-pre-wrap wrap-anywhere">{finding.summary}</p>
      {finding.fix && (
        <p className="whitespace-pre-wrap text-muted wrap-anywhere">
          {t("triageProposal")} {finding.fix}
        </p>
      )}
      <div className="flex flex-wrap gap-1.5" role="radiogroup">
        {ACTIONS.map((a) => (
          <button
            key={a}
            type="button"
            role="radio"
            aria-checked={choice.action === a}
            onClick={() => onChange({ ...choice, action: a })}
            className={cn(
              "cursor-pointer rounded-md border px-2.5 py-1 text-xs hover:bg-interactive-hover",
              choice.action === a
                ? "border-primary bg-interactive-hover text-content"
                : "border-control text-muted",
            )}
            data-testid={`triage-${a}-${finding.id}`}
          >
            {label[a]}
          </button>
        ))}
      </div>
      {choice.action === "edit" && (
        <textarea
          value={choice.text}
          onChange={(e) => onChange({ ...choice, text: e.target.value })}
          rows={2}
          placeholder={t("triageEditPlaceholder")}
          aria-label={t("triageEdit")}
          className={formControlMultilineFieldClassName}
          data-testid={`triage-text-${finding.id}`}
        />
      )}
    </li>
  );
}

export function ReviewTriage({
  findings,
  outcomes,
  sending,
  onSend,
}: {
  findings: NonNullable<ReviewData["findings"]>;
  outcomes: Outcome[];
  sending: boolean;
  onSend: (outcome: Outcome, comment: string) => void;
}) {
  const t = useFactoryT();
  const [choices, setChoices] = React.useState<Record<number, TriageChoice>>(
    {},
  );
  const [note, setNote] = React.useState("");
  const decision = composeTriage(findings.items, choices, outcomes, note);
  const missingEdit = findings.items.some((f) => {
    const c = choices[f.id];
    return c?.action === "edit" && !c.text.trim();
  });
  return (
    <div className="flex flex-col gap-3" data-testid="review-triage">
      {findings.summary && (
        <p className="whitespace-pre-wrap text-sm text-muted">
          {findings.summary}
        </p>
      )}
      <ul className="flex flex-col gap-2">
        {findings.items.map((f) => (
          <FindingCard
            key={f.id}
            finding={f}
            choice={choices[f.id] ?? defaultChoice(f)}
            onChange={(c) => setChoices((prev) => ({ ...prev, [f.id]: c }))}
          />
        ))}
      </ul>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm text-content">{t("triageNote")}</span>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          className={formControlMultilineFieldClassName}
          data-testid="triage-note"
        />
      </label>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {missingEdit && (
          <span className="text-xs text-muted">{t("triageEditMissing")}</span>
        )}
        <Button
          type="button"
          variant={decision?.kept ? "primary" : "secondary"}
          isDisabled={sending || !decision || missingEdit}
          onClick={() => decision && onSend(decision.outcome, decision.comment)}
          testId="triage-send"
        >
          {decision?.kept
            ? t("triageSend", { n: decision.kept })
            : t("triageSkip")}
        </Button>
      </div>
    </div>
  );
}
