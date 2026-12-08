import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { FactoryQuestion } from "#/factory/api";
import {
  QuestionCardView,
  draftComplete,
  toAnswer,
} from "#/factory/questions/question-card";

const question: FactoryQuestion = {
  id: 3,
  runId: 15,
  project: "autoriz",
  conversationId: "c1",
  context: "La spec ne dit pas où ranger les pièces jointes.",
  questions: [
    {
      header: "Stockage",
      question: "Où ranger les pièces jointes ?",
      options: [
        { label: "S3", description: "bucket du projet" },
        { label: "Base", description: "colonne bytea" },
      ],
      multiSelect: false,
      recommended: "S3",
    },
    {
      header: "Formats",
      question: "Quels formats ?",
      options: [
        { label: "PDF", description: "" },
        { label: "Images", description: "" },
      ],
      multiSelect: true,
    },
  ],
  status: "open",
  answers: null,
  comment: null,
  answeredBy: null,
  askedAt: "2026-12-08T08:00:00Z",
  answeredAt: null,
  delivered: false,
  deliveryError: null,
};

const options = (i: number) =>
  screen.getAllByTestId(`factory-question-${i}-option`);

describe("QuestionCardView", () => {
  it("shows the context, the recommendation, and sends once every question is answered", async () => {
    const onSend = vi.fn();
    render(
      <QuestionCardView
        question={question}
        sending={false}
        sent={false}
        onSend={onSend}
      />,
    );
    expect(screen.getByTestId("factory-question-card")).toHaveTextContent(
      "pièces jointes",
    );
    expect(options(0)[0]).toHaveTextContent(/Recommand|Recommended/);
    const send = screen.getByTestId("factory-question-send");
    expect(send).toBeDisabled();
    await userEvent.click(options(0)[1]!);
    expect(send).toBeDisabled(); // second question still unanswered
    await userEvent.click(options(1)[0]!);
    await userEvent.click(options(1)[1]!);
    await userEvent.type(
      screen.getByTestId("factory-question-1-other"),
      "DOCX",
    );
    await userEvent.type(screen.getByTestId("factory-question-comment"), "go");
    await userEvent.click(send);
    expect(onSend).toHaveBeenCalledWith(
      [{ choices: ["Base"] }, { choices: ["PDF", "Images"], other: "DOCX" }],
      "go",
    );
  });

  it("a single-choice question takes one option or a free answer, not both", async () => {
    render(
      <QuestionCardView
        question={question}
        sending={false}
        sent={false}
        onSend={vi.fn()}
      />,
    );
    await userEvent.click(options(0)[0]!);
    expect(options(0)[0]).toHaveAttribute("aria-checked", "true");
    await userEvent.click(options(0)[1]!);
    expect(options(0)[0]).toHaveAttribute("aria-checked", "false");
    await userEvent.type(
      screen.getByTestId("factory-question-0-other"),
      "disque",
    );
    expect(options(0)[1]).toHaveAttribute("aria-checked", "false");
  });

  it("shrinks to a line once sent", () => {
    render(
      <QuestionCardView
        question={question}
        sending={false}
        sent
        onSend={vi.fn()}
      />,
    );
    expect(screen.getByTestId("factory-question-sent")).toHaveTextContent("Q3");
  });
});

describe("drafts", () => {
  it("completeness and answers", () => {
    expect(draftComplete({ choices: [], other: " " }, false)).toBe(false);
    expect(draftComplete({ choices: ["S3"], other: "" }, false)).toBe(true);
    expect(draftComplete({ choices: ["S3"], other: "x" }, false)).toBe(false);
    expect(draftComplete({ choices: [], other: "x" }, true)).toBe(true);
    expect(toAnswer({ choices: ["S3"], other: "  " })).toEqual({
      choices: ["S3"],
    });
  });
});
