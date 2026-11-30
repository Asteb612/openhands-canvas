import { describe, expect, it, vi } from "vitest";
import {
  installConversationHeader,
  openConversationId,
  withConversationHeader,
} from "#/factory/conversation-header";

const ID = "45243d01-eebb-4b87-a810-e73d4c3f47e4";
const GW = "https://factory.example/factory-api/agents/autoriz";

describe("conversation header for the project gateway", () => {
  it("finds the open conversation in the app's path", () => {
    expect(openConversationId(`/canvas/conversations/${ID}`)).toBe(ID);
    expect(openConversationId(`/conversations/${ID}/files`)).toBe(ID);
    expect(openConversationId("/conversations")).toBeNull();
    expect(openConversationId("/factory/tickets")).toBeNull();
  });

  it("adds the open conversation to gateway requests only", () => {
    const init = withConversationHeader(
      `${GW}/api/hooks`,
      { method: "POST", headers: { "content-type": "application/json" } },
      `/conversations/${ID}`,
    );
    const h = new Headers(init!.headers);
    expect(h.get("X-Conversation-Id")).toBe(ID);
    expect(h.get("content-type")).toBe("application/json");
    expect(init!.method).toBe("POST");
    // Other hosts (the orchestrator API, a project's direct Agent Server): untouched.
    expect(
      withConversationHeader(
        "/factory-api/projects",
        undefined,
        `/conversations/${ID}`,
      ),
    ).toBeUndefined();
    expect(
      withConversationHeader(
        "https://factory.example/agents/autoriz/api/hooks",
        undefined,
        `/conversations/${ID}`,
      ),
    ).toBeUndefined();
    // No conversation open: untouched.
    expect(
      withConversationHeader(`${GW}/api/settings`, undefined, "/settings"),
    ).toBeUndefined();
    // Request objects keep their own headers.
    const req = new Request(`${GW}/api/file/home`, { headers: { a: "1" } });
    const fromReq = new Headers(
      withConversationHeader(req, undefined, `/conversations/${ID}`)!.headers,
    );
    expect(fromReq.get("a")).toBe("1");
    expect(fromReq.get("X-Conversation-Id")).toBe(ID);
  });

  it("wraps fetch once", async () => {
    const calls: [RequestInfo | URL, RequestInit | undefined][] = [];
    const fake = {
      fetch: vi.fn(async (i: RequestInfo | URL, n?: RequestInit) => {
        calls.push([i, n]);
        return new Response("{}");
      }),
      location: { pathname: `/canvas/conversations/${ID}` },
    } as unknown as Window;
    installConversationHeader(fake);
    installConversationHeader(fake);
    await fake.fetch(`${GW}/api/skills`, { method: "POST" });
    expect(calls).toHaveLength(1);
    expect(new Headers(calls[0][1]!.headers).get("X-Conversation-Id")).toBe(ID);
  });
});
