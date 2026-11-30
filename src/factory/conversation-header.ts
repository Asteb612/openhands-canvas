/**
 * The command center's project backend is a gateway (/factory-api/agents/<project>) in
 * front of the project's shared Agent Server and its runs' sandboxes. Most conversation
 * calls carry their conversation in the path (/api/conversations/<id>/..., including the
 * runtime routes for files, bash, git and vscode). A few do not (the user's home, hooks,
 * skills of a conversation's directory): while a conversation is open, requests to the
 * gateway carry its id in `X-Conversation-Id`, so the gateway sends them to the server
 * that owns the conversation. Requests to anything else are left untouched.
 */

export const CONVERSATION_HEADER = "X-Conversation-Id";
const GATEWAY_PATH = "/factory-api/agents/";
const CONVERSATION_ROUTE = /\/conversations\/([0-9a-fA-F-]{32,36})(?:[/?#]|$)/;

/** The conversation open in the app at this pathname (null: none). */
export function openConversationId(pathname: string): string | null {
  return CONVERSATION_ROUTE.exec(pathname)?.[1] ?? null;
}

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

/** The request's init with the header added, or undefined to leave the request as it is. */
export function withConversationHeader(
  input: RequestInfo | URL,
  init: RequestInit | undefined,
  pathname: string,
): RequestInit | undefined {
  const id = openConversationId(pathname);
  if (!id || !requestUrl(input).includes(GATEWAY_PATH)) return undefined;
  const headers = new Headers(
    init?.headers ??
      (typeof input === "object" && "headers" in input
        ? input.headers
        : undefined),
  );
  if (headers.has(CONVERSATION_HEADER)) return undefined;
  headers.set(CONVERSATION_HEADER, id);
  return { ...init, headers };
}

let installed = false;

/** Wraps `fetch` once (idempotent). */
export function installConversationHeader(win: Window = window): void {
  if (installed || typeof win.fetch !== "function") return;
  installed = true;
  const original = win.fetch.bind(win);
  // eslint-disable-next-line no-param-reassign -- wrapping the window's fetch is the point
  win.fetch = (input: RequestInfo | URL, init?: RequestInit) =>
    original(
      input,
      withConversationHeader(input, init, win.location.pathname) ?? init,
    );
}
