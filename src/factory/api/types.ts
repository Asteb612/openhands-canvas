/** Types of the factory orchestrator API (packages/orchestrator/src/api/routes.ts). */

export type NodeType =
  | "trigger"
  | "agent"
  | "review"
  | "check"
  | "command"
  | "human"
  | "router"
  | "git"
  | "wait"
  | "note"
  | "end";

export interface WorkflowNode {
  id: string;
  type: NodeType;
  label?: string;
  maxVisits?: number;
  board?: string;
  timeoutMinutes?: number;
  /** The step needs the ticket's dev stack: it takes a stack place or waits for one. */
  stack?: boolean;
  config: Record<string, unknown>;
}

export interface WorkflowEdge {
  from: string;
  port: string;
  to: string;
}

export interface WorkflowDefinition {
  schema: 1;
  name: string;
  description: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  settings: {
    onExisting: "ignore" | "restart";
    cancelOnLabelRemoved: boolean;
    cancelOnIssueClosed: boolean;
    speckit: boolean;
  };
  layout: Record<string, { x: number; y: number }>;
}

export interface WorkflowSummary {
  /** "template" (shared library) or the project id. */
  scope: string;
  id: string;
  /** Differs from its origin (edited built-in template / project copy edited since). */
  customised?: boolean;
  /** Project copy: the template it came from ("<templateId>@<version>"). */
  source?: string | null;
  /** Project copy: a newer version of its template is available. */
  templateUpdate?: { templateId: string; from: number; to: number } | null;
  name: string;
  description: string;
  builtin: boolean;
  archived: boolean;
  latestVersion: number;
  updatedAt: string;
  /** Trigger configs of the latest version (cards, detail page). */
  triggers?: TriggerSummary[];
  /** Runs on a schedule, without a GitHub issue. */
  scheduled?: boolean;
  nextRunAt?: string | null;
  /** Project workflows: last 30 days and the last run. */
  activity?: WorkflowActivity | null;
}

export type TriggerSummary =
  | { kind: "label"; label: string; projectStatus?: string }
  | { kind: "project_status"; status: string }
  | { kind: "comment_command"; command: string }
  | { kind: "manual" }
  | { kind: "cron"; cron: string; timezone: string; issueTitle: string }
  | { kind: "schedule"; cron: string; timezone: string }
  | { kind: "chain"; workflowId: string; result: string };

export interface WorkflowActivity {
  runs: number;
  completed: number;
  failed: number;
  avgSeconds: number | null;
  last: { id: number; state: string; at: string; seconds: number };
}

export interface WorkflowVersion {
  version: number;
  createdBy: string;
  comment: string;
  createdAt: string;
}

export interface Problem {
  node?: string;
  edge?: { from: string; port: string };
  message: string;
}

export interface ValidationResponse {
  ok: boolean;
  problems: Problem[];
  ports: Record<string, { ports: string[]; optional: string[] }>;
}

export interface CatalogEntry {
  type: NodeType;
  label: string;
  family: string;
  description: string;
}

export interface NodeTypesResponse {
  catalog: CatalogEntry[];
  templateVars: readonly string[];
  conditionFields: readonly string[];
}

export const NOTIFY_KINDS = ["human", "failed", "quota", "completed"] as const;
export type NotifyKind = (typeof NOTIFY_KINDS)[number];

/** Dashboard column: a run goes to the first column whose filters all match. */
export interface BoardColumn {
  id: string;
  title: string;
  hint?: string;
  /** Run states (empty = any). */
  states?: string[];
  /** "workflowId/nodeId" or "*\/nodeId" (empty = any). */
  nodes?: string[];
  nodeTypes?: string[];
}

export interface ProjectPause {
  by: string;
  at: string;
  reason: string;
}

export interface ProjectSettings {
  notify: { events: NotifyKind[]; topicEnv?: string };
  paused?: ProjectPause | null;
  columns?: BoardColumn[];
  /** Set through PUT /projects/:id/docker (kept by the settings endpoint). */
  docker?: {
    sidecarMemory?: string;
    containerMemory?: string;
    stackSlots?: number;
    stackIdleMinutes?: number;
  };
}

/** Docker resources of a project's agent pod (GET /projects/:id/docker). */
export interface ProjectDocker {
  enabled: boolean;
  /** The Docker sidecar publishes its status (it applies what is set). */
  resizable: boolean;
  /** Terraform: default cap of the containers (memDefault) and the pod limit. */
  default: string | null;
  podLimit: string | null;
  /** Most that can be set: pod limit minus the daemon's margin. */
  max: string | null;
  sidecarMemory: string | null;
  containerMemory: string | null;
  containerMemoryDefault: string;
  /** Tickets whose stack may run at once (null = default); older orchestrators omit it. */
  stackSlots?: number | null;
  stackSlotsDefault?: number;
  /** Idle minutes before the orchestrator stops a ticket's stack (null = default, 0 = never); older orchestrators omit it. */
  stackIdleMinutes?: number | null;
  stackIdleMinutesDefault?: number;
  live: {
    /** Applied cap (null = none), where it comes from, usage in bytes. */
    limit: string | null;
    source: "owner" | "default" | "max";
    current: number;
    oomKills: number;
    at: number;
  } | null;
  liveError: string | null;
}

export interface FactoryProject {
  id: string;
  name: string;
  repo: string | null;
  /** ok: running; inactive: `active: false` in its file; error: left out (see `error`). */
  status: "ok" | "inactive" | "error";
  error: string | null;
  active: boolean;
  subscription: string | null;
  /** shared: the project's agent pod; sandbox: one sandbox per run (older orchestrators omit it). */
  runtime?: "shared" | "sandbox";
  paused: ProjectPause | null;
  /** Canvas backend of the project's Agent Server in the command center. */
  backend: { id: string; path: string };
  defaultWorkflow: string | null;
  enabledWorkflows: string[];
  /** Names a command node may run. */
  commands: string[];
  /** The full catalogue (projects/<id>.yaml): how to install, test, run the project. */
  commandList?: ProjectCommand[];
  /** Docker daemon in the project's agent pod (Kata VM sidecar). */
  docker?: boolean;
  /** Dev stack preview for manual tests (deploy.preview): a path of the command center host. */
  preview?: { url: string; port: number } | null;
  settings?: ProjectSettings;
  config?: {
    defaultBranch: string;
    concurrency: number;
    labels: Record<string, unknown>;
    githubProject: boolean;
  } | null;
}

export interface SubscriptionStatus {
  id: string;
  label: string;
  projects: string[];
  suspendedUntil: string | null;
  last: {
    at: string;
    message: string;
    project: string;
    issue: number | null;
    until: string;
  } | null;
}

export interface FactoryStatus {
  control: {
    paused: boolean;
    by: string | null;
    at: string | null;
    reason: string;
  };
  subscriptions: SubscriptionStatus[];
  projects: {
    id: string;
    status: FactoryProject["status"];
    paused: ProjectPause | null;
    active: number;
    concurrency: number;
  }[];
  push: boolean;
  capacity: { global: number | null; active: number };
}

export interface ReviewData {
  run: {
    id: number;
    project: string;
    kind?: "issue" | "scheduled";
    issue: number | null;
    title: string;
    prNumber: number | null;
    conversationId: string | null;
    workflow: string;
  };
  node: {
    id: string;
    label: string;
    title: string;
    what: string;
    instructions: string;
    outcomes: {
      id: string;
      label: string;
      kind: string;
      requireComment: boolean;
    }[];
  };
  files: ReviewFile[];
  /** Triage of a code review (human node with findingsFrom): its latest findings. */
  findings?: { node: string; summary: string; items: ReviewFinding[] };
}

/** One finding of the code review, numbered for the triage. */
export interface ReviewFinding {
  id: number;
  severity: "important" | "nit";
  category?: string;
  file?: string;
  line?: number;
  summary: string;
  fix?: string;
}

/**
 * A file shown at a human node (GET /runs/:id/review): the node's files, then the UI
 * mockups the agent left in specs/mockups/. `kind`, `encoding`, `mime` and `mockup` come
 * from orchestrators that know mockups; older ones send path/content/truncated only.
 */
export interface ReviewFile {
  path: string;
  /** utf8 text, or base64 when `encoding` is "base64" (images); null: absent or too large. */
  content: string | null;
  truncated: boolean;
  kind?: "markdown" | "html" | "image" | "text";
  encoding?: "utf8" | "base64";
  mime?: string;
  mockup?: boolean;
}

export interface NodeStats {
  node: string;
  entries: number;
  runs: number;
  medianSeconds: number | null;
  avgSeconds: number | null;
  maxSeconds: number | null;
  loops: number;
  failedHere: number;
  activeHere: number;
}

export interface WorkflowStats {
  runs: number;
  byState: Record<string, number>;
  medianCompletedSeconds: number | null;
  nodes: NodeStats[];
}

export interface FactoryRun {
  id: number;
  project: string;
  /** "scheduled": a scheduled workflow's run, without a GitHub issue. */
  kind?: "issue" | "scheduled";
  issue: number | null;
  title: string;
  state: string;
  workflow: string;
  version: number;
  node: string | null;
  prNumber: number | null;
  conversationId: string | null;
  /** Its sandbox (runtime "sandbox"); released: removed or paused after the run, archived. */
  sandbox?: { id: string; released: boolean } | null;
  updatedAt: string;
  workflowName?: string;
  nodeLabel?: string | null;
  nodeType?: string | null;
  repo?: string | null;
  priority?: number;
  labels?: string[];
  branch?: string | null;
  failureMessage?: string | null;
  nodeEnteredAt?: string | null;
  createdAt?: string;
}

/** Where workflows live: the shared template library, or one project's own workflows. */
export type WorkflowScope =
  { kind: "template" } | { kind: "project"; project: string };

export const TEMPLATE_SCOPE: WorkflowScope = { kind: "template" };

export type CommandKind = "setup" | "check" | "run" | "other";

export interface ProjectCommand {
  name: string;
  run: string;
  description: string;
  kind: CommandKind;
  timeoutSeconds: number;
  /** Why it cannot run in the agent pod; null when it can. */
  unavailable: string | null;
}

/** Claude subscription token of a sandbox-runtime project: metadata only, never the value. */
export interface SubscriptionToken {
  set: boolean;
  by: string | null;
  at: string | null;
  /** About a year after it was pasted: an estimate (the real expiry is not known). */
  estimatedExpiry: string | null;
  estimate: true;
  /** The sandbox service's own record (null: none, or unreachable: see serviceError). */
  service?: { setAt: string; expiresAt: string | null } | null;
  serviceError?: string | null;
}

export type SandboxState = "starting" | "ready" | "paused" | "failed";

export interface ProjectSandbox {
  id: string;
  template: string;
  state: SandboxState;
  run: number | null;
  createdAt: string;
  leaseUntil: string | null;
  deadline: string;
  error: string | null;
}

export interface SandboxPool {
  size: number;
  ready: number;
  starting: number;
  failed: number;
}

export interface ProjectSandboxes {
  runtime: "shared" | "sandbox";
  template: string | null;
  sandboxes: ProjectSandbox[];
  pools: Record<string, SandboxPool> | null;
}

/** A run's sandbox (GET /runs/:id/sandbox). */
export interface RunSandbox {
  sandboxId: string | null;
  released: boolean;
  releasedAt: string | null;
  state: SandboxState | null;
  leaseUntil: string | null;
  conversationId: string | null;
  archived: boolean;
}

export interface SandboxArchive {
  manifest: {
    run?: number;
    at?: string;
    conversations?: string[];
    files?: string[];
    workspace?: string;
  };
  conversation?: string;
  events?: unknown;
}

/** State of a ticket's dev stack (GET /runs/:id/stack). */
export type StackState =
  "running" | "starting" | "stopped" | "absent" | "unavailable";

export interface RunStack {
  state: StackState;
  /** Why it is unavailable or why it stopped / failed to start. */
  reason?: string;
  containers: { name: string; state: string }[];
  /** ISO: since when it is in this state. */
  since?: string;
  startedBy?: "user" | "orchestrator" | "agent";
  /** ISO: when the orchestrator will stop it if still idle (null = never). */
  idleStopAt?: string | null;
  preview?: string;
  /** Last lines of the start log. */
  log?: string;
}

/** SSH key of a project (public part and metadata only: the private key never comes back). */
export interface ProjectSshKey {
  publicKey: string;
  /** "SHA256:…" */
  fingerprint: string;
  /** "ssh-ed25519", "ssh-rsa", … */
  type: string;
  source: "generated" | "imported";
  by: string;
  at: string;
}

/** Git settings of a project: the agent's identity and the SSH key it pushes with. */
export interface ProjectGit {
  /** null: the default identity. */
  userName: string | null;
  userEmail: string | null;
  sshKey: ProjectSshKey | null;
  /** "git@github.com:<owner>/<repo>.git" */
  remote: string;
  /** The repo's GitHub deploy keys page. */
  deployKeysUrl: string;
  /** false when the project's runtime cannot hold secrets (no sandbox service). */
  available: boolean;
}
