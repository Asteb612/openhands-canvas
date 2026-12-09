import { render as rtlRender, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DecisionPanel } from "#/factory/decision-panel";
import { composeTriage } from "#/factory/review-triage";
import type { ReviewFinding } from "#/factory/api";

const render = (ui: React.ReactElement) =>
  rtlRender(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      {ui}
    </QueryClientProvider>,
  );

const outcomes = [
  {
    id: "apply",
    label: "Envoyer les constats retenus",
    kind: "changes",
    requireComment: true,
  },
  { id: "skip", label: "Tout ignorer", kind: "other", requireComment: false },
];

const items: ReviewFinding[] = [
  {
    id: 1,
    severity: "important",
    category: "security",
    file: "repo/src/api.ts",
    line: 12,
    summary: "SQL concaténé",
    fix: "requête paramétrée",
  },
  { id: 2, severity: "nit", category: "tests", summary: "nom de test vague" },
];

describe("composeTriage", () => {
  it("defaults: important applied, nits ignored and listed so the reviewer drops them", () => {
    const r = composeTriage(items, {}, outcomes)!;
    expect(r.outcome.id).toBe("apply");
    expect(r.kept).toBe(1);
    expect(r.comment).toBe(
      [
        "Tri de la revue de code par le propriétaire. À corriger :",
        "1. [important · security] repo/src/api.ts:12 — SQL concaténé",
        "   Correctif proposé : requête paramétrée",
        "",
        "Ignorés par le propriétaire (ne pas traiter) :",
        "- 2. [nit · tests] — nom de test vague",
      ].join("\n"),
    );
  });

  it("a rewritten finding carries the owner's instruction; all ignored takes the other outcome", () => {
    const edited = composeTriage(
      items,
      {
        1: { action: "ignore", text: "" },
        2: { action: "edit", text: "renommer en « rejette une date passée »" },
      },
      outcomes,
      "merci",
    )!;
    expect(edited.outcome.id).toBe("apply");
    expect(edited.comment).toContain(
      "2. [nit · tests] — nom de test vague\n   Consigne du propriétaire : renommer en « rejette une date passée »",
    );
    expect(edited.comment).toContain("- 1. [important · security]");
    expect(edited.comment.endsWith("\n\nmerci")).toBe(true);
    const none = composeTriage(
      items,
      { 1: { action: "ignore", text: "" } },
      outcomes,
    )!;
    expect(none.outcome.id).toBe("skip");
    expect(none.kept).toBe(0);
  });
});

describe("decision panel of a review triage", () => {
  let posted: unknown[] = [];
  beforeEach(() => {
    posted = [];
    vi.spyOn(globalThis, "fetch").mockImplementation((async (
      url: string,
      init?: RequestInit,
    ) => {
      if (init?.method === "POST") {
        posted.push({ url, body: JSON.parse(String(init.body)) });
        return new Response(JSON.stringify({ ok: true, via: "canvas" }));
      }
      return new Response(
        JSON.stringify({
          run: {
            id: 20,
            project: "autoriz",
            issue: 1044,
            title: "T",
            prNumber: null,
            conversationId: "c",
            workflow: "speckit-full",
          },
          node: {
            id: "review_triage",
            label: "Tri de la revue",
            title: "Tri de la revue de code",
            what: "les constats de la revue de code",
            instructions: "",
            outcomes,
          },
          files: [],
          findings: { node: "critic", summary: "Une faille.", items },
        }),
      );
    }) as typeof fetch);
  });
  afterEach(() => vi.restoreAllMocks());

  it("shows one card per finding and sends the kept ones in one decision", async () => {
    render(<DecisionPanel runId={20} />);
    expect(await screen.findByTestId("triage-finding-1")).toHaveTextContent(
      "SQL concaténé",
    );
    expect(screen.queryByTestId("review-comment")).toBeNull();
    expect(screen.getByTestId("triage-send")).toHaveTextContent("1");
    await userEvent.click(screen.getByTestId("triage-edit-2"));
    expect(screen.getByTestId("triage-send")).toBeDisabled(); // instruction missing
    await userEvent.type(screen.getByTestId("triage-text-2"), "renommer");
    expect(screen.getByTestId("triage-send")).toHaveTextContent("2");
    await userEvent.click(screen.getByTestId("triage-send"));
    await waitFor(() => expect(posted).toHaveLength(1));
    const sent = posted[0] as {
      url: string;
      body: { outcome: string; comment: string };
    };
    expect(sent.url).toMatch(/\/runs\/20\/decide$/);
    expect(sent.body.outcome).toBe("apply");
    expect(sent.body.comment).toContain("Consigne du propriétaire : renommer");
  });

  it("ignoring everything goes on without sending anything to the agent", async () => {
    render(<DecisionPanel runId={20} />);
    await userEvent.click(await screen.findByTestId("triage-ignore-1"));
    expect(screen.getByTestId("triage-send")).toHaveTextContent(
      /Ignore all|Tout ignorer/,
    );
    await userEvent.click(screen.getByTestId("triage-send"));
    await waitFor(() => expect(posted).toHaveLength(1));
    expect((posted[0] as { body: { outcome: string } }).body.outcome).toBe(
      "skip",
    );
  });
});
