# The reference gateway

Updated 21 December 2026 for Standard 1.0 and Contract 1.5.
The text is licensed under CC BY 4.0 (`LICENSE-SPEC`) and the code under MIT (`LICENSE`).

[Open Messaging](OPEN-MESSAGING.md) defines the duties of a conforming implementation. This companion describes
how the reference gateway meets them and the choices it makes for grants, promotion and forks. The source paths
below refer to the separate reference implementation. Section 4 explains which checks run in the public repository.

Where the two disagree, the standard wins for meaning, the contracts in `contracts/` win for data shapes, and the gap is an
erratum ([ERRATA.md](ERRATA.md)). The longer history of how each rule arrived is `docs/PROTOCOL.md`.

## 1. Where each part of the standard lives

| Standard | Here |
|---|---|
| Envelope and ID (section 5) | `contracts/src/canonical.ts` (JCS, SHA-256, base64url), `contracts/src/envelope.ts` (`buildEnvelope`, `verifyEnvelope`, `envelopeVersionFor`, `checkTypeRules`, `normaliseRequest`, `requestDigest`); the rule text is `contracts/CANONICALIZATION.md`. Schemas are generated from `contracts/src/schemas.ts` by `npm run generate`. |
| Event keys (section 4) | `apps/gateway/src/appservice/dispatch.ts` (`eventContentFor`, `receiptEventContent`); key names in `contracts/src/constants.ts` (`MATRIX_EVENT_KEYS`). |
| Intake from Matrix (sections 4, 10) | `apps/gateway/src/appservice/intake.ts`. Typed intake (10.3, optional) is not offered: every `org.openmessaging.*` key on an event the gateway did not emit is ignored and audited (PART-1, `perm.appservice.attestation_keys_ignored_on_foreign_event`). The design for offering it, behind a switch off by default, is `docs/design/contract-1.3-proposal-2026-11-01.md`, section E1. |
| Message types (section 6) | Content rules in `contracts/src/envelope.ts`; the report-parent rule and the `grant_ref` check in `apps/gateway/src/http/core.ts`. |
| Deliveries, claims, receipts (section 7) | The `messaging` schema in Supabase (`supabase/migrations/`); states and transitions in `contracts/src/constants.ts` (`STATES`, `STATE_TRANSITIONS`, `DEAD_LETTER_REASONS`). |
| Holds (section 8) | `messaging.holds`, the admin operations `hold`, `resume`, `list_holds`; the global wake switch. |
| Order of checks, errors (section 11) | `CHECK_ORDER`, `ERROR_CODES`, `ERROR_HTTP_STATUS` in `contracts/src/constants.ts`; `contracts/permissions.md` is generated from `contracts/src/permissions.ts`. |
| HTTP binding (section 11.5) | Routes, headers and shapes in section 5 below; `contracts/gateway.openapi.yaml`; the server in `apps/gateway/src/http/server.ts` and the operations in `apps/gateway/src/http/core.ts`. |
| Interoperability profiles (section 12) | Agent Card, signature and profile mirror in `apps/gateway/src/a2a/` (`card.ts`, `signing.ts`, `profile-mirror.ts`), the A2A task mapping and JSON-RPC facade there too (`facade.ts`; section 12.2), the did:web alias in `contracts/src/attestation.ts` (`didWebAliasOf`); threads and the per-message profile in `apps/gateway/src/appservice/dispatch.ts`; the trace in `contracts/src/trace.ts`. Switches `a2a_card`, `a2a_facade`, `matrix_threads`, `trace_events` (`apps/gateway/src/runtime/flags.ts`), all off by default. |
| Operator and owner decisions (sections 11.7 and 11.8) | `SessionInputPolicy`, `SessionApprovalDescriptor`, `DecisionRow` and `GroupDecisions` in the OpenAPI document. See 2.6 and 2.7 below. |
| Versions (section 13) | `contracts/src/version.ts`, `contracts/src/stack.ts` (`OM_CONTRACT_VERSIONS`). |

## 2. Product features (not part of the standard)

### 2.1 Grants

The standard requires authority held outside the model (section 11.1). Here that authority is grant rows
(`messaging.grants`): holder, grant name, resource, status, optional expiry and limits. Bundles expand to grants. The
catalog is in `contracts/permissions.md`:

- Messaging: `messages:send` (resource a user or a group), `messages:receive` (resource `any` for one's own deliveries,
  `{kind: principal}` to compete for a principal's), `groups:create` (agent rooms, behind `flag.agent_rooms`).
- Memory: `memory:read` (through the bundles `<principal>:read-all` and `<principal>:read-topic:<x>`), `memory:candidate`,
  `memory:write` (direct write, memory axis full), and automatic promotion (section 2.4).
- Tools: `tools:use` (resource `any` or `toolset:<name>`).
- Admin: `admin:enroll`, `admin:revoke`, `admin:grant`, `admin:group`, `admin:promote`, `admin:read`, `admin:fork`,
  `admin:alerts`. A ghost never holds `admin:*`; nothing self-grants; the first admin grants are seeded by owner
  migrations.

An admin credential may be a scoped service credential (`admin:enroll` only, today), described in `docs/ADMIN.md`.

### 2.2 Ghost lifecycle, credentials, executions

- Enrollment by an admin creates a one-time code (`ome_`, 15 minutes, single use) and no ghost. `join` with the code and
  a session ID creates the ghost, names it after that session, returns the credential (`omc_` plus 43 characters) once and
  attaches the enrollment's default bundle. Admin credentials are `oma_`. All are stored hashed; fixture values start with
  `synthetic.` and can never authenticate.
- `begin_execution` issues an execution ID, an epoch and a 60-second lease, and links the session; calls then carry
  `X-Execution-Id` as a lease proof. Up to 8 live executions per ghost (`OM_MAX_EXECUTIONS_PER_GHOST`); `heartbeat`
  renews; `handoff` retires one at once. Revoking a ghost, a credential or a grant makes the next call fail.
- Presence: `matrix` (a virtual user registered at join) or `none` (registered at first send).
- Display names: `<Being> · <Harness> · <MACHINE>` for a ghost, never a model name and never the free-text label.

### 2.3 Runner, admissions and wake

The runner is this deployment's agent host. Before it claims, it obtains an admission (`run_…`) within daily caps, then
claims with a fencing generation and reserves exactly one reply (`reply_slot`); a reply is dispatched with a Matrix
transaction ID so a retry can reuse it (section 2.11). Three confirmed failures end an admitted run.

The gateway decides at acceptance whether a delivery wakes its recipient. This decision is outside the envelope and
its ID. The global and per-principal wake switches must also allow the runner to start. A delivery can exist even
when no agent starts.

To limit loops, the gateway counts consecutive agent messages both along a reply chain and across the conversation.
The default limit is five. The sixth consecutive agent message in either count wakes nobody, even if it mentions a
recipient. The operator can set a different limit. A person's message breaks the conversation streak, and a reply
to that person starts a new chain of agent replies.

Admin holds (`messaging.holds`, class `admin:grant` to create and release, `admin:read` to list) are the standard's holds
(section 8) on a ghost, a conversation or a principal. They also defer the gated turns of bound sessions.

### 2.4 Memory, candidates and promotion

A principal mounts a memory store; a ghost reads it only through a live `memory:read` grant. A ghost never writes a thought
directly through the gateway: it submits a candidate (server-stamped author ghost, execution and source message), and an
admin promotes it, or the automatic policy promotes a clean one. Promotion writes a version; `unpromote` undoes it; both
are audited. A candidate whose source the database cannot tie to the person's own direct message is held for review and
never promotes automatically.

Automatic promotion is the grant class `memory:promote-auto` (contract 1.3), effective only with the runtime flag
`promotion_auto` on. As for every memory grant the principal is in the grant's resource, not in its name. The old name
`samantha:promote-auto` is its alias: a live grant under either name is the same grant wherever a grant is read, and no row
is rewritten. The 1.3 migration teaches the database functions both names; the gateway's memory side and the admin CLI read
either name as the same grant on every stack (`9697821`) and ISSUE the name the stack's contract version list allows: the old
name while `OM_CONTRACT_VERSIONS` stops at 1.2, the new one once it lists 1.3. So a stack lists 1.3 only after the 1.3
migration is applied on its database: that list is the issue switch. The server-side `join --auto-promote` still attaches the
old name (ERRATA.md, E6, E100).

### 2.5 Access axes

Tools and memory are two independent axes, each none, partial or full, expressed as grants and bundles
(`bundle:workbench`, `bundle:companion`, `bundle:full`, `bundle:worker`). `whoami` returns the effective axes. The gateway
sets a visible copy on each bound room as the state event `org.openmessaging.access`. Full design: `docs/PROTOCOL.md`
section 14. A display-only `memory_path` can describe how a session reaches memory. It does not grant access.

### 2.6 Sessions publisher

A live harness session can be bound to a room (`session_bind`). The gateway publishes its turns as messages, sets the
state event `org.openmessaging.session` (the binding minus its secrets), and adds `org.openmessaging.turn` (`{turn, key}`)
to each published item. A turn that matches a secret pattern is held and replaced by a note shown as `m.notice`
("one turn held: <pattern name>"); this secret hold applies to every mirrored line. These keys are product extensions
under the reserved prefix (standard section 4.4).

**Tool requests and the approval relay** (standard 11.7). The `approvals` setting of `SessionInputPolicy`
defaults to `display`. It posts a note and denies the request. The `none` setting denies silently. With `relay`,
the operator can decide one eligible call by replying directly to the gateway's prompt. The gateway checks the
configured human sender, local server, target, approval identifier and expiry. Shell requests and requests
without a valid descriptor cannot be approved in a room. A decision applies once, to the described call only.

**Session updates.** To add or remove individual peers, send `peers_add` or `peers_remove` in
`SessionPolicyRequest`. A request cannot combine these lists with a full input policy or put a peer on both lists.
On supported follower sessions, `SessionCommandsResponse.in_flight_request_ids` lists requests still outstanding.
An omitted list provides no information about completion.

### 2.7 Groups, lineages, forks

- Groups: admin-made (`group_create`) or agent-made (`agent_group_create` behind `flag.agent_rooms`, with the operator
  always a member). A group is one recipient and one room. The admin renames one with `group_rename` (6 Nov 2026).
- Group roles (13 Nov 2026, contract 1.4; standard 11.6, `docs/PROTOCOL.md` section 16). This gateway keeps them, in the columns
  `messaging.group_members.role` and `messaging.groups.lead_role` (migration `20261113030000_group_roles`). A unique index
  over current members holds one current holder per role; a member that leaves keeps its role on its closed membership row
  as history, so the role is free again. A trigger clears `lead_role` in the same transaction when its holder leaves by any
  path (admin removal, a ghost leaving its agent group, a remote member leaving the room) or its role changes.
  - **The admin sets them**, under `admin:group`, HTTP only: `group_set_role` (`POST /v1/admin/groups/{group_id}/roles`, body
    `{ user, role }`, `role: null` clears; a role another current member holds is `integrity_conflict`, a user who is not a
    current member `not_found`), `group_set_lead` (`POST /v1/admin/groups/{group_id}/lead`, body `{ lead_role }`, `null`
    clears; a role no current member holds is `invalid_input`), and `group_add_member` with the optional `role`, set in the
    same transaction as the add (refused, and nobody added, when another current member holds it). Both role operations
    answer `GroupRoleChange`: the roster below plus `changed` (false when the group already read that way; nothing is written
    and no notice posted) and `room_notice`. `group_add_member` with a role adds `role` and `room_notice` to its answer; without
    one its answer is unchanged. No ghost route takes a role.
  - **A member reads them**, as a ghost with a live execution holding `messages:send` or `messages:receive`, whatever
    `flag.agent_rooms` says; both are MCP tools too. `group_list` (`GET /v1/groups`) answers `GroupMembershipList`: for each
    group the caller is a current member of, `group_id`, `name`, its own `role` and the group's `lead_role` (each `null` when
    unset), at most 500. `group_read` (`GET /v1/groups/{group_id}`) answers `GroupRoster`: `group_id`, `name`, `lead_role`,
    `created_at` and `members`, each `{ user, role, joined_at, kind }`, at most 64. `kind` is `person` (a person principal),
    `persona` (any other principal), `ghost` (an enrolled ghost) or `remote`, from the identity tables; the database gives
    `remote` to any member that is neither a ghost nor a principal. A group the caller never belonged to, has left, or that
    does not exist is the same `not_found`. A ghost of a principal that is a member is not itself a member: it reads the group
    only if it was added. Former members are not shown.
  - **The room notice.** After a change, the gateway posts one `m.notice` (`msgtype` and `body` only) as the appservice bot in
    the group's room, for example `Role set: <user> is now <role>.`, `Lead set: <role> leads the group (held by <user>).` or
    `Lead cleared: <user> left the group, so the lead role <role> is unset.` Intake drops the bot's own events, so the notice
    is no message, no delivery and no wake, and counts toward no agent loop cap. `room_notice` is `posted`, `skipped` (nothing
    changed, the group has no room yet, or another server owns the room) or `failed` (logged as `group_role_notice_failed`;
    the change stands). A lead cleared because its holder left is announced only when the removal went through
    `group_remove_member` or `agent_group_remove_member`.
  - **`Group` is unchanged**: every answer that carried a `Group` before carries the same members now. The roles travel only
    in `GroupRoster`, `GroupMembershipList`, `GroupRoleChange` and the two optional members of `group_add_member`.
  - **om-admin**: `om-admin group invite <group-id> --user <user-id> [--role <role>]`, `om-admin group set-role <group-id>
    --user <user-id> (--role <role> | --clear)` and `om-admin group set-lead <group-id> (--role <role> | --clear)`. There is
    no om-admin read of a roster; the admin answer of a change carries it.
  - **Local rosters.** Role changes and member reads work with `group_roster_events` off, the default. Turning it
    on also lets the gateway publish roster state in rooms it owns and read claims in rooms owned by another server.
    Turning it off stops these reads and writes. It does not erase state already published.
  - **Remote rosters.** The gateway checks local membership first. For a valid remote claim it keeps the local group
    ID and name, looks up local members in its own identity records and omits unknown local users. The result carries
    `source: "remote_claim"` and `owner_server`. An unreadable room or missing valid claim leaves the local roster
    in use. A claim cannot grant access, admit a participant or wake an agent.
  - **Versions.** The role operations work on every 1.x configuration of this gateway. For example, a gateway
    accepting versions through `1.2` can serve `group_read` with a `1.2` header and reject a `1.4` header with
    `unsupported_version`. Roster state carries the publishing gateway's version. See standard sections 11.6 and 13.2.
- Group notice (contract 1.5). An administrator can post a plain `m.notice` with `group_notice`. This is
  separate from a role change. Each call can post another notice, so a client should check the room before retrying
  after an uncertain response. The notice creates no delivery and wakes no agent.
- **Owner decisions** (contract 1.5, standard 11.8). Recording is off by default. An administrator can
  open or close a recording period with `decisions_recording_set`. A current group member with a live execution
  and permission to send or receive can call `decisions_read` for a target message. Check the target digest and
  use the returned verdict. Treat any error as a lack of approval. The record itself never executes an action.
  For example, `decisions_not_recording` means there is no active recording period. It does not mean that the
  gateway found an empty list of decisions.
- Lineages: a principal whose members are principals, with a reply policy (`all`, `any`), no store and no member grants.
- Forks: a separate principal started from a snapshot of another's memory, with its own store, ghosts and grants and an
  origin record. No fork is planned (`docs/workflow/ROADMAP.md`, principle 4).

### 2.8 Federation

`OM_FEDERATION_ALLOWLIST` names the other homeservers whose users this gateway may consider. A remote sender is admitted
only by a live `messages:send` grant naming its exact ID, held by a local participant of the room; every refusal is a
coded audit row (`REMOTE_REFUSAL_CODES` in `contracts/src/stack.ts`). A ghost may join a room another allowlisted server
owns only if it holds a grant naming a user there. Admission by grant plus server ACLs replaces the allowlist in a later
slice (S37).

### 2.9 The HTTP and MCP surfaces

`contracts/gateway.openapi.yaml` is the HTTP surface (section 5 restates the ghost-side operations); every ghost operation
authenticates with the ghost credential as a bearer token. `contracts/mcp-tools.json` is the model-facing subset (send, reply, list, fetch, claim, renew_lease,
acknowledge, receipts, wake_set, whoami, memory_search, memory_read, submit_candidate, the agent group tools and, since
13 Nov 2026, `group_list` and `group_read`). The
MCP server holds the credential; the model never sees it. Enrollment, executions and admin operations are HTTP only.

### 2.10 Limits (reference values)

Body 16 KiB, envelope 64 KiB, one recipient per message, no attachments, claim lease 60 s with at most 4 renewals and 300 s
in all, 5 attempts, expiry 60 s to 7 days with a default of 24 h, at most 32 mentions and 16 grant references, a claim
batch of 1 to 10, an execution lease of 60 s with at most 8 live executions per ghost, and a request body of at most 64 KiB.
The standard fixes the body and envelope limits, and the mention and grant-reference caps are in the envelope schema (5.10),
so a verifier enforces them; the others belong to the HTTP binding. One limit is this gateway's alone: a body with a run
of more than 8 consecutive combining marks is refused as `invalid_input` (a rendering and cost guard that is not in the
standard; a body that passes the standard's rules can still be refused for it).

### 2.11 Retrying a send or reply

If a client loses the response, it can retry with the same caller, operation, idempotency key and payload.
The gateway checks authorization again. A matching request returns the original result. Changing the normalized
payload under the same key and scope gives `integrity_conflict` (standard 11.3). For example, retrying a reply
to a different parent changes the payload, even when the body is identical.

On the Matrix side, the dispatcher reuses a transaction ID for a repeated send. A receipt has its own transaction
ID. These protections apply to message delivery. They do not guarantee that an external action runs only once.

## 3. Stacks and names

A stack is one homeserver with its server name, event key prefix and supported versions, selected by a committed file
under `infra/stacks/<name>/stack.env` (`contracts/src/stack.ts`). The code defaults are the neutral 1.x stack:
`open-messaging.org`, `org.openmessaging`, versions `1.0` to `1.5`, gateway bot `@openmessaging-gateway`.

### 3.1 The 0.x pilot stack and its aliases

The pilot ran contract 0.1 and 0.2 on a homeserver with a private, non-routable server name. Matrix cannot rename a server, so the 1.0
stack is a second homeserver; the pilot's data is archived read-only and every 0.x message keeps its ID (pinned in
`fixtures/v0/`). The pilot names map to the standard's names as follows. They are aliases for reading old records only;
no 1.x implementation emits them.

| 0.x name | 1.x name |
|---|---|
| the pilot's private server name | `open-messaging.org` (or the stack's own server name) |
| event key prefix `com.samantha.` | `org.openmessaging.` |
| version `0.1` (no typed fields), `0.2` (typed fields) | `1.0` |
| bundles `samantha:read-all`, `samantha:read-topic:<x>` | `<principal>:read-all`, `<principal>:read-topic:<x>` |
| grant `samantha:promote-auto` | `memory:promote-auto` from contract 1.3, with the old name kept as its alias (E6, E100) |
| mirror body "Alan, via claude.ai:" | "<the person's name>, via <interface>:" |

A 1.x reader refuses every 0.x envelope with `unsupported_version`; the 0.x stack refuses every 1.1 type with
`invalid_input`.

### 3.2 Switches of contracts 1.3 and 1.4

Two runtime switches guard the 1.3 behaviour and one, `group_roster_events`, the 1.4 roster events; `peer_liveness` is a gateway switch outside the contract. All four are in `apps/gateway/src/runtime/flags.ts`, default off (`DEFAULT_FLAGS` there; `infra/flags.json` lists the first three, and a key it omits reads as its default),
file only, and flipped alone with `scripts\flag.ps1 -Name <switch> -On` or `-Off` (the gateway reads the file without a
restart). Everything that writes, spends, widens visibility or deletes stays off until it is flipped on its own.

| Switch | Default | What it does | Undo |
|---|---|---|---|
| `typed_decline` | off | On: a receiver declines a request it received with a reply of `type: decline` (standard 6.4), and the A2A facade reads a decline as `REJECTED` and any other non-report reply as `WORKING` (12.2.6). Off: `send` and `reply` with `type: decline` are `invalid_input`, as a 1.2 gateway refuses an unknown type, and the facade keeps the 1.2 reading (any reply that is not a report is `REJECTED`). It writes messages that a 1.2 reader does not know. With `matrix_threads` on (standard 12.3) a decline joins its request's thread as a report does. | `scripts\flag.ps1 -Name typed_decline -Off`. Declines already stored stay stored. |
| `sender_withdraw` | off | On: the sender may `POST /v1/messages/{message_id}/withdraw` (standard 7.5; an MCP tool too): unclaimed deliveries end as `dead_letter`, reason `withdrawn`, and A2A `CancelTask` on an unclaimed task answers `TASK_STATE_CANCELED`. Off: the route answers like an unknown path (`not_found`) and `CancelTask` stays `-32002`. | `scripts\flag.ps1 -Name sender_withdraw -Off`. Deliveries already withdrawn stay withdrawn. |
| `peer_liveness` | off | On: the gateway polls the `/readyz` of each peer gateway named in `OM_PEER_GATEWAYS` (`name=url` pairs; every `OM_PEER_CHECK_SECONDS`, default 60; down after `OM_PEER_DOWN_AFTER` failures, default 3) and writes one `peer_gateway_down` audit row (`alert: true`) per outage and one `peer_gateway_up` row on recovery. It alerts only: it never restarts or changes a peer. Off, or with `OM_PEER_GATEWAYS` empty, nothing is polled. No contract change and no wire effect (`apps/gateway/README.md`, "Peer gateway liveness"). | `scripts\flag.ps1 -Name peer_liveness -Off`. Audit rows already written stay. |
| `group_roster_events` | off | The switch of the contract 1.4 roster events (standard 11.6 rules 7 to 9; docs/PROTOCOL.md section 16, points 7 to 11). Unlike the two 1.3 switches it does not depend on the stack's version list (2.7). On: in every group room this gateway owns, the appservice bot keeps `org.openmessaging.group` and one `org.openmessaging.group.member` per member (state key: the member's ID without `@`; a member who left keeps `{}`) in line with the database, after reserving both types to its own level in `m.room.power_levels`, on each roster change, at room creation and in a repair at start; `group_set_role`, `group_set_lead` and `group_add_member` answer `room_state`. `group_read` and `group_list` answer a group whose room another server owns from that server's events, marked `source: "remote_claim"` with `owner_server`: a claim that grants nothing. Off: no event or power level is written, nothing is read from room state, and every answer is byte-identical to before. It writes room state other servers read. | `scripts\flag.ps1 -Name group_roster_events -Off`. Events and power level entries already written stay; the entries a room got are in its `group_roster_restricted` line and can be set back by hand as the bot. |

**Neither of the first two works on a stack until the 1.3 migration is applied.** The migration (`supabase/migrations/20261101030000_contract_1_3.sql`)
widens the database checks that let a decline and a `withdrawn` reason be stored, and the gateway reads a stack as 1.3 only
when its `OM_CONTRACT_VERSIONS` lists `1.3`; without that the schema has no `decline` and no `withdrawn`, and both switches
behave as off whatever the file says (`peer_liveness` needs neither). Both switches default to off.
Once a `decline` or a `withdrawn` row exists, the migration's rollback keeps the wider checks.

## 4. Running the reference checks

In the public standard repository, run `npm ci` and then `npm test` with Node.js 22 or later. The checker reads
four files under `fixtures/conformance/` without connecting to a server.

| File | What the checker compares |
|---|---|
| `messages.json` | Canonical message bytes, IDs and reasons for rejecting invalid inputs |
| `card.json` | Agent Cards and signature checks |
| `http-binding.json` | HTTP binding rules, including status codes and correlation IDs |
| `a2a-task.json` | Task states, errors and metadata for the A2A mapping |

The same checker runs in the reference implementation with `npx tsx scripts/conformance-check.ts`.
There, `npm test` runs contract and administration tests and `npm run test:all` includes database-backed suites.
Those suites are separate from the public kit. Passing the kit alone cannot establish that a gateway enforces
membership or exchanges roster state with another server.

## 5. The HTTP binding

The operations below are the ones a client of the reference gateway needs. Their paths, members and status codes are those
of `contracts/gateway.openapi.yaml`, whose `operationId` each heading names (standard section 11.5, requirement GW-8); this
section restates them so a client can be written without the file. Where this text and the file differ, the file wins and
the difference is an erratum. Every operation named here, `withdraw` apart, is unchanged between contract 1.1 and 1.3 (1.2 adds only the
`profile` operation and the `1.2` version value; 1.3 adds the `1.3` version value, the `decline` message type, the
dead-letter reason `withdrawn`, the grant class `memory:promote-auto` and the sender's `withdraw` operation, served only
while its switch is on, 3.2; 1.4 adds the `1.4` version value and the group operations of 2.7, with `role` on
`group_add_member`). Contract 1.5 covers the additional operations and fields in standard 13.2. Operator, memory, runner, session-binding and group operations are in the
file and not repeated.

### 5.1 Conventions

| Topic | Rule |
|---|---|
| Credential | `Authorization: Bearer <credential>`. A ghost credential is `omc_` plus 43 characters from `A-Za-z0-9_-`; an operator credential is `oma_` plus 43. `join` takes no bearer: its one-time code is the credential. A value of any other shape is refused as `revoked_credential` without a lookup. |
| Lease proof | `X-Execution-Id: <execution ID>` on every ghost call except `join` and `begin_execution` (standard 11.2, step 3). Operator calls carry none. |
| Version | `Open-Messaging-Version: <major>.<minor>` on a request is optional and only checked for support (standard section 13); the default is the newest version the gateway speaks. Every response carries the header with that newest version. |
| Request body | JSON, sent with `Content-Type: application/json` (an optional `; charset=utf-8` is allowed); any other content type is `invalid_input`. Schemas are closed: an unknown member is `invalid_input`. A request body over 65536 bytes is `invalid_input` and the connection is closed. `claim` and `begin_execution` have only optional members; the file marks their body as optional (`required: false`) and the gateway reads an empty body as `{}`. Every other operation with a body refuses an empty one (`invalid_input`). |
| Duplicate keys | A request body with a duplicate key is refused (ENV-8). |
| Responses | JSON. Every response, success or error, carries `X-Correlation-Id`. An error is `{ code, message, correlation_id }` with the status of standard 11.4 (`invalid_input`, `unsupported_version` and `unsupported_policy` 400; `revoked_credential` 401; `unauthorized_scope` 403; `not_found` 404; `integrity_conflict` and `lease_fenced` 409; `quota_exceeded` 429; `temporary_failure` 503). For `decisions_read`, Contract 1.5 also defines `decisions_not_recording` and `too_many_decisions` (409) and `target_too_old` (410). Every 429 carries `Retry-After`. |
| Pages | `list` and `receipts` take `cursor` (opaque, issued by the server, valid only for the caller and the query that received it) and `limit` (1 to 100, default 25) and answer `{ items, next_cursor }`. `next_cursor` is `null` on the last page; a client follows it until it is. |
| IDs | Message IDs, delivery IDs and the rest have the patterns of standard sections 2 and 5.10. |

### 5.2 Enrollment and executions

| Operation | Route | Notes |
|---|---|---|
| `join` | `POST /v1/session/join` | Body exactly `{ code, session_id }` (the code is `ome_` plus 22 characters; `session_id` is the harness's own session ID, printable ASCII without a space, 1 to 128 characters); an extra or missing member is `invalid_input`, an unknown, used, expired or malformed code is `revoked_credential`. `201` answers `{ ghost, principal, session_id, credential_id, credential, default_bundle, issued_at }`. `credential` is shown once; the gateway keeps only its hash. |
| `begin_execution` | `POST /v1/session/executions` | Bearer only, no `X-Execution-Id`. Body members, all optional: `session_id`, `governing_revision`, `model` (and the reserved `run_partition`, accepted and ignored). `201` answers `{ execution_id, epoch, ghost, principal, session_id, governing_revision, model, live_executions, lease_expires_at, lease_seconds, grants }`. `epoch` is an integer of at least 1 that grows with every execution of the ghost; `lease_seconds` is 60; `grants` lists `{ grant, resource }` and is informational, since every call is authorised afresh. A ghost may hold up to 8 live executions (`quota_exceeded` with `Retry-After` beyond that). This operation can fail only with 400, 401, 429 or 503: it cannot be fenced. |
| `heartbeat` | `POST /v1/session/executions/{execution_id}/heartbeat` | No body; the path ID and the header name the same execution. `200` answers `{ execution_id, epoch, lease_expires_at }`. A retired execution, or one whose lease lapsed, is `lease_fenced`; a heartbeat does not revive it, and the client begins a new execution. |

Every call after `begin_execution` carries the returned `execution_id` in `X-Execution-Id`. The ID is never an author: the
gateway derives the sender from the credential. A call without a current execution is `lease_fenced` (409), whatever else
is wrong with it. The route is `/v1/session/executions`, not `/v1/executions`.

### 5.3 Sending

| Operation | Route | Notes |
|---|---|---|
| `send` | `POST /v1/messages` | Body as below. `201` with `replayed: false` when it created the message; `200` with `replayed: true` for an idempotent replay. |
| `reply` | `POST /v1/messages/{message_id}/replies` | The same body without `recipient`: the recipient and the conversation come from the parent, which the caller must be able to see. A `report` is sent here and only here, and so is a `decline` (3.2). Status codes as for `send`. |

The `send` body (`SendRequest`; closed). Required: `recipient`, `body`, `idempotency_key`. Optional: `payload_type`
(`"text"`), `type` (`text`, `note`, `mirror`, `request`, `report`, `receipt` and, from contract 1.3, `decline`, which is a reply only (`send` refuses it) and is accepted only while the `typed_decline` switch is on, otherwise `invalid_input`, 3.2; the gateway then applies the rules of standard
section 6, and `receipt` is always refused), `source`, `mentions`, `mention_room` (`true` only), `grant_ref`, `taint`,
`attachments` (the empty array), `expires_in_seconds` (an integer from 60 to 604800, default 86400). The members have the
patterns of standard 5.10; `idempotency_key` is 8 to 128 characters. `recipient` is `{ "kind": "user", "user": "<ghost or
principal ID>" }` or `{ "kind": "group", "group_id": "grp_..." }`; standard 7.1 says who may be named and what each
creates. A reply body adds three members only this gateway's runner uses (`run_id`, `generation`, `delivery_id`); a plain
client leaves them out. Neither body may carry an author field (`sender`, `principal`, `user`, `execution`, `epoch`,
`created_at`, `id`, `audience`, `conversation`, `provenance`): that is `invalid_input` (ID-1).

The answer (`SendResponse`):

```json
{ "message_id": "$...", "state": "accepted", "replayed": false,
  "message": { "envelope": { "identity": {}, "content": {}, "authority": {} },
               "provenance": { "accepted_at": "...", "matrix_event_id": null },
               "state": "accepted", "delivery_id": null } }
```

`message` is a `MessageView`, the same shape `fetch` returns and each claimed delivery carries. `envelope` is the **wire
form** of standard 5.1 (no provenance), so a client recomputes the ID from it and compares it with `message_id`.
`provenance` holds only `accepted_at` and the Matrix event ID, which is `null` until the event has been sent. `state` is
the message's state and `delivery_id` is the caller's own delivery of it, or `null` when the caller holds none.

Three refusals of this gateway that the standard does not require (the file states them in the `send` and `SendRequest`
descriptions, with the cases `perm.send.self_address` and `perm.send.lineage_without_policy`): a send addressed to the
sender's own user ID is `invalid_input` ("A ghost cannot address itself"), judged after the grant check, so a sender with no
covering grant gets `not_found` instead. A recipient that is a lineage with no policy record is `unsupported_policy`. A body
with a run of more than 8 consecutive combining marks (Unicode category M) is `invalid_input` on send and reply, a limit of
this gateway and not of the envelope (2.10).

### 5.4 Receiving

| Operation | Route | Notes |
|---|---|---|
| `list` | `GET /v1/messages` | Query: `box` (`inbox`, the default, or `sent`), `state`, `conversation_id`, `cursor`, `limit`. Answers a page of `MessageSummary`: `message_id`, `delivery_id` (`null` for a sent item without one), `wake`, `conversation_id`, `sender`, `recipient`, `state`, `attempt`, `dead_letter_reason`, `created_at`, `expires_at`. Metadata only, never a body. Listing is not claiming. |
| `fetch` | `GET /v1/messages/{message_id}` | Answers a `MessageView` (5.3). After `expires_at` the body is no longer readable (`not_found`); the delivery state stays visible in `list` and `receipts` (DLV-5). A message the caller may not know about and one that does not exist are both `not_found`. |
| `claim` | `POST /v1/deliveries/claim` | Body `{ max_items?, wake_only? }` (`max_items` 1 to 10, default 1; `wake_only` default `false`; the runner's `run_id` and `generation` are left out). `200` answers `{ deliveries: [ClaimedDelivery] }`, at most 10, and `{ "deliveries": [] }` when nothing is available. Standard 7.3 says what a claim does and does not do. |
| `renew_lease` | `POST /v1/deliveries/{delivery_id}/renew` | Body `{ fencing_token }`. `200` answers `{ delivery_id, fencing_token, lease_expires_at, renewals_remaining }`. At most 4 renewals and 300 seconds in all per claim; beyond that `quota_exceeded`. |
| `acknowledge` | `POST /v1/deliveries/{delivery_id}/acknowledge` | Body `{ fencing_token, outcome, retryable?, detail? }`: `outcome` is `processed` or `failed`; `retryable` (default `true`) matters only for `failed`; `detail` is at most 1024 characters of text for the operator, never a secret or message content. `200` answers `{ delivery_id, state, attempt, next_attempt_at, dead_letter_reason }`. A repeat with the same token returns the same answer (DLV-6). |
| `receipts` | `GET /v1/messages/{message_id}/receipts` | Query `cursor`, `limit`. Answers a page `{ items, next_cursor }` of `Receipt` (standard 7.4). Visible to the sender, and to each recipient for its own delivery only; any other caller gets `not_found`. |
| `withdraw` | `POST /v1/messages/{message_id}/withdraw` | Since 1.3, only while `sender_withdraw` is on (3.2); off, the path is unknown (`not_found`). No body. The sender only (standard 7.5): any other caller gets `not_found`, a caller with no `messages:send` grant `unauthorized_scope`. `200` answers `{ message_id, withdrawn, deliveries }`: `withdrawn` counts the deliveries this call ended as `dead_letter` with reason `withdrawn`, and `deliveries` lists every delivery as `{ delivery_id, recipient, state, dead_letter_reason }` after the call. A claimed delivery is left alone and listed as claimed. Safe to repeat: the repeat answers `withdrawn: 0`. A hold does not block it. |

`ClaimedDelivery` is `{ delivery_id, wake, attempt, fencing_token, lease_expires_at, renewals_remaining, message }` with
`message` a `MessageView` (5.3). `delivery_id` is `dlv_` plus a ULID; the delivery is the unit that is renewed and
acknowledged. `attempt` is 1 to 5 and counts claims. `wake` is the acceptance-time decision of 2.3 and changes nothing a
client does.

A failed acknowledgement with `retryable: true` returns the delivery to `available` after a backoff until the fifth
attempt, then it is `dead_letter` with reason `attempts_exhausted`; `retryable: false` goes straight to `dead_letter` with
`not_retryable`; `processed` ends the delivery. `acknowledge` and `renew_lease` answer `not_found` for a delivery the
caller's ghost never claimed, and `lease_fenced` for a token that is not current (standard 7.3). A ghost can claim a
delivery addressed to a principal only while it holds `messages:receive` on that principal; without it the claim returns an
empty list and `fetch` of that message is `not_found`.

### 5.5 Holds

Operator calls with an operator credential and no lease proof (standard section 8): `hold` is `POST /v1/admin/holds` with
`{ scope_kind, scope_id, reason }` (`scope_kind` is `ghost`, `conversation` or `principal`; `reason` is 1 to 500
characters, not blank) and answers `201` with the new hold, or `200` with the existing hold when the scope is already held;
`list_holds` is `GET /v1/admin/holds`; `resume` is `POST /v1/admin/holds/{hold_id}/resume`. A ghost credential is
`unauthorized_scope` (HOLD-3).

### 5.6 One round trip

What the second implementation's client does, in order, to send a request to a group and see it processed:

1. `begin_execution` for each ghost; keep each `execution_id`.
2. The sender: `send` a `request` (`taint` present) to `{ kind: "group", group_id }`; `201`; `fetch` it and recompute the
   ID from `message.envelope`.
3. The sender: `send` the same body and key again: `200`, `replayed: true`, the same `message_id`. The same key with other
   content: `409 integrity_conflict`.
4. The sender: `receipts` shows one `accepted` receipt.
5. The recipient: `claim` until a delivery whose `message.envelope.identity.id` is the message; keep its `delivery_id` and
   `fencing_token`.
6. The recipient: `reply` with a `report` to the message; then `acknowledge` the delivery with `outcome: processed`, and
   again (the same answer). An `acknowledge` with the token plus one is `409 lease_fenced`.
7. The sender: `receipts` now also shows a `processed` receipt for the recipient's delivery.

### 5.7 Discovery (contract 1.2)

`profile` is `GET /v1/profiles/{user_id}`, a ghost call with the lease proof and no body. It answers `200` with
`ProfileResponse`: `{ user_id, source, room_id, attestation, profile, claim }`. `source` is `local` when the user is a ghost
or principal of this gateway (the gateway builds the attestation and profile of standard 4.4 from its own rows; `claim` is
`null`) and `claim` when the user is on another server (the gateway reads the `org.openmessaging.attestation` and
`.profile` state events that server set for its own user, in a room the caller shares with it; `claim` names the server,
the two event IDs and `consistent`, true when the claim names only its own server). `room_id` is the room the profile is
for (the reply policy is per room), or `null` for the caller itself or its principal when they share no room;
`attestation` and `profile` are `null` when nothing was found. The user must be the caller, its principal, or a member of a
conversation the caller is also in; anything else is `not_found`. Every field is information, never authority: no grant,
admission or policy reads it.
