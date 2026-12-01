/**
 * Project = Canvas backend. In the command center each factory project's Agent Server
 * is a Canvas backend `factory-<project>` (host `<origin>/agents/<project>`, no key:
 * the ingress adds it). The active project is the active backend: choosing a project
 * switches the backend (conversations, workspaces, agent settings follow), and
 * switching the backend elsewhere in Canvas changes the project.
 */
import React from "react";
import { useInRouterContext, useLocation, useNavigate } from "react-router";
import {
  useActiveBackend,
  useActiveBackendContext,
} from "#/contexts/active-backend-context";
import {
  getRegisteredBackends,
  getSnapshot,
  setActiveSelection,
  setRegisteredBackends,
} from "#/api/backend-registry/active-store";
import {
  BACKEND_QUERY_PARAM,
  readBackendSelectionFromUrl,
} from "#/api/backend-registry/url-selection";
import type { Backend } from "#/api/backend-registry/types";
import { useQueryClient } from "@tanstack/react-query";
import { clearCachedAgentServerInfo } from "#/api/agent-server-compatibility";
import { QUERY_KEYS } from "#/hooks/query/query-keys";
import { useProjects, type FactoryProject } from "./api";

const PREFIX = "factory-";

export const projectBackendId = (project: string) => `${PREFIX}${project}`;

/**
 * A run's sandbox (runtime "sandbox") is a backend of its own, `sandbox-run-<run>.<project>`
 * (host: the orchestrator's proxy, which adds that sandbox's key): the project stays
 * selected while one of its sandboxes is the active backend.
 */
const SANDBOX_PREFIX = "sandbox-run-";
/** Sandbox backends kept registered at most (the oldest go first). */
const SANDBOX_BACKENDS_MAX = 5;

export function projectOfBackend(backendId: string | undefined): string | null {
  if (backendId?.startsWith(SANDBOX_PREFIX)) {
    const at = backendId.indexOf(".");
    return at > 0 ? backendId.slice(at + 1) || null : null;
  }
  return backendId?.startsWith(PREFIX) ? backendId.slice(PREFIX.length) : null;
}

export const isSandboxBackend = (backendId: string) =>
  backendId.startsWith(SANDBOX_PREFIX);

/** The backends with a run's sandbox added (or refreshed), older sandbox ones dropped. */
export function withSandboxBackend(
  current: Backend[],
  backend: { id: string; path: string },
  name: string,
  origin: string,
): Backend[] {
  const host = `${origin}${backend.path}`;
  const prev = current.find((b) => b.id === backend.id);
  const next: Backend = {
    ...(prev ?? {}),
    id: backend.id,
    name,
    host,
    apiKey: "",
    kind: "local",
    connectionRevision:
      prev && prev.host !== host
        ? (prev.connectionRevision ?? 0) + 1
        : prev?.connectionRevision,
  };
  const others = current.filter((b) => b.id !== backend.id);
  const sandboxes = others.filter((b) => isSandboxBackend(b.id));
  const drop = new Set(
    sandboxes
      .slice(0, Math.max(0, sandboxes.length - (SANDBOX_BACKENDS_MAX - 1)))
      .map((b) => b.id),
  );
  return [...others.filter((b) => !drop.has(b.id)), next];
}

/** Registers a run's sandbox backend and returns the in-app link to its conversation. */
export function openSandboxConversation(
  backend: { id: string; path: string },
  name: string,
  conversationId: string,
): string {
  setRegisteredBackends(
    withSandboxBackend(
      getRegisteredBackends(),
      backend,
      name,
      window.location.origin,
    ),
  );
  setActiveSelection({ backendId: backend.id });
  return `/conversations/${conversationId}?${BACKEND_QUERY_PARAM}=${encodeURIComponent(backend.id)}`;
}

/**
 * Whether the project's backend is the orchestrator's gateway (one backend per project:
 * its sandboxes' conversations are reached through it, no sandbox backend needed).
 */
const GATEWAY_PATH = "/factory-api/agents/";

export function isGatewayProject(
  project: string,
  backends: Backend[] = getRegisteredBackends(),
): boolean {
  const id = projectBackendId(project);
  return backends.some((b) => b.id === id && b.host.includes(GATEWAY_PATH));
}

/**
 * The backend that now serves a link's backend: a sandbox backend of a project behind
 * the gateway is that project's backend (the gateway finds the sandbox from the
 * conversation id). Any other id is returned as it is.
 */
export function transferredBackendId(
  backendId: string,
  backends: Backend[] = getRegisteredBackends(),
): string {
  if (!isSandboxBackend(backendId)) return backendId;
  const project = projectOfBackend(backendId);
  return project && isGatewayProject(project, backends)
    ? projectBackendId(project)
    : backendId;
}

/** Makes a project's backend active (before following a link to one of its conversations). */
export function activateProjectBackend(project: string): void {
  const id = projectBackendId(project);
  if (
    getSnapshot().active.backend.id !== id &&
    getRegisteredBackends().some((b) => b.id === id)
  )
    setActiveSelection({ backendId: id });
}

/** Forgets a released run's sandbox backend (its Agent Server is gone). */
export function dropSandboxBackend(backendId: string): void {
  const current = getRegisteredBackends();
  if (current.some((b) => b.id === backendId))
    setRegisteredBackends(current.filter((b) => b.id !== backendId));
}

/** In-app link to a project's conversation, resolved against that project's backend. */
export function conversationPath(
  project: string,
  conversationId: string,
): string {
  return `/conversations/${conversationId}?${BACKEND_QUERY_PARAM}=${encodeURIComponent(projectBackendId(project))}`;
}

/** The backends the command center should have for these projects (others kept as they are). */
export function projectBackends(
  current: Backend[],
  projects: FactoryProject[],
  origin: string,
): Backend[] {
  const wanted = projects.filter((p) => p.status !== "error" || p.repo);
  const gateway = new Set(
    wanted
      .filter((p) => p.backend.path.startsWith(GATEWAY_PATH))
      .map((p) => p.id),
  );
  // Behind the gateway a project's sandbox backends are no longer needed: their
  // conversations are reached through the project's backend.
  const others = current.filter(
    (b) =>
      !b.id.startsWith(PREFIX) &&
      !(isSandboxBackend(b.id) && gateway.has(projectOfBackend(b.id) ?? "")),
  );
  const mine = wanted.map((p): Backend => {
    const prev = current.find((b) => b.id === p.backend.id);
    const host = `${origin}${p.backend.path}`;
    return {
      ...(prev ?? {}),
      id: p.backend.id,
      name: p.name,
      host,
      apiKey: "",
      kind: "local",
      // Host change = new connection (invalidates cached data of the old one).
      connectionRevision:
        prev && prev.host !== host
          ? (prev.connectionRevision ?? 0) + 1
          : prev?.connectionRevision,
    };
  });
  return [...others, ...mine];
}

function sameBackends(a: Backend[], b: Backend[]): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Keeps one Canvas backend per factory project (mounted once, in the sidebar). With no
 * usable backend selected yet, the first running project becomes active.
 */
export function useSyncProjectBackends(): void {
  const { data: projects } = useProjects();
  const queryClient = useQueryClient();
  React.useEffect(() => {
    if (!projects?.length || typeof window === "undefined") return;
    const current = getRegisteredBackends();
    const next = projectBackends(current, projects, window.location.origin);
    const active = getSnapshot().active.backend.id;
    const hostOf = (list: Backend[]) => list.find((b) => b.id === active)?.host;
    let changed = hostOf(current) !== hostOf(next);
    if (!sameBackends(current, next)) setRegisteredBackends(next);
    const moved = transferredBackendId(active, next);
    if (moved !== active && next.some((b) => b.id === moved)) {
      setActiveSelection({ backendId: moved });
      changed = true;
    } else if (!next.some((b) => b.id === active)) {
      const first = projects.find((p) => p.status === "ok") ?? projects[0];
      if (first) {
        setActiveSelection({ backendId: first.backend.id });
        changed = true;
      }
    }
    // The first /server_info probe may have gone to the previous backend (a sandbox one
    // that no longer exists, the project's old host) and left Canvas on its "Manage
    // backends" recovery screen, which never probes again: probe the new one.
    if (changed) {
      clearCachedAgentServerInfo();
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.WEB_CLIENT_CONFIG,
      });
    }
  }, [projects, queryClient]);
}

/**
 * The Canvas backend context when a provider exists (the app); null in unit tests
 * that mount a component alone. The context is read on every render either way, so
 * the hook order never changes.
 */
function useBackendSwitcher(): ReturnType<
  typeof useActiveBackendContext
> | null {
  try {
    return useActiveBackendContext();
  } catch {
    return null;
  }
}

/** The active project (from the active backend), its config, and how to change it. */
export function useSelectedProject(): {
  projectId: string;
  project: FactoryProject | undefined;
  projects: FactoryProject[];
  setProjectId: (id: string) => void;
} {
  const { data } = useProjects();
  const ctx = useBackendSwitcher();
  const active = useActiveBackend();
  const projects = data ?? [];
  const id = projectOfBackend(active.backend.id);
  const project = projects.find((p) => p.id === id);
  const setActive = ctx?.setActive;
  const setProjectId = React.useCallback(
    (next: string) => {
      const p = projects.find((x) => x.id === next);
      if (!p) return;
      if (setActive) setActive(p.backend.id);
      else setActiveSelection({ backendId: p.backend.id });
    },
    [projects, setActive],
  );
  return {
    projectId: project ? project.id : "",
    project,
    projects,
    setProjectId,
  };
}

/**
 * Headless: registers the projects' backends. Choosing the project is Canvas' own
 * backend selector (project = backend), so the factory adds no second selector.
 */
export function FactoryProjectSync(): React.ReactElement | null {
  useSyncProjectBackends();
  // Outside a router (some unit tests mount the sidebar alone): no links to follow.
  return useInRouterContext() ? <FollowLinkBackend /> : null;
}

function FollowLinkBackend(): null {
  useFollowLinkBackend();
  return null;
}

/**
 * Canvas reads `?backend=` only when the app loads: an in-app link to a conversation of
 * another backend (a sandbox run's, then the project's shared Agent Server, or the
 * reverse) kept the previous backend active and showed "This conversation does not
 * exist". On each navigation whose URL pins a registered backend other than the active
 * one, that backend becomes active. Only navigations count: choosing a backend in the
 * selector afterwards is never undone.
 */
export function useFollowLinkBackend(): void {
  const location = useLocation();
  const navigate = useNavigate();
  const ctx = useBackendSwitcher();
  const setActive = ctx?.setActive;
  const handled = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (handled.current === location.key) return;
    handled.current = location.key;
    // A link to a sandbox backend of a project now behind the gateway (an older link,
    // a bookmark): rewritten to the project's backend, which serves that conversation.
    const params = new URLSearchParams(location.search);
    const linked = params.get(BACKEND_QUERY_PARAM);
    if (linked) {
      const moved = transferredBackendId(linked);
      if (moved !== linked) {
        params.set(BACKEND_QUERY_PARAM, moved);
        navigate(
          {
            pathname: location.pathname,
            search: `?${params}`,
            hash: location.hash,
          },
          { replace: true },
        );
        return;
      }
    }
    const pinned = readBackendSelectionFromUrl(
      getRegisteredBackends(),
      location.search,
    );
    if (!pinned || pinned.backendId === getSnapshot().active.backend.id) return;
    if (setActive) setActive(pinned.backendId, pinned.orgId);
    else setActiveSelection(pinned);
  }, [
    location.key,
    location.search,
    location.pathname,
    location.hash,
    navigate,
    setActive,
  ]);
}
