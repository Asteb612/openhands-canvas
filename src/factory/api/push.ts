/** Web Push of the orchestrator (GET /push, subscriptions of this browser). */
import { useQuery } from "@tanstack/react-query";
import { factoryFetch, QUIET } from "./client";

export interface PushInfo {
  enabled: boolean;
  publicKey: string | null;
}

export function usePushInfo() {
  return useQuery({
    queryKey: ["factory", "push"],
    queryFn: () => factoryFetch<PushInfo>("/push"),
    staleTime: 5 * 60_000,
    meta: QUIET,
  });
}

export interface PushKeys {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export const savePushSubscription = (s: PushKeys) =>
  factoryFetch<{ ok: true; id: number }>("/push/subscriptions", {
    method: "POST",
    body: s,
  });

export const deletePushSubscription = (endpoint: string) =>
  factoryFetch<{ ok: true; removed: boolean }>("/push/subscriptions", {
    method: "DELETE",
    body: { endpoint },
  });

export const testPush = (endpoint: string) =>
  factoryFetch<{ ok: boolean; sent: number }>("/push/test", {
    method: "POST",
    body: { endpoint },
  });
