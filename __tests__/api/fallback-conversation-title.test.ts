import { describe, expect, it } from "vitest";
import { fallbackConversationTitle } from "#/api/conversation-service/agent-server-conversation-service.api";

describe("fallbackConversationTitle", () => {
  it("returns null for an empty or missing message", () => {
    expect(fallbackConversationTitle(undefined)).toBeNull();
    expect(fallbackConversationTitle("   ")).toBeNull();
  });

  it("keeps a short message as is, trimmed", () => {
    expect(fallbackConversationTitle("  Corrige le build  ")).toBe(
      "Corrige le build",
    );
  });

  it("truncates to 50 characters like the agent-server fallback", () => {
    const title = fallbackConversationTitle("x".repeat(80));
    expect(title).toHaveLength(50);
    expect(title?.endsWith("...")).toBe(true);
  });
});
