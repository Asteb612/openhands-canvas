import React from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FactoryProject, RunStack } from "#/factory/api";
import { stackPollInterval } from "#/factory/api";
import { FactoryPreviewFrame } from "#/factory/preview-frame";
import { previewUrls } from "#/factory/preview-panel";
import { DockerSection } from "#/factory/project-page";

const toast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("#/utils/custom-toast-handlers", () => ({
  displayErrorToast: toast.error,
  displaySuccessToast: toast.success,
}));

type Call = {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: unknown;
};
let calls: Call[];
let handler: (url: string, method: string, body: unknown) => unknown;

const json = (d: unknown, status = 200) =>
  new Response(JSON.stringify(d), { status });

beforeEach(() => {
  calls = [];
  toast.error.mockReset();
  toast.success.mockReset();
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: {
      register: vi.fn(() => Promise.resolve({})),
      ready: Promise.resolve({}),
    },
  });
  localStorage.clear();
  vi.spyOn(globalThis, "fetch").mockImplementation((async (
    input: string | URL | Request,
    init: RequestInit = {},
  ) => {
    const url = String(input);
    const method = init.method ?? "GET";
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({
      url,
      method,
      headers: (init.headers ?? {}) as Record<string, string>,
      body,
    });
    if (url.includes("/~ports/")) return json({ app: 8080, ports: [] });
    const data = handler(url, method, body);
    return data instanceof Response ? data : json(data ?? {});
  }) as typeof fetch);
});
afterEach(() => vi.restoreAllMocks());

const stack = (over: Partial<RunStack> = {}): RunStack => ({
  state: "running",
  containers: [{ name: "app", state: "running" }],
  ...over,
});

const wrap = (ui: React.ReactNode) =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      {ui}
    </QueryClientProvider>,
  );

const preview = previewUrls("/preview/autoriz/", { id: 3, issue: 792 });
const STACK = "/factory-api/runs/3/stack";

describe("stack controls in the Preview tab", () => {
  it.each([
    ["running", "Running", ["restart", "stop"], ["start"]],
    ["starting", "Starting…", ["stop"], ["start", "restart"]],
    ["stopped", "Stopped", ["start"], ["stop", "restart"]],
    ["absent", "Not created yet", ["start"], ["stop", "restart"]],
    ["unavailable", "Unavailable", [], ["start", "stop", "restart"]],
  ] as const)("%s: badge and actions", async (state, label, shown, hidden) => {
    handler = (url) =>
      url === STACK
        ? stack({
            state,
            reason: state === "unavailable" ? "Docker absent" : undefined,
          })
        : {};
    wrap(<FactoryPreviewFrame preview={preview} />);
    const pill = await screen.findByTestId("factory-stack-state");
    expect(pill).toHaveTextContent(label);
    for (const a of shown)
      expect(screen.getByTestId(`factory-stack-${a}`)).toBeEnabled();
    for (const a of hidden)
      expect(screen.queryByTestId(`factory-stack-${a}`)).toBeNull();
    expect(!!screen.queryByTestId("factory-stack-spinner")).toBe(
      state === "starting",
    );
    if (state === "unavailable")
      expect(screen.getByTestId("factory-stack-reason")).toHaveTextContent(
        "Docker absent",
      );
    if (state === "running") {
      expect(
        await screen.findByTestId("factory-preview-frame"),
      ).toBeInTheDocument();
      expect(screen.queryByTestId("factory-stack-empty")).toBeNull();
    } else {
      expect(screen.getByTestId("factory-stack-empty")).toBeInTheDocument();
      expect(screen.queryByTestId("factory-preview-frame")).toBeNull();
    }
  });

  it("stopped because the sandbox sleeps: the reason under the Start button", async () => {
    handler = (url) =>
      url === STACK
        ? stack({
            state: "stopped",
            containers: [],
            reason: "sandbox en veille : « Démarrer » la réveille",
          })
        : {};
    wrap(<FactoryPreviewFrame preview={preview} />);
    expect(
      await screen.findByTestId("factory-stack-empty-reason"),
    ).toHaveTextContent("sandbox en veille");
    expect(screen.getByTestId("factory-stack-empty-start")).toBeEnabled();
  });

  it("polls faster while starting", () => {
    expect(stackPollInterval("starting")).toBe(2_000);
    expect(stackPollInterval("running")).toBe(5_000);
    expect(stackPollInterval(undefined)).toBe(5_000);
  });

  it("empty state: Start posts with the factory header, then the frame shows once running", async () => {
    let current = stack({ state: "stopped" });
    handler = (url, method) => {
      if (url === `${STACK}/start` && method === "POST") {
        current = stack({ state: "running" });
        return json({ ok: true, state: "starting" }, 202);
      }
      return url === STACK ? current : {};
    };
    wrap(<FactoryPreviewFrame preview={preview} />);
    await userEvent.click(
      await screen.findByTestId("factory-stack-empty-start"),
    );
    const post = calls.find((c) => c.method === "POST")!;
    expect(post.url).toBe(`${STACK}/start`);
    expect(post.headers["X-Factory-Request"]).toBe("1");
    expect(await screen.findByTestId("factory-preview-frame")).toHaveAttribute(
      "src",
      "/preview/autoriz/792/",
    );
    expect(screen.queryByTestId("factory-stack-empty")).toBeNull();
  });

  it("Stop posts with the factory header", async () => {
    let current = stack({ state: "running" });
    handler = (url, method) => {
      if (url === `${STACK}/stop` && method === "POST") {
        current = stack({ state: "stopped" });
        return { ok: true, state: "stopped" };
      }
      return url === STACK ? current : {};
    };
    wrap(<FactoryPreviewFrame preview={preview} />);
    await userEvent.click(await screen.findByTestId("factory-stack-stop"));
    const post = calls.find((c) => c.method === "POST")!;
    expect(post.url).toBe(`${STACK}/stop`);
    expect(post.headers["X-Factory-Request"]).toBe("1");
    expect(
      await screen.findByTestId("factory-stack-empty"),
    ).toBeInTheDocument();
  });

  it("Restart stops then starts", async () => {
    handler = (url, method) => {
      if (method === "POST")
        return url.endsWith("/stop")
          ? { ok: true, state: "stopped" }
          : json({ ok: true, state: "starting" }, 202);
      return url === STACK ? stack() : {};
    };
    wrap(<FactoryPreviewFrame preview={preview} />);
    await userEvent.click(await screen.findByTestId("factory-stack-restart"));
    await waitFor(() =>
      expect(
        calls.filter((c) => c.method === "POST").map((c) => c.url),
      ).toEqual([`${STACK}/stop`, `${STACK}/start`]),
    );
  });

  it("409: the orchestrator's message as a toast", async () => {
    handler = (url, method) => {
      if (method === "POST")
        return json(
          { error: "Aucune place de stack libre (tenue par #12)" },
          409,
        );
      return url === STACK ? stack({ state: "absent" }) : {};
    };
    wrap(<FactoryPreviewFrame preview={preview} />);
    await userEvent.click(await screen.findByTestId("factory-stack-start"));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "Aucune place de stack libre (tenue par #12)",
      ),
    );
    expect(screen.getByTestId("factory-stack-start")).toBeEnabled();
  });

  it("shows the planned automatic stop", async () => {
    handler = (url) =>
      url === STACK
        ? stack({ idleStopAt: "2026-12-01T14:35:00", startedBy: "user" })
        : {};
    wrap(<FactoryPreviewFrame preview={preview} />);
    expect(await screen.findByTestId("factory-stack-idle")).toHaveTextContent(
      "Automatic stop around 14:35",
    );
  });

  it("starting: the log tail, open; collapsible", async () => {
    handler = (url) =>
      url === STACK
        ? stack({ state: "starting", log: "pulling postgres\nbuilding app" })
        : {};
    wrap(<FactoryPreviewFrame preview={preview} />);
    const text = await screen.findByTestId("factory-stack-log-text");
    expect(text.textContent).toContain("building app");
    expect(text.className).toContain("font-mono");
    await userEvent.click(screen.getByTestId("factory-stack-log-toggle"));
    expect(screen.queryByTestId("factory-stack-log-text")).toBeNull();
  });

  it("older orchestrator (no stack endpoint): the frame alone, as before", async () => {
    handler = (url) => (url === STACK ? json({ error: "Not Found" }, 404) : {});
    wrap(<FactoryPreviewFrame preview={preview} />);
    expect(
      await screen.findByTestId("factory-preview-frame"),
    ).toBeInTheDocument();
    await act(async () => {});
    expect(screen.queryByTestId("factory-stack-bar")).toBeNull();
  });
});

describe("Docker resources: idle stop", () => {
  const project = {
    id: "autoriz",
    name: "Autoriz",
    docker: true,
  } as unknown as FactoryProject;
  const docker = (over: Record<string, unknown> = {}) => ({
    enabled: true,
    resizable: true,
    default: "8Gi",
    podLimit: "12Gi",
    max: "10Gi",
    sidecarMemory: null,
    containerMemory: null,
    containerMemoryDefault: "2Gi",
    stackSlots: null,
    stackSlotsDefault: 1,
    stackIdleMinutes: null,
    stackIdleMinutesDefault: 60,
    live: null,
    liveError: null,
    ...over,
  });

  it("saves the minutes (empty = default), shows the default and 0 = never", async () => {
    let saved: Record<string, unknown> = {};
    handler = (url, method, body) => {
      if (url === "/factory-api/projects/autoriz/docker" && method === "PUT") {
        saved = { ...saved, ...(body as object) };
        return { ok: true, docker: docker(saved) };
      }
      return url === "/factory-api/projects/autoriz/docker"
        ? docker(saved)
        : {};
    };
    wrap(<DockerSection project={project} />);
    const input = await screen.findByTestId("docker-stack-idle");
    expect(input).toHaveAttribute("placeholder", "Default (60)");
    expect(screen.getByText("0 = never")).toBeInTheDocument();
    await userEvent.type(input, "30{Enter}");
    await waitFor(() =>
      expect(calls.find((c) => c.method === "PUT")?.body).toEqual({
        stackIdleMinutes: 30,
      }),
    );
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(input).toHaveValue(30);

    await userEvent.clear(input);
    await userEvent.tab();
    await waitFor(() =>
      expect(calls.filter((c) => c.method === "PUT").at(-1)?.body).toEqual({
        stackIdleMinutes: null,
      }),
    );
  });

  it("ignores values out of 0..1440", async () => {
    handler = (url) =>
      url === "/factory-api/projects/autoriz/docker" ? docker() : {};
    wrap(<DockerSection project={project} />);
    const input = await screen.findByTestId("docker-stack-idle");
    await userEvent.type(input, "5000{Enter}");
    expect(calls.some((c) => c.method === "PUT")).toBe(false);
    expect(input).toHaveValue(null);
  });
});
