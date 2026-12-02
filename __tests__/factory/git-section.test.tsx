import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FactoryProject, ProjectGit } from "#/factory/api";
import { GitSection } from "#/factory/git-section";

const toast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("#/utils/custom-toast-handlers", () => ({
  displayErrorToast: toast.error,
  displaySuccessToast: toast.success,
}));

const project = {
  id: "autoriz",
  name: "Autoriz",
  repo: "o/r",
  status: "ok",
  error: null,
  active: true,
  subscription: "default",
  runtime: "sandbox",
  paused: null,
  backend: { id: "factory-autoriz", path: "/agents/autoriz" },
  defaultWorkflow: "bugfix",
  enabledWorkflows: ["bugfix"],
  commands: [],
} as FactoryProject;

const KEY = {
  publicKey: "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIabc factory-autoriz",
  fingerprint: "SHA256:abcdef",
  type: "ssh-ed25519",
  source: "generated" as const,
  by: "arthur",
  at: "2026-12-02T10:00:00Z",
};

const git = (over: Partial<ProjectGit> = {}): ProjectGit => ({
  userName: null,
  userEmail: null,
  sshKey: null,
  remote: "git@github.com:o/r.git",
  deployKeysUrl: "https://github.com/o/r/settings/keys",
  available: true,
  ...over,
});

type Handler = (url: string, method: string, body: unknown) => unknown;
let calls: { url: string; method: string; body: unknown }[];
let handler: Handler;

beforeEach(() => {
  calls = [];
  toast.error.mockReset();
  toast.success.mockReset();
  vi.spyOn(globalThis, "fetch").mockImplementation((async (
    input: string | URL | Request,
    init: RequestInit = {},
  ) => {
    const url = String(input);
    const method = init.method ?? "GET";
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ url, method, body });
    const data = handler(url, method, body);
    if (data instanceof Response) return data;
    return new Response(JSON.stringify(data ?? {}), { status: 200 });
  }) as typeof fetch);
});
afterEach(() => vi.restoreAllMocks());

const wrap = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <GitSection project={project} />
    </QueryClientProvider>,
  );

const mutations = () => calls.filter((c) => c.method !== "GET");

describe("GitSection", () => {
  it("without a key: explains the agent cannot push, offers generate / import", async () => {
    handler = () => git();
    wrap();
    expect(
      await screen.findByTestId("factory-git-key-none"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("factory-git-generate")).toBeInTheDocument();
    expect(screen.getByTestId("factory-git-import")).toBeInTheDocument();
    expect(screen.getByTestId("factory-git-remote")).toHaveTextContent(
      "git@github.com:o/r.git",
    );
    expect(screen.getByTestId("factory-git-security")).toBeInTheDocument();
    // Default identity as placeholders.
    expect(screen.getByTestId("factory-git-user-name")).toHaveAttribute(
      "placeholder",
      "Software Factory Agent",
    );
    expect(calls[0].url).toBe("/factory-api/projects/autoriz/git");
  });

  it("unavailable: an explanation, no form", async () => {
    handler = () => git({ available: false });
    wrap();
    expect(
      await screen.findByTestId("factory-git-unavailable"),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("factory-git-key")).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("factory-git-identity"),
    ).not.toBeInTheDocument();
  });

  it("generate: POST mode generate, then shows the public key", async () => {
    let state = git();
    handler = (_url, method) => {
      if (method === "POST") state = git({ sshKey: KEY });
      return state;
    };
    wrap();
    await userEvent.click(await screen.findByTestId("factory-git-generate"));
    await waitFor(() =>
      expect(screen.getByTestId("factory-git-public-key")).toHaveTextContent(
        KEY.publicKey,
      ),
    );
    expect(mutations()).toEqual([
      {
        url: "/factory-api/projects/autoriz/git/ssh-key",
        method: "POST",
        body: { mode: "generate" },
      },
    ]);
  });

  it("import: the textarea is cleared after submit and the server error is shown", async () => {
    handler = (_url, method) =>
      method === "POST"
        ? new Response(
            JSON.stringify({
              error:
                "La clé est protégée par une phrase de passe : fournis une clé sans phrase de passe.",
            }),
            { status: 400 },
          )
        : git();
    wrap();
    await userEvent.click(await screen.findByTestId("factory-git-import"));
    const input = screen.getByTestId("factory-git-import-input");
    expect(input).toHaveAttribute("autocomplete", "off");
    expect(input).toHaveAttribute("spellcheck", "false");
    await userEvent.type(input, "-----BEGIN OPENSSH PRIVATE KEY-----");
    await userEvent.click(screen.getByTestId("factory-git-import-submit"));
    expect(input).toHaveValue("");
    expect(
      await screen.findByTestId("factory-git-import-error"),
    ).toHaveTextContent("phrase de passe");
    expect(mutations()[0].body).toEqual({
      mode: "import",
      privateKey: "-----BEGIN OPENSSH PRIVATE KEY-----\n",
    });
  });

  it("regenerate: confirmed inline before the POST", async () => {
    handler = () => git({ sshKey: KEY });
    wrap();
    await userEvent.click(await screen.findByTestId("factory-git-regenerate"));
    expect(
      screen.getByTestId("factory-git-confirm-regenerate"),
    ).toBeInTheDocument();
    expect(mutations()).toHaveLength(0);
    await userEvent.click(screen.getByTestId("factory-git-confirm-no"));
    expect(
      screen.queryByTestId("factory-git-confirm-regenerate"),
    ).not.toBeInTheDocument();
    expect(mutations()).toHaveLength(0);

    await userEvent.click(screen.getByTestId("factory-git-regenerate"));
    await userEvent.click(screen.getByTestId("factory-git-confirm-yes"));
    await waitFor(() =>
      expect(mutations()).toEqual([
        expect.objectContaining({
          method: "POST",
          body: { mode: "generate" },
        }),
      ]),
    );
  });

  it("delete: confirmed inline, then DELETE", async () => {
    handler = () => git({ sshKey: KEY });
    wrap();
    await userEvent.click(await screen.findByTestId("factory-git-delete"));
    await userEvent.click(screen.getByTestId("factory-git-confirm-yes"));
    await waitFor(() =>
      expect(mutations()).toEqual([
        expect.objectContaining({
          url: "/factory-api/projects/autoriz/git/ssh-key",
          method: "DELETE",
        }),
      ]),
    );
  });

  it("copies the public key and links the deploy keys page", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    handler = () => git({ sshKey: KEY });
    wrap();
    await userEvent.click(await screen.findByTestId("factory-git-copy"));
    expect(writeText).toHaveBeenCalledWith(KEY.publicKey);
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(screen.getByTestId("factory-git-deploy-keys")).toHaveAttribute(
      "href",
      "https://github.com/o/r/settings/keys",
    );
    expect(screen.getByTestId("factory-git-fingerprint")).toHaveTextContent(
      "SHA256:abcdef",
    );
  });

  it("identity: saves the fields, reset sends null", async () => {
    let state = git();
    handler = (_url, method, body) => {
      if (method === "PUT") state = git(body as Partial<ProjectGit>);
      return state;
    };
    wrap();
    await userEvent.type(
      await screen.findByTestId("factory-git-user-name"),
      "Arthur",
    );
    await userEvent.type(
      screen.getByTestId("factory-git-user-email"),
      "a@b.fr",
    );
    await userEvent.click(screen.getByTestId("factory-git-identity-save"));
    await waitFor(() =>
      expect(mutations()[0]).toEqual({
        url: "/factory-api/projects/autoriz/git",
        method: "PUT",
        body: { userName: "Arthur", userEmail: "a@b.fr" },
      }),
    );
    await waitFor(() =>
      expect(screen.getByTestId("factory-git-identity-reset")).toBeEnabled(),
    );
    await userEvent.click(screen.getByTestId("factory-git-identity-reset"));
    await waitFor(() =>
      expect(mutations()[1].body).toEqual({ userName: null, userEmail: null }),
    );
  });
});
