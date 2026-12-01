/**
 * A ticket's dev stack, started and stopped by the owner from the Preview tab; the
 * orchestrator also stops it after the project's idle time (Ressources Docker).
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { factoryFetch, factoryKeys, QUIET } from "./client";
import type { RunStack, StackState } from "./types";

/** Polling: 2 s while it starts, 5 s otherwise. */
export function stackPollInterval(state: StackState | undefined): number {
  return state === "starting" ? 2_000 : 5_000;
}

/** Polled while mounted (the Preview tab is shown); a 404 (older orchestrator) is an error, not retried. */
export function useRunStack(runId: number | null) {
  return useQuery({
    queryKey: factoryKeys.stack(runId ?? -1),
    queryFn: () => factoryFetch<RunStack>(`/runs/${runId}/stack`),
    enabled: runId !== null,
    refetchInterval: (q) => stackPollInterval(q.state.data?.state),
    retry: false,
    meta: QUIET,
  });
}

function useStackMutation(action: "start" | "stop") {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (runId: number) =>
      factoryFetch<{ ok: true; state: StackState }>(
        `/runs/${runId}/stack/${action}`,
        { method: "POST" },
      ),
    onSuccess: (r, runId) => {
      qc.setQueryData<RunStack>(factoryKeys.stack(runId), (old) =>
        old ? { ...old, state: r.state } : old,
      );
    },
    onSettled: (_r, _e, runId) =>
      qc.invalidateQueries({ queryKey: factoryKeys.stack(runId) }),
    meta: QUIET,
  });
}

export function useStartStack() {
  return useStackMutation("start");
}

export function useStopStack() {
  return useStackMutation("stop");
}
