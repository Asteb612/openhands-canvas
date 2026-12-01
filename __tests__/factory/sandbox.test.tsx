import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FactoryProject, FactoryRun } from "#/factory/api";
import {
  projectBackends,
  projectOfBackend,
  transferredBackendId,
  useFollowLinkBackend,
  useSyncProjectBackends,
  withSandboxBackend,
} from "#/factory/project-context";
import {
  archivedLines,
  RunConversationLink,
  SandboxesPanel,
  SubscriptionTokenSection,
} from "#/factory/sandbox";
import type { Backend } from "#/api/backend-registry/types";

const registered = vi.hoisted(() => ({
  list: [] as Backend[],
  active: "" as string,
}));
vi.mock("#/api/backend-registry/active-store", async (orig) => {
  const real =
    await orig<typeof import("#/api/backend-registry/active-store")>();
  return {
    ...real,
    getRegisteredBackends: () => registered.list,
    setRegisteredBackends: (b: Backend[]) => {
      registered.list = b;
    },
    setActiveSelection: (sel: { backendId: string } | null) => {
      registered.active = sel?.backendId ?? "";
    },
    getSnapshot: () => ({
      backends: registered.list,
      selection: null,
      active: { backend: { id: registered.active }, orgId: null },
    }),
  };
});

const project = (over: Partial<FactoryProject> = {}): FactoryProject => ({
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
  ...over,
});

const run = (over: Partial<FactoryRun> = {}): FactoryRun => ({
  id: 12,
  project: "autoriz",
  issue: 7,
  title: "Titre",
  state: "ACTIVE",
  workflow: "bugfix",
  version: 1,
  node: "fix",
  prNumber: null,
  conversationId: "c1",
  updatedAt: "2026-11-29T10:00:00Z",
  ...over,
});

type Handler = (url: string, method: string, body: unknown) => unknown;
let calls: { url: string; method: string; body: unknown }[];
let handler: Handler;

beforeEach(() => {
  calls = [];
  registered.list = [];
  registered.active = "";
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

function Where() {
  const l = useLocation();
  return <span data-testid="where">{`${l.pathname}${l.search}`}</span>;
}

const wrap = (ui: React.ReactNode) =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter initialEntries={["/factory"]}>
        <Routes>
          <Route path="/factory" element={ui} />
          <Route path="/conversations/:id" element={<Where />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

describe("subscription token", () => {
  it("sends the pasted token once, never shows it again, shows who/when and the estimated expiry", async () => {
    let saved = false;
    handler = (url, method) => {
      if (url.endsWith("/subscription-token") && method === "PUT") {
        saved = true;
        return {
          ok: true,
          set: true,
          by: "owner",
          at: "2026-11-29T10:00:00Z",
          estimatedExpiry: "2027-11-29T10:00:00Z",
          estimate: true,
          woken: 1,
        };
      }
      if (url.endsWith("/subscription-token"))
        return saved
          ? {
              set: true,
              by: "owner",
              at: "2026-11-29T10:00:00Z",
              estimatedExpiry: "2027-11-29T10:00:00Z",
              estimate: true,
              service: { setAt: "2026-11-29T10:00:00Z", expiresAt: null },
            }
          : {
              set: false,
              by: null,
              at: null,
              estimatedExpiry: null,
              estimate: true,
              service: null,
            };
      return {};
    };
    wrap(
      <SubscriptionTokenSection
        project={project()}
        now={Date.parse("2026-11-29T12:00:00Z")}
      />,
    );
    expect(await screen.findByTestId("factory-token-none")).toBeInTheDocument();
    const input = screen.getByTestId("factory-token-input");
    expect(input).toHaveAttribute("type", "password");
    await userEvent.type(input, "sk-ant-oat01-SECRET-abcdefghijklmnop");
    await userEvent.click(screen.getByTestId("factory-token-save"));
    await waitFor(() =>
      expect(screen.getByTestId("factory-token-set")).toBeInTheDocument(),
    );
    const put = calls.find((c) => c.method === "PUT")!;
    expect(put.url).toBe("/factory-api/projects/autoriz/subscription-token");
    expect(put.body).toEqual({ token: "sk-ant-oat01-SECRET-abcdefghijklmnop" });
    expect(input).toHaveValue("");
    expect(document.body.textContent).not.toContain("SECRET");
    expect(screen.getByTestId("factory-token-set").textContent).toContain(
      "owner",
    );
    expect(screen.queryByTestId("factory-token-expiring")).toBeNull();
  });

  it("reminds the owner when the estimated expiry is near", async () => {
    handler = () => ({
      set: true,
      by: "owner",
      at: "2025-12-10T10:00:00Z",
      estimatedExpiry: "2026-12-10T10:00:00Z",
      estimate: true,
      service: { setAt: "2025-12-10T10:00:00Z", expiresAt: null },
    });
    wrap(
      <SubscriptionTokenSection
        project={project()}
        now={Date.parse("2026-11-29T12:00:00Z")}
      />,
    );
    expect(
      await screen.findByTestId("factory-token-expiring"),
    ).toBeInTheDocument();
  });
});

describe("run conversation", () => {
  it("shared project: the project's backend, as before", () => {
    handler = () => ({});
    wrap(<RunConversationLink run={run()} testId="open" />);
    expect(screen.getByTestId("open")).toHaveAttribute(
      "href",
      "/conversations/c1?backend=factory-autoriz",
    );
  });

  it("running sandbox: registers its backend (orchestrator proxy, no key) and opens the conversation there", async () => {
    handler = (url) =>
      url.endsWith("/runs/12/sandbox")
        ? {
            sandboxId: "sbx-1",
            released: false,
            releasedAt: null,
            state: "ready",
            leaseUntil: null,
            conversationId: "c1",
            archived: false,
            backend: {
              id: "sandbox-run-12.autoriz",
              path: "/factory-api/sandbox-agents/12",
            },
          }
        : {};
    wrap(
      <RunConversationLink
        run={run({ sandbox: { id: "sbx-1", released: false } })}
        testId="open"
      />,
    );
    await userEvent.click(screen.getByTestId("open"));
    expect(await screen.findByTestId("where")).toHaveTextContent(
      "/conversations/c1?backend=sandbox-run-12.autoriz",
    );
    expect(registered.active).toBe("sandbox-run-12.autoriz");
    expect(registered.list).toEqual([
      expect.objectContaining({
        id: "sandbox-run-12.autoriz",
        host: `${window.location.origin}/factory-api/sandbox-agents/12`,
        apiKey: "",
      }),
    ]);
  });

  it("shared run opened while a sandbox backend is active: switches back to the project's backend first", async () => {
    handler = () => ({});
    registered.list = [
      {
        id: "factory-autoriz",
        name: "A",
        host: "h",
        apiKey: "",
        kind: "local",
      },
      {
        id: "sandbox-run-8.autoriz",
        name: "S",
        host: "s",
        apiKey: "",
        kind: "local",
      },
    ];
    registered.active = "sandbox-run-8.autoriz";
    wrap(<RunConversationLink run={run()} testId="open" />);
    await userEvent.click(screen.getByTestId("open"));
    expect(await screen.findByTestId("where")).toHaveTextContent(
      "/conversations/c1?backend=factory-autoriz",
    );
    expect(registered.active).toBe("factory-autoriz");
  });

  it("any in-app link pinning another registered backend makes it active (not the selector's later choice)", () => {
    registered.list = [
      {
        id: "factory-autoriz",
        name: "A",
        host: "h",
        apiKey: "",
        kind: "local",
      },
      {
        id: "sandbox-run-8.autoriz",
        name: "S",
        host: "s",
        apiKey: "",
        kind: "local",
      },
    ];
    registered.active = "sandbox-run-8.autoriz";
    function Follow() {
      useFollowLinkBackend();
      return null;
    }
    const { rerender } = render(
      <MemoryRouter
        initialEntries={["/conversations/c1?backend=factory-autoriz"]}
      >
        <Follow />
      </MemoryRouter>,
    );
    expect(registered.active).toBe("factory-autoriz");
    // The owner picks another backend afterwards on the same page: left alone.
    registered.active = "sandbox-run-8.autoriz";
    rerender(
      <MemoryRouter
        initialEntries={["/conversations/c1?backend=factory-autoriz"]}
      >
        <Follow />
      </MemoryRouter>,
    );
    expect(registered.active).toBe("sandbox-run-8.autoriz");
    // Unknown backend in the link: ignored.
    render(
      <MemoryRouter initialEntries={["/conversations/c2?backend=elsewhere"]}>
        <Follow />
      </MemoryRouter>,
    );
    expect(registered.active).toBe("sandbox-run-8.autoriz");
  });

  it("project behind the gateway: a running sandbox's conversation opens on the project's backend", async () => {
    registered.list = [
      {
        id: "factory-autoriz",
        name: "A",
        host: `${window.location.origin}/factory-api/agents/autoriz`,
        apiKey: "",
        kind: "local",
      },
    ];
    handler = (url) =>
      url.endsWith("/runs/12/sandbox")
        ? {
            sandboxId: "sbx-1",
            released: false,
            releasedAt: null,
            state: "ready",
            leaseUntil: null,
            conversationId: "c1",
            archived: false,
            backend: {
              id: "sandbox-run-12.autoriz",
              path: "/factory-api/sandbox-agents/12",
            },
          }
        : {};
    wrap(
      <RunConversationLink
        run={run({ sandbox: { id: "sbx-1", released: false } })}
        testId="open"
      />,
    );
    await userEvent.click(screen.getByTestId("open"));
    expect(await screen.findByTestId("where")).toHaveTextContent(
      "/conversations/c1?backend=factory-autoriz",
    );
    expect(registered.active).toBe("factory-autoriz");
    expect(registered.list.map((b) => b.id)).toEqual(["factory-autoriz"]);
  });

  it("released sandbox: the archived conversation, read-only", async () => {
    handler = (url) => {
      if (url.endsWith("/runs/12/sandbox"))
        return {
          sandboxId: "sbx-1",
          released: true,
          releasedAt: "2026-11-29T11:00:00Z",
          state: null,
          leaseUntil: null,
          conversationId: "c1",
          archived: true,
          backend: null,
        };
      if (url.endsWith("/runs/12/sandbox/archive"))
        return {
          manifest: { at: "2026-11-29T11:00:00Z", conversations: ["c1"] },
        };
      if (url.endsWith("/runs/12/sandbox/archive?conversation=c1"))
        return {
          manifest: { conversations: ["c1"] },
          conversation: "c1",
          events: [
            {
              id: "e1",
              kind: "MessageEvent",
              source: "user",
              llm_message: {
                content: [{ type: "text", text: "Corrige le bug" }],
              },
            },
          ],
        };
      return {};
    };
    registered.list = [
      {
        id: "sandbox-run-12.autoriz",
        name: "x",
        host: "h",
        apiKey: "",
        kind: "local",
      },
    ];
    wrap(
      <RunConversationLink
        run={run({ sandbox: { id: "sbx-1", released: true } })}
        testId="open"
      />,
    );
    await userEvent.click(screen.getByTestId("open"));
    expect(await screen.findByTestId("archive-dialog")).toBeInTheDocument();
    expect(await screen.findByText("Corrige le bug")).toBeInTheDocument();
    expect(registered.list).toEqual([]);
  });
});

describe("sandboxes panel", () => {
  it("counts active, paused and the warm pool", async () => {
    handler = () => ({
      runtime: "sandbox",
      template: "autoriz-agent",
      sandboxes: [
        {
          id: "sbx-a",
          template: "t",
          state: "ready",
          run: 3,
          createdAt: "",
          leaseUntil: null,
          deadline: "",
          error: null,
        },
        {
          id: "sbx-b",
          template: "t",
          state: "paused",
          run: 4,
          createdAt: "",
          leaseUntil: null,
          deadline: "",
          error: null,
        },
      ],
      pools: { "autoriz-agent": { size: 1, ready: 1, starting: 0, failed: 0 } },
    });
    wrap(<SandboxesPanel project={project()} />);
    await waitFor(() =>
      expect(screen.getByTestId("sbx-active").textContent).toMatch(/1$/),
    );
    expect(screen.getByTestId("sbx-paused").textContent).toMatch(/1$/);
    expect(screen.getByTestId("sbx-pool").textContent).toMatch(/1\/1$/);
  });
});

describe("transfer to the gateway", () => {
  const gw = (): Backend => ({
    id: "factory-autoriz",
    name: "A",
    host: "https://f/factory-api/agents/autoriz",
    apiKey: "",
    kind: "local",
  });
  const sbx = (id: string): Backend => ({
    id,
    name: "S",
    host: "s",
    apiKey: "",
    kind: "local",
  });

  it("drops a gateway project's sandbox backends, keeps the others", () => {
    const next = projectBackends(
      [
        {
          id: "factory-autoriz",
          name: "A",
          host: "https://f/agents/autoriz",
          apiKey: "",
          kind: "local",
        },
        sbx("sandbox-run-8.autoriz"),
        sbx("sandbox-run-3.other"),
      ],
      [
        project({
          backend: {
            id: "factory-autoriz",
            path: "/factory-api/agents/autoriz",
          },
        }),
      ],
      "https://f",
    );
    expect(next.map((b) => b.id)).toEqual([
      "sandbox-run-3.other",
      "factory-autoriz",
    ]);
    expect(next[1].host).toBe("https://f/factory-api/agents/autoriz");
    expect(next[1].connectionRevision).toBe(1);
  });

  it("maps a sandbox backend to its project's backend only behind the gateway", () => {
    expect(transferredBackendId("sandbox-run-8.autoriz", [gw()])).toBe(
      "factory-autoriz",
    );
    expect(
      transferredBackendId("sandbox-run-8.autoriz", [
        { ...gw(), host: "https://f/agents/autoriz" },
      ]),
    ).toBe("sandbox-run-8.autoriz");
    expect(transferredBackendId("factory-autoriz", [gw()])).toBe(
      "factory-autoriz",
    );
  });

  it("rewrites an old sandbox link to the project's backend and activates it", async () => {
    registered.list = [gw()];
    registered.active = "factory-other";
    function Follow() {
      useFollowLinkBackend();
      const loc = useLocation();
      return <span data-testid="loc">{loc.pathname + loc.search}</span>;
    }
    render(
      <MemoryRouter
        initialEntries={["/conversations/c1?backend=sandbox-run-8.autoriz"]}
      >
        <Follow />
      </MemoryRouter>,
    );
    await waitFor(() =>
      expect(screen.getByTestId("loc").textContent).toBe(
        "/conversations/c1?backend=factory-autoriz",
      ),
    );
    expect(registered.active).toBe("factory-autoriz");
  });
});

describe("stale active backend", () => {
  it("moves off a removed sandbox backend and probes the new one", async () => {
    registered.list = [
      {
        id: "factory-autoriz",
        name: "A",
        host: `${window.location.origin}/agents/autoriz`,
        apiKey: "",
        kind: "local",
      },
      {
        id: "sandbox-run-8.autoriz",
        name: "S",
        host: "s",
        apiKey: "",
        kind: "local",
      },
    ];
    registered.active = "sandbox-run-8.autoriz";
    handler = (url) =>
      url.endsWith("/projects")
        ? {
            projects: [
              project({
                backend: {
                  id: "factory-autoriz",
                  path: "/factory-api/agents/autoriz",
                },
              }),
            ],
          }
        : {};
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const invalidate = vi.spyOn(client, "invalidateQueries");
    function Sync() {
      useSyncProjectBackends();
      return null;
    }
    render(
      <QueryClientProvider client={client}>
        <Sync />
      </QueryClientProvider>,
    );
    await waitFor(() => expect(registered.active).toBe("factory-autoriz"));
    expect(registered.list.map((b) => b.id)).toEqual(["factory-autoriz"]);
    expect(invalidate).toHaveBeenCalled();
  });
});

describe("helpers", () => {
  it("keeps the project selected on its sandbox backends", () => {
    expect(projectOfBackend("sandbox-run-12.autoriz")).toBe("autoriz");
    expect(projectOfBackend("factory-autoriz")).toBe("autoriz");
    expect(projectOfBackend("sandbox-run-12")).toBeNull();
  });

  it("keeps at most five sandbox backends, the newest last", () => {
    let list: Backend[] = [
      {
        id: "factory-autoriz",
        name: "A",
        host: "h",
        apiKey: "",
        kind: "local",
      },
    ];
    for (let i = 1; i <= 7; i++)
      list = withSandboxBackend(
        list,
        {
          id: `sandbox-run-${i}.autoriz`,
          path: `/factory-api/sandbox-agents/${i}`,
        },
        `run ${i}`,
        "https://f",
      );
    expect(list.map((b) => b.id)).toEqual([
      "factory-autoriz",
      "sandbox-run-3.autoriz",
      "sandbox-run-4.autoriz",
      "sandbox-run-5.autoriz",
      "sandbox-run-6.autoriz",
      "sandbox-run-7.autoriz",
    ]);
  });

  it("reads archived events as lines", () => {
    expect(
      archivedLines([
        {
          id: "a",
          kind: "MessageEvent",
          source: "agent",
          llm_message: { content: [{ type: "text", text: "Fait." }] },
        },
        {
          id: "b",
          kind: "ActionEvent",
          source: "agent",
          action: { command: "pnpm test" },
        },
        { id: "c", kind: "Unknown" },
      ]),
    ).toEqual([
      { key: "a", who: "agent · Message", text: "Fait." },
      { key: "b", who: "agent · Action", text: "$ pnpm test" },
    ]);
  });
});
