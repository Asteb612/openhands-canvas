/**
 * Factory fork: the conversation's "Git actions" menu in a factory ticket conversation.
 *
 * Upstream's actions prefill a prompt asking the agent to push or open a PR with its own
 * git credentials, which factory agents never have (the orchestrator alone holds the
 * GitHub token). In a ticket conversation they map to the factory skills instead:
 * `/push` (orchestrator `factory_push`) and `/pr` (orchestrator `factory_create_pr`, a
 * draft PR). The branch and its base are the orchestrator's (factory/<ticket>-…): no
 * "pull" or "new branch" there. Commit stays upstream's (the agent commits itself).
 */
import { useOptionalConversationId } from "#/hooks/use-conversation-id";
import { useConversationRun } from "./run-status";

export interface FactoryGitActions {
  push: string;
  createPr: string;
}

export const FACTORY_GIT_ACTIONS: FactoryGitActions = {
  push: "/push",
  createPr: "/pr",
};

/** The factory mapping when the conversation is a factory ticket's; null otherwise. */
export function useFactoryGitActions(): FactoryGitActions | null {
  const { conversationId } = useOptionalConversationId();
  const run = useConversationRun(conversationId ?? undefined);
  return run ? FACTORY_GIT_ACTIONS : null;
}
