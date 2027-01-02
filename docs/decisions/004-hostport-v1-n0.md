# ADR-004 — HostPort V1 contract proposal (N0)

Status: implemented as an isolated contract proposal; awaiting shell integration review. Date: 2027-01-02.

## Boundary

The renderer sends data across a narrow `HostPortV1` boundary. The core Blood 0.0.30 WASM continues to decide task transitions, workspace bounds and local mission transitions. The browser preview stays independently usable and unchanged. N0 is an in-memory adapter for contract tests, **not** a native runtime, durable state store, authenticated broker, browser integration, security sandbox or executable agent system. Nothing in N0 starts programs, reads files, contacts services or creates native approvals.

- `contracts/protocol.mjs`: exact request schema, stable error enumeration, capability IDs; request maximum 65,536 UTF-8 bytes except note body mutations (655,360 bytes, allowing 100,000 UTF-16 units even when JSON-escaped); JSON depth <=32; duplicate keys, reserved IDs, unknown fields, malformed text, unknown methods and unsupported protocol versions rejected. Current version 1.0 only; no fallback.
- `contracts/host-port-v1.d.ts`: serializable request and response types, with method names retained in the envelope. The transport returns structured results, not arbitrary code. Function names in the envelope equal the proposed host methods; a future typed UI facade may wrap `send`.
- `contracts/import-preview.mjs`: data-only import of v1/v2 preview backups, max 16 MiB UTF-8; strict existing schema and collection limits; validates all IDs globally. The shell uses decimal 16 MB; the importer accepts up to 16 MiB (a superset). Leading underscore and hyphen IDs are preserved. Reserved legacy IDs must first be migrated by the shell, and archives with unpaired UTF-16 surrogates are refused without modifying the original. A later native migration must provide an explicit repair/export path for such archives, not silently replace text. Legacy scope bits 1/2 become *requested* note/task read capabilities; bits 4/8 are removed and reported. All reviewed/queued missions become drafts, imported agent records become unconnected metadata, and all grant/authorization fields are discarded. Never import a capability from an unknown or shell bit. No overwrite of existing storage. This is not a change to the current shell's import limit.
- `contracts/fake-host.mjs`: in-memory semantics only; takes a preview archive and deterministic Blood policy exports, no OS calls. Returns a detached snapshot, validates actual revision, scopes mutations to one workspace, rejects cross-workspace task IDs. Whole candidate state is bounded and committed only on success; no fake native approvals. Request IDs correlate responses, not authentication or durable idempotency. `stateCommit` and `draftMission` require the current global revision; retry after a successful mutation is a conflict, not execution replay.

## Wire examples

```json
{"protocol":{"major":1,"minor":0},"requestId":"req-1","method":"info","params":{}}
```

```json
{"ok":true,"requestId":"req-1","result":{"protocol":{"major":1,"minor":0},"mode":"offline-fake","supportedMethods":["info","workspaceList","stateRead","stateCommit","draftMission"],"nativeExecution":false}}
```

| Method | Input | N0 behavior |
| --- | --- | --- |
| info | empty | Explicit fake mode, supported method list, nativeExecution=false |
| workspaceList | empty | Local workspace summaries |
| stateRead | empty | Detached versioned local fixture state (trusted local owner only; not an agent-facing capability) |
| stateCommit | workspaceId, expectedRevision, change | Local workspace lifecycle, task and note edits, disconnected adapter metadata and inert mission lifecycle; optimistic global revision; Blood checks bounds and transitions |
| draftMission | workspaceId, expectedRevision, title, adapterId, capabilities | Read-only note/task request recorded as draft, no granted authority |
| pickResource | intent: read/write | UNSUPPORTED |
| launchApp | appId | UNSUPPORTED |
| requestReview | workspaceId, missionId, expectedRevision | UNSUPPORTED |
| decideReview | reviewId, allow-once/deny | UNSUPPORTED |
| cancelOperation / operationStatus | operationId | UNSUPPORTED |

Error envelope: `{ok:false,requestId:string|null,error:{code,message}}`. Error codes are fixed: UNSUPPORTED, NOT_AUTHORIZED, REVIEW_REQUIRED, EXPIRED, CANCELLED, CONFLICT, RATE_LIMITED, INVALID_INPUT, UNAVAILABLE. A native `reviewId` does not yet exist. The fake never relies on a request to identify a trusted principal or assert an approval. No path, command, URL, token, credentials, grant ID or approval flag accepted as renderer authority. Resource handles and actual approvals will be broker-generated in N2. Native response schema, wire framing and size limits will be negotiated/reviewed before real transport; N0's state cap is not a native IPC promise.

## Shell compatibility (2027-01-02)

- New note writes use up to 100,000 UTF-16 code units, matching the shell, with well-formed Unicode required on the wire. The absolute JSON limit is 640 KiB; only note-body mutations may exceed 64 KiB. This is a bounded draft contract, not the future native IPC transport limit.
- Note IDs and timestamps are host-generated. Markdown note reading uses the existing state snapshot; titles derive from the content as in the shell. Task deletion and mission discard return an opaque host-generated undo ID; the fake retains at most 20 in-memory typed tombstones. Restore must use the original workspace and current revision and consumes the token only after a successful state commit. No renderer-supplied task payload is accepted. The fake does not persist undo across sessions.
- Workspace create/rename/select/delete maintain a valid selected workspace and forbid deleting the last one. Deletion removes that workspace’s in-memory undo tokens. Adapter registration/removal is disconnected metadata only (no process, provider credentials or grants). Local mission review/queue follows Blood mission_next; it is explicitly not an approval or dispatch. Mission discard uses the shared bounded, typed undo history and restoration always returns to draft. Portable export and durable transaction history remain separate upcoming contracts. The browser shell remains on its own data model.
- Shell backup edit limits (4 MB) and native store limits are independent: this fake caps its own serialized state at 16 MiB; future native storage and native backup formats need their own atomicity, size and migration tests.

## Ecosystem evidence and promotion gates

The MIT-licensed [Switchblade architecture](https://github.com/anomalyco/switchblade/blob/dev/docs/ARCHITECTURE.md) uses replaceable OS services with live/demo/test variants. This supports our contract-first direction; no source was imported. The N1 lab will compare a native Blood UI panel with a Rust/Tauri host reusing the approved preview, without committing to a rewrite.

## Promotion gates and limits

- N0: review the wire semantics with shell implementer, then integrate independently tested contract; no merge from this branch without review. V0.1/v0.3 smoke and Blood byte parity are checks for non-regression, not native validation.
- N1: real desktop window in disposable Linux VM; local transactional state, offline behavior, XDG storage; no elevated service or arbitrary process command.
- N2: authenticated IPC, independent Blood/native policy, opaque expiring scoped grants, journal, revoke/cancel, isolation and resource limits. Treat all renderer and adapter data as untrusted. Real host must authorize and filter workspace access; the fixture's global read is **not** authorization. Require parser parity, no alternate interpretation of duplicate keys, hard message/response bounds, and separate native tests.
- Orla/Coucou optional; initially explicit human launch and read-only status, no provider lock-in, no personal profiles, secrets or unapproved network effects. External programs/agents remain disabled until security and isolation gates pass.

## Test

`node --test scripts/*.test.mjs tests/contracts/*.test.mjs`

Run the current shell's own Chromium QA separately, not as a substitute for contract tests. All fixture content is synthetic. Native persistence, round-trip native archives, concurrent processes, real grants and platform isolation remain unimplemented.
