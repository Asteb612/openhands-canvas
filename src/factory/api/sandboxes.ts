/**
 * Sandbox-runtime projects (phase 3 of the factory's sandbox plan): the Claude
 * subscription token (write-only: pasted, never read back), the project's sandboxes and
 * warm pools, a run's sandbox (its Agent Server while it runs, its archive after).
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { factoryFetch, factoryKeys, QUIET } from "./client";
import type {
  ProjectSandboxes,
  RunSandbox,
  SandboxArchive,
  SubscriptionToken,
} from "./types";

const enc = encodeURIComponent;

export function useSubscriptionToken(project: string, enabled = true) {
  return useQuery({
    queryKey: factoryKeys.token(project),
    queryFn: () =>
      factoryFetch<SubscriptionToken>(
        `/projects/${enc(project)}/subscription-token`,
      ),
    enabled: enabled && !!project,
    retry: false,
    meta: QUIET,
  });
}

/** Sends the pasted token once; the response carries only its metadata. */
export function useSetSubscriptionToken() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { projectId: string; token: string }) =>
      factoryFetch<SubscriptionToken & { ok: true; woken: number }>(
        `/projects/${enc(v.projectId)}/subscription-token`,
        { method: "PUT", body: { token: v.token } },
      ),
    onSuccess: (_r, v) =>
      Promise.all([
        qc.invalidateQueries({ queryKey: factoryKeys.token(v.projectId) }),
        qc.invalidateQueries({ queryKey: factoryKeys.runFamily() }),
      ]),
    meta: QUIET,
  });
}

export function useProjectSandboxes(project: string, enabled = true) {
  return useQuery({
    queryKey: factoryKeys.sandboxes(project),
    queryFn: () =>
      factoryFetch<ProjectSandboxes>(`/projects/${enc(project)}/sandboxes`),
    enabled: enabled && !!project,
    refetchInterval: 15_000,
    retry: false,
    meta: QUIET,
  });
}

/** Read on demand (opening a run's conversation): the sandbox may have moved on since the list. */
export function fetchRunSandbox(runId: number): Promise<RunSandbox> {
  return factoryFetch<RunSandbox>(`/runs/${runId}/sandbox`);
}

export function useSandboxArchive(runId: number, conversation: string | null) {
  return useQuery({
    queryKey: factoryKeys.archive(runId, conversation),
    queryFn: () =>
      factoryFetch<SandboxArchive>(
        `/runs/${runId}/sandbox/archive${conversation ? `?conversation=${enc(conversation)}` : ""}`,
      ),
    retry: false,
    staleTime: Infinity,
    meta: QUIET,
  });
}
