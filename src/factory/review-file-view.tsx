/**
 * One file of a human review, rendered by its type: markdown, the agent's UI mockups
 * (specs/mockups/: HTML pages and PNG/JPG/SVG images), or plain text.
 *
 * Mockups are untrusted agent output. HTML goes into an iframe through `srcdoc` with
 * `sandbox="allow-scripts"` only: no same origin (it cannot reach Canvas, its cookies or
 * storage), no forms, popups or top navigation; a CSP meta also blocks every network
 * request (mockups are self-contained). Images, SVG included, are `<img>` data URLs,
 * where SVG scripts never run.
 */
import { MarkdownRenderer } from "#/components/features/markdown/markdown-renderer";
import type { ReviewFile } from "./api";
import { useFactoryT } from "./i18n";

export type ReviewKind = NonNullable<ReviewFile["kind"]>;

/** Exactly this, nothing more: see the header. */
export const MOCKUP_SANDBOX = "allow-scripts";

const IMAGE_MIME: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
};

const MOCKUP_CSP =
  "default-src 'none'; img-src data: blob:; media-src data: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src data:";

const ext = (path: string) => path.split(".").pop()?.toLowerCase() ?? "";

/** The orchestrator's kind, else guessed from the extension (older orchestrators). */
export function reviewKind(f: Pick<ReviewFile, "path" | "kind">): ReviewKind {
  if (f.kind) return f.kind;
  const e = ext(f.path);
  if (IMAGE_MIME[e]) return "image";
  if (e === "html" || e === "htm") return "html";
  if (e === "md") return "markdown";
  return "text";
}

/** Shown in the panel itself, even where other files open in Canvas' file viewer. */
export function isVisual(f: Pick<ReviewFile, "path" | "kind">): boolean {
  const k = reviewKind(f);
  return k === "html" || k === "image";
}

/** data: URL of a base64 image, for known image types only; null otherwise. */
export function imageSrc(f: ReviewFile): string | null {
  if (f.content == null || f.encoding !== "base64") return null;
  const mime = f.mime ?? IMAGE_MIME[ext(f.path)];
  if (!mime || !Object.values(IMAGE_MIME).includes(mime)) return null;
  if (!/^[A-Za-z0-9+/=]*$/.test(f.content)) return null;
  return `data:${mime};base64,${f.content}`;
}

/** The page with a no-network CSP first (after the doctype, to keep standards mode). */
export function mockupSrcDoc(html: string): string {
  const meta = `<meta http-equiv="Content-Security-Policy" content="${MOCKUP_CSP}">`;
  const doctype = /^\s*<!doctype[^>]*>/i.exec(html);
  return doctype
    ? `${doctype[0]}${meta}${html.slice(doctype[0].length)}`
    : `${meta}${html}`;
}

export function ReviewFileView({ file }: { file: ReviewFile }) {
  const t = useFactoryT();
  const kind = reviewKind(file);
  if (file.content == null)
    return (
      <p className="text-muted">
        {file.truncated ? t("fileTooLarge") : t("fileMissing")}
      </p>
    );
  if (kind === "image") {
    const src = imageSrc(file);
    if (!src) return <p className="text-muted">{t("fileMissing")}</p>;
    return (
      <img
        src={src}
        alt={file.path}
        className="mx-auto max-w-full rounded border border-border bg-white"
        data-testid="review-image"
      />
    );
  }
  if (kind === "html")
    return (
      <iframe
        title={t("mockupFrame", { path: file.path })}
        sandbox={MOCKUP_SANDBOX}
        srcDoc={mockupSrcDoc(file.content)}
        referrerPolicy="no-referrer"
        className="aspect-video w-full rounded border border-border bg-white"
        data-testid="review-mockup-frame"
      />
    );
  return (
    <>
      {kind === "markdown" ? (
        <MarkdownRenderer content={file.content} includeStandard />
      ) : (
        <pre className="whitespace-pre-wrap font-mono text-xs">
          {file.content}
        </pre>
      )}
      {file.truncated && (
        <p className="mt-2 text-xs text-muted">{t("truncated")}</p>
      )}
    </>
  );
}
