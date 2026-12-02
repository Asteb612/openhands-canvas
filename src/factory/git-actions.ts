/**
 * Factory fork: the conversation's "Git actions" menu in a factory ticket conversation.
 *
 * The agent pushes natively (`git push` over SSH, with the project's key: project page,
 * "Git" section), so commit, pull, push and new branch stay upstream's prompts. Only
 * "Create PR" maps to the factory skill `/pr` (orchestrator `factory_create_pr`, a draft
 * PR): the agent has no GitHub API token, the orchestrator alone holds it.
 */
import { useOptionalConversationId } from "#/hooks/use-conversation-id";
import { useConversationRun } from "./run-status";

export interface FactoryGitActions {
  createPr: string;
}

export const FACTORY_GIT_ACTIONS: FactoryGitActions = {
  createPr: "/pr",
};

/** The factory mapping when the conversation is a factory ticket's; null otherwise. */
export function useFactoryGitActions(): FactoryGitActions | null {
  const { conversationId } = useOptionalConversationId();
  const run = useConversationRun(conversationId ?? undefined);
  return run ? FACTORY_GIT_ACTIONS : null;
}
