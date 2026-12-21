# Open Messaging changelog

One entry per published revision of the standard ([OPEN-MESSAGING.md](OPEN-MESSAGING.md)) and one per contract minor
(`contracts/`), newest first. Every revision of the text and every contract minor adds an entry in the same landing (standard
section 13.1). Each entry says what changed and cites the commits on `main` that hold the change. Dates are Eastern. The
standard has no revision numbers of its own, so a revision is named by its date and its commit; "revision 1" to "revision 8"
below are this file's labels, in the order the revisions landed. Clock times inside a night are not recorded: several build
machines committed with drifting clocks, so the landing order is the order of the history, not of the stamps.

Starting with Contract 1.5, the edition of the standard and the version of the wire contract are identified separately.
A revision of the text alone never changes a contract. Errata numbers are never reused or renumbered.
See [ERRATA.md](ERRATA.md) for their status.

## Open Messaging Standard 1.0 · 21 December 2026

The maintainer approved the first edition for publication. [Revision 14](https://github.com/alanshurafa/open-messaging-standard/commit/e334bc0d3237b20b4486c34c0a2bcb003080adc6)
takes the standard out of draft.
The [`v1.0` edition](https://github.com/alanshurafa/open-messaging-standard/tree/v1.0) describes
[Contract 1.5](https://github.com/alanshurafa/open-messaging-standard/tree/contract-1.5). The contract files,
conformance kit, message IDs, envelope versions and HTTP version negotiation are unchanged.

- Section 10.2 distinguishes a gateway's claims from a participant's type and taint declarations.
- Section 5.1 of the reference guide lists the three owner-decision errors defined in sections 11.4 and 11.8.
- Typed intake under section 10.3 remains optional. The reference gateway accepts ordinary participant messages
  as plain text. Agent-to-agent push delivery remains outside this edition.

## Contract 1.5 and the Standard 1.0 candidate · 19 December 2026

Public commit [`d697522`](https://github.com/alanshurafa/open-messaging-standard/commit/d697522262e53101b25e33eb8554c03cda00ba4a) contains the Contract 1.5 release.
The contract was additive. The standard remained a draft at that release. Revision 13 completes the contract and updates
the public governance rules to distinguish a document edition from a wire version.

### Upgrading from 1.4

- The default gateway accepts the `1.5` header. The reference client ceiling remains `1.2`.
  Upgrade the gateway before using new fields. Existing deployments may accept a shorter version list.
  No new envelope stamp, message ID rule or permission grant follows from the upgrade.
- The optional `descriptor` describes one pending tool request (11.7). An operator's reply can decide one call.
  A shell request or an undescribed action cannot be approved from a room.
- The optional owner decision record (11.8) adds `decisions_read` and `decisions_recording_set`.
  Only the read returns `decisions_not_recording`, `too_many_decisions` or `target_too_old`.
  A client treats each as a lack of approval.
- `group_notice` posts a plain notice without a delivery or wake. The reference session binding also gains
  optional `peers_add`, `peers_remove` and `in_flight_request_ids`.
- E103 closes with the 1.5 labels for `toolset_create`, `reissue_ghost` and `group_rename`.
  Earlier implementations may already serve these operations.

### Standard and kit

Revision 12, prepared 15 December, makes typed intake optional for admitted Matrix participants (10.3, E1 and E99).
The reference gateway still accepts plain text only on this path. A2A push remains future work.
The kit gains 15 rejection cases for invalid shapes and type rules. E16, E22, E23, E30 and E85 close.
Section 5.10 now includes `decline` in the type table. Section 10.3 distinguishes participant declarations
from gateway-emitted events. The four files contain 301 cases. The unknown-minor example moves to `1.6` and all valid message IDs are unchanged.
The kit exercises offline behavior. The final Standard 1.0 release still awaits interoperability verification.

## Draft 1.4 documentation update, 18 December 2026

- Clarified how to choose an HTTP header and an envelope version, with a group roster example in section 13.2.
  The reference guide explains remote roster checks, agent wake limits and how to retry a send or reply.
  E102 now cites the published 1.4 commit.
- Added instructions to reproduce the message ID in section 5.7 and listed the four offline checks. The kit does
  not establish live interoperability between servers.
- Section 15 outlines work on tool requests, group notices and owner decisions. Contract 1.5 remains open.
  The [draft 1.4 release](https://github.com/alanshurafa/open-messaging-standard/tree/draft-1.4) remains the
  published baseline. No contract, fixture, message ID, requirement or erratum status changes in this update.
- Public documentation commit [`da59437`](https://github.com/alanshurafa/open-messaging-standard/commit/da59437e088aa8f053c29f42d92b3bb60253cc74).

## Standard revision 11 · 15–17 November 2026

Sections 11.7 and 11.8 defined operator and owner decisions while Contract 1.5 was in development.
E104 closed with the explicit exception to TYPE-6 for a reply to the gateway's own approval prompt.
The approval descriptor, group notice and owner decision record are included in the Contract 1.5 release above.

## Contract 1.4, 14 November 2026

Group roles and the roster events. A minor, additive, and a label rather than a gate (section 13.2). The maintainer's
decision of 14 Nov 2026 ("Make it 1.4") on E102, option (b). This landing is also revision 10 of the text, draft 1.4.

- **What 1.4 holds** (the role operations already served by the reference deployment; the roster events implemented in
  the reference gateway behind `group_roster_events`, off by default, not yet released or run between two servers): the
  operations `group_set_role`, `group_set_lead`,
  `group_list` and `group_read`; the optional `role` on `group_add_member` with its answer members `role` and `room_notice`
  (`AddGroupMemberResponse`); the schemas `GroupRole`, `GroupRoster`, `GroupRosterMember`, `GroupMembership`,
  `GroupMembershipList` and `GroupRoleChange`; the roster state events `org.openmessaging.group` (`GroupState`) and
  `org.openmessaging.group.member` (`GroupMemberState`), the `room_state` answer member (`GroupRoomState`) and the
  remote-claim read (`source: remote_claim`, `owner_server`). Their descriptions in the contract files say "Since 1.4".
- **Versions.** The code default lists `1.0` to `1.4`; `gateway.openapi.yaml` is `1.4.0`, and `mcp-tools.json`,
  `envelope.schema.json` and `send-request.schema.json` name 1.4. No envelope field is new, so no envelope is stamped `1.4`
  and no message ID moves. `CLIENT_VERSION_CEILING` stays `1.2`. The stack files under `infra/stacks/` are unchanged: the
  reference deployment's production stack still lists `1.0` to `1.2`.
- **A label, not a gate.** Unlike 1.3, nothing in the reference gateway is tied to the version list: it serves every 1.4
  operation on every 1.x stack, so its behaviour on a stack listing `1.0` to `1.2` is the same before and after this
  landing. Only the header it reads and the version it answers with follow the list. Stated as a deviation in 11.6, 13.2
  and REFERENCE-GATEWAY.md 2.7.
- **Kit.** The unknown-minor reject `reject_version_unknown_minor` moves from `1.4` to `1.5` (its ID is recomputed over the
  new value); the checker's rule is unchanged, because no envelope is stamped `1.4`, and its comment says so. No other
  vector and no pinned ID moves. The kit has no vectors for the group operations or the roster events: no kit file
  describes an operation's answer or a room-state claim, so they are checked by the reference gateway's tests named in
  GRP-1 to GRP-8.
- **Text.** Title, status line and front matter (draft 1.4; contracts 1.0 to 1.4 published and stable). 4.4 lists the two roster events.
  5.6, 5.10, 13 and 16.2: no envelope is stamped `1.4`. 11.5 names the group operations. 11.6 gains rules 7 to 9 (the
  roster events: what they hold, that only the owning gateway's bot publishes them, and that another server's roster is a
  claim) and GRP-7 and GRP-8, and its "Version" paragraph says 1.4. 13.1 now says when a minor closes: when its contract
  files are published or a production deployment speaks it, whichever comes first, which settles the disagreement E102
  found between 13.1 and the front matter. 13.2 gains the 1.4 example. 14 notes that roster events are readable by anyone
  who can read the room. 15 moves rosters across servers from planned to specified. 16.1: GRP-7 and GRP-8 bind only a
  gateway that publishes or reads roster events.
- **Errata.** E102 closed. New E103, open and deferred: `toolset_create`, `reissue_ghost` and `group_rename` remain outside
  any minor pending the maintainer's decision on a section 13 rule.
- Commits on `main`: `a79ffe5` (contracts, generated files, kit, tests), `bf388be` (the live-stack probe), `eed4653` (the
  text), `6dc5046` (the public copy) and `8035362` (the wording of the review: specified, not run).
- Published 14 November 2026 at <https://github.com/alanshurafa/open-messaging-standard>, commit `4f95f4e`, tag `draft-1.4`.

## Standard revision 9, 14 November 2026

Writes group roles, which the reference gateway has served since 13 November 2026, into the text. No contract file changes in
this revision, and none recorded a minor when the roles shipped: see the next entry and E102.

- **2.** New terms: role, lead role, roster.
- **New 11.6, Group roles.** A gateway MAY keep a role per group member and a lead role per group. One current holder per
  role; the lead must name a held role and is cleared with its holder; only operator authority sets either; a current member
  with messaging authority reads them, and a non-member, a former member and an unknown group get the same `not_found`; a
  member's kind comes from the gateway's identity records; each change made by the operator, and a lead cleared because the
  gateway removed its holder, is announced as an `m.notice` from the bot that is no message. Requirements GRP-1 to GRP-6, each
  checked against `perm.group_*` cases or `gateway.openapi.yaml`. The text says plainly that the roster is served by a
  member's own gateway and is not on the Matrix wire in this version.
- **15.** "Still planned" gains rosters across servers (the owning gateway publishing the roster as room state, read as that
  server's claim; no event type defined).
- **16.1.** GRP-1 to GRP-6 bind only a gateway that keeps group roles.
- `REFERENCE-GATEWAY.md` 2.7: the role columns, the admin operations, the two member reads, the room notice, the om-admin
  commands, and `group_rename`; 2.9 lists `group_list` and `group_read` among the MCP tools.
- **Errata.** New E102, open and deferred: the role operations shipped without a contract minor, and the front matter and
  13.1 disagree on where such an addition goes.
- **Review corrections** (branch `team/orchestrator/orchestrator-58`, no rule added): 11.6 no longer says a team needs nothing
  outside the gateway; rule 4, GRP-5 and the roster term name the four kinds and relate them to rule 3.1; rule 6 names the
  one changed answer (an addition with a role); GRP-2, GRP-5 and GRP-6 cite the reference gateway's tests by name and say
  where no `perm.*` case exists.
- Commits: this revision's branch `team/orchestrator/orchestrator-55` (`2638116`, `1c4416f`, `1fb89f5`); the code it describes is `926d743`, `78ba7b8` and
  `6c5732e`.

## Group roles in the reference gateway, 13 November 2026 (no contract minor recorded)

Not a contract minor entry: none was made. Recorded here because 13.1 asks for one for every added operation, and the
landing that added these did not write it.

- Two admin operations, `group_set_role` and `group_set_lead`, and an optional `role` on `group_add_member` (whose answer is
  now `AddGroupMemberResponse`, the `Group` fields plus `role` and `room_notice` when a role was named).
- Two ghost operations, also MCP tools, `group_list` and `group_read`, answering `GroupMembershipList` and `GroupRoster`.
- The migration `supabase/migrations/20261113030000_group_roles.sql`, applied on the reference deployment's production
  database on 13 Nov 2026; the gateway was released at `6c5732e` the same night.
- 16 new `perm.*` cases. No envelope field, no state, no message type: no envelope's version or ID changes.
- **Version label on the wire today:** none of its own (labelled contract 1.4 the next day; see that entry). The production stack file lists `1.0` to `1.2`, clients send
  `Open-Messaging-Version: 1.2`, and the generated `gateway.openapi.yaml` (`info.version` `1.3.0`) lists the operations. The
  correct record is the maintainer's decision (E102).
- Commits: `926d743` (migration and its tests), `78ba7b8` (gateway, contracts, admin CLI, `docs/PROTOCOL.md` section 16),
  `6c5732e` (pins for the hosted owner tool).

## Publication: draft 1.3, first public release

The first public release of the text is draft 1.3 as of revision 8 below, with contracts 1.0 to 1.3 and the conformance kit as
that revision leaves them. Its date is the date of the first commit of the public repository. Revisions 1 to 8 were private
working drafts. Published 1 November 2026 at <https://github.com/alanshurafa/open-messaging-standard>, commit `84c18db`,
tag `draft-1.3`.

## Standard revision 8, 1 November 2026

Prepares the text for publication. No contract minor and no change to any rule, schema or field.

- **Front matter.** What "draft" means (contracts 1.0 to 1.3 are released and stable; the prose, the chapter 12 profiles,
  the errata not closed and the kit may still change), how to report a defect, and the version history.
- **13.3 Publication** now lists what the public repository holds and says that files under `apps/`, `tests/`, `supabase/`
  and `docs/` belong to the reference implementation and are not part of it.
- **Errata.** Every entry not closed carries a disposition (accepted, deferred or declined) with a one-line reason, in a new
  section at the end of `ERRATA.md`: 15 accepted, 5 deferred, 1 declined. E1 and E99 (typed messages and reports from a
  participant without a gateway) and A2A push delivery are deferred, awaiting the maintainer's decision.
- **Internal names removed.** Deployment notes that named machines of the reference deployment now say "the reference
  deployment"; the 0.x pilot's private server name is no longer spelled out (REFERENCE-GATEWAY.md 3.1); the contract
  descriptions that gave a machine name as an example say `laptop1`.
- **Kit.** The synthetic ghost users of `messages.json` and `card.json` are renamed (`claude-laptop1`, `codex-laptop1`), so
  the pinned IDs of the entries that name them and the card's test key and signature are new. The rule is unchanged: the
  checker recomputes every pin from the text as before. The worked example of `CANONICALIZATION.md` now cites the kit's
  first message, which a reader of the public repository can check.

## Standard revision 7, 1 November 2026

Folds the landed contract 1.3 unit 3 (`e0c8976`, the gateway side of decline and withdrawal) into the text, the errata and
this file, so the standard says what `main` does. No further contract minor: the unit adds the `withdraw` operation to
contract 1.3 (see that entry), and both switches are off. Later the same day it also folds four landed changes that need no
contract change and no wire change: a decline joins its request's thread, `ListTasks` is served, the kit pins the 1.3 A2A
cases, and the `peer_liveness` switch.

- **6 and 6.4.** The decline's rule and its switch: only as a reply whose parent is a request the decliner received and did
  not send, never with `taint` or `grant_ref`, `invalid_input` otherwise and while `typed_decline` is off; the receiver duty;
  what is deployed. TYPE-4 covers the decline and 6.6 says so. The profile and card never list `decline`.
- **7.2 and new 7.5.** `withdrawn` is written by the sender's `withdraw` operation: sender only (anyone else `not_found`),
  unclaimed deliveries only, idempotent, no hold blocks it, behind `sender_withdraw`, which answers like an unknown path while
  off. 11.5 names the operation and its route.
- **12.2.4, 12.2.6, 12.2.9.** `CancelTask` withdraws and answers `TASK_STATE_CANCELED` while `sender_withdraw` is on and the
  task is unclaimed, else `-32002`. The state table: a decline is `REJECTED` and another reply is `WORKING` with
  `typed_decline` on (off, the 1.2 reading), `withdrawn` is `CANCELED`, `operator` stays `FAILED`; the terminal rows are the
  first seven. "CANCELED never produced" is now "only by a withdrawal". INT-13 and INT-15 say so.
- **13.2 and 15.** The record lists the new sections; section 15 no longer lists decline and withdrawal as planned.
- **12.3 and INT-9.** With `matrix_threads` on, a decline joins its request's thread with the reply fallback, as a report does
  (`74761c3`).
- **12.2.4, 12.2.9, INT-15.** `ListTasks` is served: the caller's own requests to the being that its sent box shows, newest
  first, at most 20 read per call, `pageSize` capped at 20, `contextId`, `status` and `statusTimestampAfter` filter (an
  `UNRECOGNIZED` or `TASK_STATE_UNSPECIFIED` status is no filter, E86), `totalSize` counts the page, the page token is bound to
  the caller and the filters, Artifacts only with `includeArtifacts`. It no longer answers `-32004` (`5718f18`). 12.2.6 already
  says a withdrawn dead letter is `CANCELED`.
- **16.2.** The kit's `a2a-task.json` now pins the 1.3 cases: `declines`, `typed_decline` and `decline_at` on `states` rows, the
  `CancelTask` withdraw situations, and the new `list_tasks` member with the `list` answer (`23ead9a`). The text no longer says
  the kit lacks the 1.3 cases, and `never_produced` is two states.
- `REFERENCE-GATEWAY.md` 3.2: the `peer_liveness` switch (default off; alert only: `peer_gateway_down` and `peer_gateway_up`
  audit rows; needs `OM_PEER_GATEWAYS`; undo `scripts\flag.ps1 -Name peer_liveness -Off`; `784c431`). It has no effect on the
  wire.
- `REFERENCE-GATEWAY.md`: new 3.2 with the two switches (default off, what each does, the undo
  `scripts\flag.ps1 -Name <switch> -Off`) and the note that neither works on a stack until the 1.3 migration is applied and
  its `OM_CONTRACT_VERSIONS` lists `1.3`; the `withdraw` route in 5.4; `decline` in 5.3.
- **Errata status.** Closed: E66, E68, E83 (with the migration applied on the reference deployment's test stack only at the time, and the kit still pinning only the
  switches-off answers, both said in the entries). Still open: E1, E74 and E99. Afterwards E74 is closed (`5718f18`, `23ead9a`); E86's remainder is the upstream report of the SDK
  encoder. Still open then: E1 and E99.
- Commits: `e0c8976` (the code); `696ec2f` (text, errata, reference gateway); `74761c3`, `5718f18`, `23ead9a`, `784c431` (the
  code the later bullets fold).

## Standard revision 6, 1 November 2026

Folds the landed contract 1.3 units 1 and 2 into the text, the errata and this file, so the standard says what `main` does.
The facade changes of unit 1 are no contract minor and change nothing on the wire; contract 1.3 itself is the next entry.

- **The A2A task mapping follows the facade** (`992f6f3`, unit 1). 12.2.4: the four push config methods answer `-32003` and
  an expired request is read, so the not-found list is four cases. 12.2.5: an inline push config is `-32003`, and
  `SendMessage` from a caller that cannot receive the answer is refused (403, or `-32602`, E82). 12.2.6: the earliest terminal
  fact decides; a processed delivery with no report completes 600 seconds after the processed receipt; an expired report
  drops its Artifact and the status message says when; the replies are one `in_reply_to` query capped at 100 (E88). 12.2.9:
  `-32003` joins the table. 12.2.10 is "-32003, nothing stored". 12.2.12 and INT-12, INT-13, INT-14 and INT-18 follow; 16.2
  describes the new kit members. No requirement ID is added (still 86).
- **Contract 1.3 in the text.** Title and status line, 5.6 and 5.10 (the `1.3` stamp), 6 and 6.4 (`decline`, and what the
  reference gateway has not built), 7.2 (`withdrawn`), 13 and 13.2 (the readers' versions, the client ceiling, the worked
  example), 15, the reason table of 16.2, ENV-4 and VER-3. The "through 1.2" sentences say "through 1.3".
- `REFERENCE-GATEWAY.md`: 2.4 and 3.1 name `memory:promote-auto` with the old name as its alias, the status and stack lines say
  1.3, section 5 lists `decline`, and the facade row no longer names `push-configs.ts`.
- **Errata status.** Closed: E67, E72, E73, E82, E87, E88, E98, E100, E101. Stated, with what remains (proposal units 3
  and 4): E6, E66, E68. Still open: E1, E74, E83 and E99.
- Commits: `6a0f923` (text), `79b9bc2` (errata and changelog); unit 4's alias code `9697821`.

## Contract 1.3, 1 November 2026

Vocabulary for decline, withdrawal and a neutral promotion grant. A minor, additive (the worked example of section 13.2).

- `content.type` gains `decline`, a reply to a request that carries neither `taint` nor `grant_ref`. An envelope that carries
  it is stamped `1.3`, the first stamp above `1.1`; every other envelope keeps its stamp and its ID. A stack lists `1.0` to
  `1.3`; one whose list stops at 1.2 reads none of it. The kit gains `decline_reply_to_request` and
  `reject_version_mismatch_decline_as_1_1`, the unknown-minor rejects move to `1.4`, and the checker accepts the `1.3` stamp.
  No pinned ID moves. Commit: `8d74659`.
- The dead-letter reason `withdrawn` joins the schemas, the OpenAPI document and the MCP tool schemas (`8d74659`). Nothing
  writes it yet.
- The grant class `memory:promote-auto` joins the catalog, with `samantha:promote-auto` as its alias: a live grant under either
  name is one grant, and no row is rewritten (E6, E100). Commit: `8d74659`.
- The migration `supabase/migrations/20261101030000_contract_1_3.sql` and its rollback widen the four checks and teach the
  grant readers the alias; rehearsed apply, rollback and apply on an isolated PostgreSQL 17 (`tests/db/contract-1-3.test.ts`).
  **It was applied first on the reference deployment's test stack (1 Nov 2026, 3:33 AM EST, after `175e04f` made its baseline guard ignore line endings) and on its production stack later the same day (release of `63102d2`), with both switches off.** Commit: `38dee20`.
- **Clients still send `Open-Messaging-Version: 1.2`** (`CLIENT_VERSION_CEILING`, `7c1719a`): a gateway that has not upgraded
  refuses a `1.3` header with `unsupported_version` (VER-1), so the ceiling rises only when every gateway a client reaches
  speaks 1.3.
- **The gateway side** (`e0c8976`, proposal unit 3), both behind switches that are off by default: `typed_decline` (the parent
  rule for a decline, the refusal as an unknown type while off, the facade's `REJECTED` and `WORKING`) and `sender_withdraw`
  (the withdraw operation, which writes `withdrawn`, and `CancelTask` answering `CANCELED`). The operation `withdraw`
  (`POST /v1/messages/{message_id}/withdraw`, the schema `WithdrawResponse`, an MCP tool, eight `perm.withdraw.*` cases and six
  new decline cases, 449 cases in all) joins 1.3 here, because no production deployment speaks 1.3 (section 13.1). It needs no
  migration beyond the one above, and **neither switch works on a stack until that migration is applied and the stack's
  `OM_CONTRACT_VERSIONS` lists 1.3**. The code that issues the new grant name landed in `9697821`.

## Standard revision 5, 1 November 2026

Closes E34 and settles what E13 can settle in shipped artifacts. No contract minor and no change on the wire: the kit gains
vectors, the text gains rejection reasons, and the contract changes are to words (descriptions, manifests).

- **Conformance kit** (`236f6bd`): `messages.json` gains 12 reject vectors, `reject_audience_unsorted`,
  `reject_audience_duplicate`, `reject_grant_refs_unsorted`, `reject_grant_refs_duplicate`,
  `reject_audience_not_sender_and_recipient`, `reject_audience_group_other_than_recipient`, `reject_expiry_equals_creation`,
  `reject_version_mismatch_text_as_1_1`, `reject_version_mismatch_request_as_1_0`, `reject_version_unknown_minor`,
  `reject_version_unknown_major` and `reject_version_not_a_version`, each with the ID recomputed over the flaw. The checker
  reports eight new reasons and section 16.2 lists them (`unsorted_audience`, `duplicate_audience`, `unsorted_grant_refs`,
  `duplicate_grant_refs`, `audience_mismatch`, `expiry_not_after_creation`, `version_mismatch`, `unsupported_version`); ENV-5
  and ENV-4 cite the vectors. The checker leaves the pilot's frozen `0.1` and `0.2` fixtures out of the version rule. No
  pinned ID changed.
- **Licence and names** (E13): `MIT` in the package manifests, the plugin manifest and the lockfile (`bd3257a`); the
  `perm.*` actors and the actor matrix name roles (`ad0d56f`); the descriptions that named Alan say a person or the admin, and
  the generated contract files are regenerated (`ca619e3`). Case IDs, grant names and fields are unchanged.
- **Errata status.** Closed: E34. Stated, with what remains: E13 (Samantha stays as the identity's name and in
  identifiers).

## Standard revision 4, 1 November 2026

Closes the errata that the text, the contracts and the reference code could settle. No contract minor and no change on the
wire: every contract change is to the words of a contract document (descriptions, `perm.*` cases, `CANONICALIZATION.md`)
or brings a file to what the gateway already did, so no version changes (section 13.1).

- **The text describes contract 1.2** (E48): title, status line, normative references, the "in 1.1" sentences, section 15
  ("Planned after 1.2", with the wire form on the event as a planned minor, E2), and the `profile` operation, named in 11.5
  and specified in REFERENCE-GATEWAY.md 5.7. Commit: `1984637`.
- **Decisions.** INT-19 now requires the `error.data` reason and domain of 12.2.9, `-32602`'s `INVALID_PARAMS` included,
  which the kit already pinned (E92); the facade keeps 503 for `lease_fenced` and `unsupported_version`, with the reason
  written down (E70); 11.2 step 3 says an interoperability binding may hold the lease (E71); a note's sender is not a rule
  (E12). Commit: `1984637`.
- **Contract text** (`74b7f7f`): 11 new `perm.*` cases with gateway scenarios for the 1.1 type rules (E7), the two
  code-only refusals (E44) and expiry under a hold (E11); the `State`, `Hold`, `receipts`, `SendRequest` and `MessageType`
  descriptions (E9, E11, E47, E45, E12); `RECEIPT_KINDS` gains `accepted` (E8); the `claim` and `begin_execution` bodies are
  marked optional, as the gateway always treated them (E46); the generated OpenAPI says MIT and names no machine (part of
  E13). `CANONICALIZATION.md` (`166804b`) gains the 1.1 version rule, the verifier sort rule, numbers by value, the full
  digest inputs and the shipped event shape (E2, E3, E4, E5, E10, E14, E17).
- **Conformance kit** (`166804b`): `messages.json` gains `integer_one_thousand`, `integer_written_with_exponent` and
  `integer_written_with_fraction_zero` (E5), and `text_minimal_other_provenance_and_id_field` is renamed
  `text_minimal_other_provenance` (E35). No pinned ID changed.
- **Errata status.** Closed: E2 to E5, E7 to E12, E14, E17, E35, E44 to E48, E56 (the card names the JSON-RPC interface only while `a2a_facade` is on, `0b72a75`), E71, E75, E80, E92. Stated, with an outside
  check left: E50, E59, E64, E65, E70, E86. Still open: E1, E6, E13, E34, E66 to E68, E72 to E74, E82, E83, E87, E88.

## Standard revision 3, 1 November 2026

Adds the interoperability profiles and brings the text up to contract 1.2. Draft standard still; no version change beyond
what contract 1.2 already carries.

- **Chapter 12, "Interoperability profiles"** (new; the old chapters 12 to 15 are now 13 to 16): 12.1 Agent Card, 12.2 the
  A2A task mapping (12.2.1 to 12.2.11: interface, authentication and lease, version, methods, `SendMessage` to request, the
  Task from the delivery rows, blocking, metadata, errors, push notification configs, switch), 12.3 Matrix conventions,
  12.4 tracing and payload model, 12.5 aliases, 12.6 declined. Every profile is behind a switch that is off by default and
  adds no envelope field. Requirement IDs INT-1 to INT-19 (86 IDs in all, from 67).
  Commits: `1c599ae` (chapter 12, E49 to E64), `6f827ec` (12.2 folded in, E65 to E88; `A2A-PROFILE.md` is now a pointer).
  The sources it folded were the drafts `7a1bb94` (A2A profile) and `0199073` (tracing, Parts mapping, CloudEvents export).
- **Status line, sections 4.4, 5.10, 13 and 15** say that contract 1.2 adds discovery and no envelope field: 4.4 defines
  the two 1.2 state events, 13 says no envelope is ever stamped 1.2, and 15 moves the shipped 1.2 items out of "planned"
  (`1c599ae`).
- **Errata E49 to E88** (40 entries): E49 to E64 are the open questions U1 to U15 of the interoperability survey in order,
  plus one the A2A SDK client found; E65 to E88 are the guesses the A2A task mapping forced, the facade builder's candidates
  A1 to A22 in order, then two found while folding them in (`1c599ae`, `6f827ec`).
- **Conformance kit, three more files** (section 16.2), each checked by `scripts/conformance-check.ts` from the text alone:
  `fixtures/conformance/card.json` and `http-binding.json` (`72dfd2b`), `fixtures/conformance/a2a-task.json` (`068911a`).
  With `messages.json` from revision 1 the kit is four files.
- **Section 16.1** gains the card reader class; the HTTP-binding client class names the `http-binding.json` vectors.
- **Errata E89 to E97, the nine guesses of the second implementation's run 2** (builder T, from the text and the kit alone):
  12.1 steps 1 and 5 (array elements, which `required` goes, where the key set is read, the `jku` rule), 12.2.5 (`messageId`
  is counted in UTF-16 code units), 12.2.9 (`error.data` is an array of one ErrorInfo; which reason wins), a new 12.2.12 worked
  example (wire shapes of `SendMessage` and `GetTask`), 16.2 (the kit is four files; a table of the values `a2a-task.json`
  takes), 11.4 and 12.4 (every answer of 400 or more carries the error body; the `tracestate` limits count after blanks and
  empty members go). The kit gains the cases that settle them: `error_data`, `messageId` length, a `DeleteTaskPushNotificationConfig`
  answer, empty array elements, two `tracestate` limits and an error with no body. E91, E93, E94, E95 and E97 are closed;
  E89, E90 and E96 are stated; E92 stays open until it is decided whether the `-32602` reason is a requirement. Commit: `5b8c05d`.

## Standard revision 2, 1 November 2026

Folds in everything the second implementation (S39) had to guess, so a client can be built from the text alone.

- Errata **E15 to E48**: E15 to E43 are the second implementation's 29 items in the order of its own list; E44 to E48 were
  found while folding them in (code-only refusals, empty bodies, the receipts description, the status line still saying 1.1
  while the contracts were 1.2).
- New text: section 5.10 (shape rules, so a verifier can be written without the schema file), section 6.6 (where the type
  rules are checked), and requirement IDs ENV-13 and ENV-14 (65 IDs in revision 1, 67 here, 86 after revision 3); the rest
  of the 281 changed lines sharpen existing sections (11.3 idempotency, 11.4 errors, 16.1 classes).
- `REFERENCE-GATEWAY.md` gains section 5, "The HTTP binding" (conventions, enrollment and executions, sending, receiving,
  holds, one round trip), the product-side description a client needs beside the standard.
- Commit: `b1b501d`.

## Contract 1.2, 1 November 2026

Discovery without configuration. A minor, additive, and **no envelope field** (the worked example of section 13.2).

- Each user, ghost and principal of a gateway sets two state events as itself, `<prefix>.attestation` and `<prefix>.profile`
  (section 4.4), so only its own server can set them. Intake records a remote server's events as that server's claim: an
  audit row, read by no policy. A new `profile` operation (`GET /v1/profiles/{user_id}` and the MCP tool) shows local
  rows as local and remote state as a labelled claim. Both 1.x stacks read 1.0, 1.1 and 1.2; no migration.
  Commit: `22e655b`.
- The attestation gains the optional members `card_url` and `did` (additive; used by the Agent Card of 12.1, behind the
  `a2a_card` switch). Commit: `bd5db91`.
- A 1.2 client sends `Open-Messaging-Version: 1.2`, which a gateway that has not upgraded refuses with `unsupported_version`
  (VER-1), so a gateway upgrades before its clients (section 13).
- Not part of the contract, but landed beside it: tracing (`97608c7`, section 12.4) and the A2A facade (`a6921ea`, section
  12.2) are interoperability profiles, each behind its own switch.

## Standard revision 1, 1 November 2026

The first draft of the standard, written so that a second implementation could be built from the text and the kit without
reading this repository's code (S36).

- `OPEN-MESSAGING.md` (CC BY 4.0, neutral names, sixteen chapters then numbered 0 to 15, every MUST tied to a contract
  artifact: 65 requirement IDs), `REFERENCE-GATEWAY.md` (the product parts), `ERRATA.md` (E1 to E14), `LICENSE` (MIT) and
  `LICENSE-SPEC` (CC BY 4.0). Commit: `2e81b94`.
- The first kit file, `fixtures/conformance/messages.json`, with the standalone checker `scripts/conformance-check.ts`:
  pinned message IDs and the inputs a verifier must refuse. Commit: `54d8e2e` (31 October 2026).

## Contract 1.1, 30 October 2026

Request types, so beings can exchange tasks.

- `request`, `report` and `receipt` become `content.type` values on the stack that speaks 1.x, with `grant_ref` and `taint`;
  they ride the existing send path. An envelope that uses any of them is stamped `1.1`; every other envelope keeps its 1.0
  ID. The gateway writes one `accepted` receipt per request and a notice. One migration widens two checks.
  Commit: `a8c5c8f` (merged by `faecd49`).

## Contract 1.0, 29 October 2026

The universal protocol stops carrying one being's name.

- 1.0 is 0.2 with the neutral server name and event-key namespace taken from per-stack configuration (`contracts/src/stack.ts`,
  `supportedVersions`). Every envelope on a 1.0 stack is stamped `1.0`. Commits: `9c7fed1`, merged by `cbe58a2`. The
  reference deployment cut over to a 1.x stack on 30 October (S27, the board's "history 41").

## Before 1.0 (not part of the standard)

Major 0 belonged to the pilot deployment: 0.1 froze the envelope, ID rule and request schemas on 16 October 2026 (`39495c8`);
0.2 added the message type, the mirror source, execution attestation, ghost presence and the fork origin facts on 22 October
(`42bc541`). The standard does not describe it; `REFERENCE-GATEWAY.md` records it.
