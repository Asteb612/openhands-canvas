import { render as rtlRender, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DecisionPanel } from "#/factory/decision-panel";
import { imageSrc, mockupSrcDoc, reviewKind } from "#/factory/review-file-view";
import type { ReviewFile } from "#/factory/api";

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

const PNG_B64 = "iVBORw0KGgo=";
const SVG_B64 = btoa('<svg xmlns="http://www.w3.org/2000/svg"/>');
const HTML = "<!doctype html><h1>Liste des dossiers</h1><script>1</script>";

const files: ReviewFile[] = [
  {
    path: "specs/plan.md",
    content: "# Plan",
    truncated: false,
    kind: "markdown",
    encoding: "utf8",
  },
  {
    path: "specs/mockups/01-liste.html",
    content: HTML,
    truncated: false,
    kind: "html",
    encoding: "utf8",
    mockup: true,
  },
  {
    path: "specs/mockups/02-liste.png",
    content: PNG_B64,
    truncated: false,
    kind: "image",
    encoding: "base64",
    mime: "image/png",
    mockup: true,
  },
  {
    path: "specs/mockups/03-icone.svg",
    content: SVG_B64,
    truncated: false,
    kind: "image",
    encoding: "base64",
    mime: "image/svg+xml",
    mockup: true,
  },
  {
    path: "specs/mockups/zz-huge.png",
    content: null,
    truncated: true,
    kind: "image",
    encoding: "base64",
    mime: "image/png",
    mockup: true,
  },
];

beforeEach(() => {
  vi.spyOn(globalThis, "fetch").mockImplementation(
    vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            run: {
              id: 13,
              project: "autoriz",
              issue: 600,
              title: "Liste",
              prNumber: null,
              conversationId: "conv-1",
              workflow: "speckit-full",
            },
            node: {
              id: "plan_review",
              label: "Validation du plan",
              title: "Plan et tâches à valider",
              what: "le plan et les tâches",
              instructions: "",
              outcomes: [
                {
                  id: "approve",
                  label: "Valider",
                  kind: "approve",
                  requireComment: false,
                },
              ],
            },
            files,
          }),
          { status: 200 },
        ),
    ) as typeof fetch,
  );
});
afterEach(() => vi.restoreAllMocks());

const tab = (name: RegExp) => screen.getByRole("tab", { name });

describe("decision panel mockups", () => {
  it("renders an HTML mockup in an iframe sandboxed with allow-scripts only", async () => {
    render(<DecisionPanel runId={13} />);
    await userEvent.click(
      await screen.findByRole("tab", { name: /01-liste\.html/ }),
    );
    const frame = screen.getByTestId("review-mockup-frame");
    expect(frame.tagName).toBe("IFRAME");
    expect(frame.getAttribute("sandbox")).toBe("allow-scripts");
    expect(frame.getAttribute("srcdoc")).toContain("Liste des dossiers");
    expect(frame.getAttribute("srcdoc")).toContain("default-src 'none'");
    expect(frame.getAttribute("src")).toBeNull();
    // Mockups are tagged as such.
    expect(tab(/01-liste\.html/)).toHaveTextContent("mockup");
  });

  it("renders PNG and SVG mockups as <img> data URLs, never inline SVG", async () => {
    render(<DecisionPanel runId={13} />);
    await userEvent.click(
      await screen.findByRole("tab", { name: /02-liste\.png/ }),
    );
    expect(screen.getByTestId("review-image")).toHaveAttribute(
      "src",
      `data:image/png;base64,${PNG_B64}`,
    );
    await userEvent.click(tab(/03-icone\.svg/));
    const img = screen.getByTestId("review-image");
    expect(img.tagName).toBe("IMG");
    expect(img).toHaveAttribute("src", `data:image/svg+xml;base64,${SVG_B64}`);
    expect(screen.getByTestId("review-file").querySelector("svg")).toBeNull();
  });

  it("says when a mockup is too large to be sent", async () => {
    render(<DecisionPanel runId={13} />);
    await userEvent.click(
      await screen.findByRole("tab", { name: /zz-huge\.png/ }),
    );
    expect(screen.getByTestId("review-file")).toHaveTextContent(/2 MB/);
    expect(screen.queryByTestId("review-image")).toBeNull();
  });

  it("inside a conversation, markdown opens in Canvas' viewer but mockups show here", async () => {
    const onOpenFile = vi.fn();
    render(<DecisionPanel runId={13} onOpenFile={onOpenFile} />);
    await userEvent.click(await screen.findByRole("tab", { name: /plan\.md/ }));
    expect(onOpenFile).toHaveBeenCalledWith("specs/plan.md");
    expect(screen.queryByTestId("review-file")).toBeNull();
    await userEvent.click(tab(/01-liste\.html/));
    expect(onOpenFile).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("review-mockup-frame")).toHaveAttribute(
      "sandbox",
      "allow-scripts",
    );
  });
});

describe("review file helpers", () => {
  it("guesses the kind from the extension for older orchestrators", () => {
    expect(reviewKind({ path: "a/b.HTM" })).toBe("html");
    expect(reviewKind({ path: "x.jpeg" })).toBe("image");
    expect(reviewKind({ path: "x.md" })).toBe("markdown");
    expect(reviewKind({ path: "x.ts" })).toBe("text");
    expect(reviewKind({ path: "x.png", kind: "text" })).toBe("text");
  });

  it("only builds data URLs for base64 images of known types", () => {
    const f = { path: "a.png", truncated: false } as const;
    expect(imageSrc({ ...f, content: PNG_B64, encoding: "base64" })).toBe(
      `data:image/png;base64,${PNG_B64}`,
    );
    expect(imageSrc({ ...f, content: PNG_B64 })).toBeNull(); // not base64
    expect(
      imageSrc({
        ...f,
        content: PNG_B64,
        encoding: "base64",
        mime: "text/html",
      }),
    ).toBeNull();
    expect(
      imageSrc({ ...f, content: '"><script>', encoding: "base64" }),
    ).toBeNull();
  });

  it("puts the no-network CSP after the doctype", () => {
    expect(mockupSrcDoc("<!DOCTYPE html><p>x</p>")).toMatch(
      /^<!DOCTYPE html><meta http-equiv="Content-Security-Policy"[^>]+><p>x<\/p>$/,
    );
    expect(mockupSrcDoc("<p>x</p>")).toMatch(/^<meta [^>]+><p>x<\/p>$/);
  });
});
