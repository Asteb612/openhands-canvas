import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { factoryFetch, QUIET } from "./client";

/** One question of a `factory_ask` call (orchestrator questions/service.ts). */
export interface AskedQuestion {
  header: string;
  question: string;
  options: { label: string; description: string }[];
  multiSelect: boolean;
  recommended?: string;
}

export interface QuestionAnswer {
  choices: string[];
  other?: string;
}

/** A `factory_ask` call: 1 to 4 questions of an agent to the owner. */
export interface FactoryQuestion {
  id: number;
  runId: number;
  project: string;
  conversationId: string | null;
  context: string | null;
  questions: AskedQuestion[];
  status: "open" | "answered" | "superseded";
  answers: QuestionAnswer[] | null;
  comment: string | null;
  answeredBy: string | null;
  askedAt: string;
  answeredAt: string | null;
  delivered: boolean;
  deliveryError: string | null;
  issue?: number | null;
  title?: string;
  runState?: string;
  node?: string | null;
}

export const questionKeys = {
  all: ["factory", "questions"] as const,
  list: (project: string | undefined, state: string) =>
    ["factory", "questions", project ?? "", state] as const,
};

/** Questions of a project (open by default), polled. */
export function useQuestions(
  project: string | undefined,
  state: "open" | "answered" | "all" = "open",
) {
  return useQuery({
    queryKey: questionKeys.list(project, state),
    queryFn: () =>
      factoryFetch<{ questions: FactoryQuestion[] }>(
        `/questions?state=${state}${project ? `&project=${encodeURIComponent(project)}` : ""}`,
      ).then((r) => r.questions),
    enabled: !!project,
    refetchInterval: 15_000,
    retry: false,
    meta: QUIET,
  });
}

export function useAnswerQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: {
      id: number;
      answers: QuestionAnswer[];
      comment?: string;
    }) =>
      factoryFetch<{
        ok: true;
        delivered: boolean;
        error?: string;
        question: FactoryQuestion;
      }>(`/questions/${v.id}/answer`, {
        method: "POST",
        body: { answers: v.answers, comment: v.comment || undefined },
      }),
    onSettled: () => qc.invalidateQueries({ queryKey: questionKeys.all }),
    meta: QUIET,
  });
}
