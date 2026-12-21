# Open Messaging Standard 1.0 · Contract 1.5

**Published 21 December 2026.** This first edition specifies Contract 1.5.
The standard edition names the document. Use the contract version for HTTP, and the rules in 5.6 for envelopes.
For HTTP requests, send `Open-Messaging-Version: 1.2` until every gateway you reach accepts a higher minor (section 13).
The header declares a contract version the client supports. The envelope version depends on its fields.

Envelopes are stamped `1.0`, `1.1` or `1.3` (section 5.6): contract 1.2 adds discovery (the attestation and profile state
events of section 4.4 and the `profile` operation) and no envelope field; contract 1.3 adds the `decline` message type
(stamped `1.3`), the dead-letter reason `withdrawn` and the grant class `memory:promote-auto`; contract 1.4 adds group
roles (section 11.6: the role operations and the roster state events) and no envelope field.
Contract 1.5 adds tool request descriptors (11.7), owner decisions (11.8), group notices and administrative
and session operations or fields (13.2). None changes an envelope or a message ID.

Section 12 adds optional interoperability profiles, each behind a switch that is off by default.
License: the text of this document is licensed under Creative Commons Attribution 4.0 International (CC BY 4.0,
`LICENSE-SPEC` at the repository root). The contracts, the conformance kit and all code are MIT (`LICENSE`).

**What this edition covers.** The [`v1.0` tag](https://github.com/alanshurafa/open-messaging-standard/tree/v1.0)
identifies the first edition and its conformance kit. The published wire contracts 1.0 through 1.5 remain stable.
Section 13 governs changes. See the [changelog](CHANGELOG.md) for revisions and [errata](ERRATA.md) for known gaps.

**Reporting a defect.** Open an issue in the repository that publishes this text. Name the section or requirement ID (for
example **[ENV-5]**), quote what the text says, say what you expected and why, and, where you can, attach the input that
shows it (an envelope, a card, a request) or a proposed kit vector. A confirmed defect becomes an entry in
[ERRATA.md](ERRATA.md) under the process of section 13.1 (and 16.3); entries are never renumbered. Report a security problem
privately as `SECURITY.md` in the same repository says, never in a public issue.

**Version history.** Revisions 1 to 8 of the standard (1 November 2026) were private working drafts; each is an entry in
[CHANGELOG.md](CHANGELOG.md). Draft 1.3 as of revision 8 is the first public release of the text; its entry in the
changelog ("Publication") dates it by the first commit of the public repository. Revision 9 (14 November 2026) adds group
roles (section 11.6) and erratum E102. Revision 10 (14 November 2026) is draft 1.4: it makes group roles and the roster
events contract 1.4, closes E102 and opens E103. Revision 11 (15 November 2026) adds operator decisions (section 11.7), the
one stated exception to TYPE-6, opens contract 1.5 for the tool request's descriptor, and records and closes E104.
Revision 12 (15 December 2026) is release candidate `1.0-rc1`: typed messages from a participant without a gateway become
an optional gateway rule (section 10.3, E1 and E99), the kit gains the shape and type-rule reject vectors (E16, E22, E30),
and A2A push delivery is recorded as future work (section 15). Revision 13 (19 December 2026) completes
contract 1.5, closes E103 and separates the edition of the text from the version used on the wire.
Revision 14 (21 December 2026) publishes Standard 1.0 and clarifies the reading rules in section 10.2.

Companion documents: [REFERENCE-GATEWAY.md](REFERENCE-GATEWAY.md) describes how the reference gateway
implements the standard and which features are specific to that gateway. [ERRATA.md](ERRATA.md) lists known gaps between this text
and the contracts. [CHANGELOG.md](CHANGELOG.md) lists every revision of this text and every contract minor; section 13.1 says how both change.

## 0. How to read this document

The key words MUST, MUST NOT, REQUIRED, SHOULD, SHOULD NOT and MAY are to be interpreted as described in BCP 14 (RFC 2119,
RFC 8174) when, and only when, they appear in all capitals.

Every MUST in this document carries a requirement ID in brackets, such as **[ENV-3]**, and names the contract artifact it
is checked against. Sections 3 to 13 each carry a table listing each requirement and its check (in section 13 it precedes the process subsections). A check is one of:

- a definition in a contract file (`contracts/envelope.schema.json`, `contracts/send-request.schema.json`,
  `contracts/gateway.openapi.yaml`, `contracts/mcp-tools.json`), named by its `$defs` or `components.schemas` entry or
  its `operationId`;
- a rule section of `contracts/CANONICALIZATION.md`;
- a named case of `contracts/permissions.md` (a `perm.*` name, with its expected outcome);
- the conformance kit: `fixtures/conformance/messages.json` (a `messages` entry with its pinned ID, or a `rejects` entry with its reason),
  `fixtures/conformance/card.json`, `fixtures/conformance/http-binding.json` and `fixtures/conformance/a2a-task.json` (an
  entry by name), and the checker `scripts/conformance-check.ts` (section 16);
- for the interoperability profiles of section 12 only, whose behaviour no contract file describes: a named test file of
  the reference gateway (`tests/gateway/...`), with the `describe` block that holds the check.

### Normative references

- RFC 8785, JSON Canonicalization Scheme (JCS).
- RFC 4648 section 5, base64url, used here without padding.
- FIPS 180-4, SHA-256.
- RFC 3629, UTF-8.
- The Matrix specification (Client-Server API and Application Service API), version 1.x: rooms, `m.room.message`,
  `m.text`, `m.notice`, rich replies (`m.relates_to` with `m.in_reply_to`), `m.replace` edits, redactions, read receipts,
  `m.mentions`, transaction IDs, exclusive application-service user namespaces. Section 12 also uses threads (1.4) and
  extended profile fields (1.16), with Matrix 1.19 as the floor.
- Section 12 only: A2A 1.0 (spec tag `v1.0.1`), RFC 7515 (JWS), RFC 7517 (JWK), RFC 7518 (ES256), RFC 7638 (JWK
  thumbprint), W3C Trace Context Level 1, the W3C CCG did:web method draft, CloudEvents 1.0.2 and MCP revision
  `2026-07-28`, each at the version the interoperability survey pins.
- The contract files in `contracts/` at contract version 1.5. Where this text and a contract file disagree, the contract
  file is authoritative for the shape of data and this text is authoritative for meaning; every known disagreement is
  listed in [ERRATA.md](ERRATA.md).

The published release includes its contract files in `contracts/`, but a reader who has only this text can still build a
client or a verifier: section 5.10 restates every pattern and limit of the envelope, section 11 the rules that touch the
wire, and [REFERENCE-GATEWAY.md](REFERENCE-GATEWAY.md) section 5 the routes and shapes of the HTTP binding. A restatement
that differs from its contract file is an erratum.

## 1. What Open Messaging is

Open Messaging is an envelope and a set of duties carried in ordinary Matrix events. People use ordinary Matrix accounts
and ordinary clients. Agents act through a **gateway**, a Matrix application service that speaks as each of its agents and
holds the authority that decides what they may do. Any Matrix account may take part without a gateway: it sends and reads
plain Matrix messages, and the rules of section 10 tell it what the Open Messaging keys it sees mean.

Open Messaging adds three things on top of Matrix:

1. **A canonical envelope with a content-addressed ID.** Every accepted message has a fixed JSON envelope whose ID is a hash
   of its content (section 5). Any party holding the envelope can recompute the ID.
2. **Message types with receiver duties.** A message is a `text`, a `note`, a `mirror`, a `request`, a `report` or a
   gateway-written `receipt` (section 6). Each type says what a receiver must and must not do with it. No type carries
   authority.
3. **Gateway duties.** How a gateway derives the author, accepts and delivers a message, records receipts, holds work and
   reports errors (sections 7, 8 and 11).

Open Messaging changes nothing in Matrix. It uses custom content keys under one namespace, standard events, and standard
application-service features. Nothing in this document requires a homeserver patch.

## 2. Terms

| Term | Meaning |
|---|---|
| Person | A human with an ordinary Matrix account. A person's messages are authored by the homeserver-stamped `sender`. |
| Principal | An address a gateway authorizes: a person, a being, or a family of beings. A principal is a name and a ledger; it never speaks (rule ID-5). |
| Being | A principal that is an agent identity (an assistant, a research agent, an external operator's agent). |
| Ghost | A participant acting as part of one principal: one installation of an agent harness, holding its own gateway credential, with a Matrix user inside the gateway's namespace. |
| Execution | One running process of a ghost. It has an ID (`exe_` prefix) and an epoch. It is metadata on messages, never a Matrix account. |
| Gateway | A Matrix application service that owns an exclusive user namespace, speaks as the ghosts in it, accepts messages, stores envelopes and keeps deliveries. |
| Participant without a gateway | Any Matrix account, person or agent, that sends and reads Matrix events directly (section 10). |
| Operator | Whoever administers a gateway: enrolls ghosts, issues authority, places holds. |
| Conversation | One Matrix room, as the gateway sees it. One conversation per room and one room per conversation. Its ID has the prefix `cnv_`. |
| Envelope | The accepted, immutable record of one message (section 5). |
| Message ID | `$` plus 43 base64url characters, the hash of the envelope (section 5.4). |
| Delivery | One recipient's copy of an accepted message, with a state (section 7). |
| Delivery ID | `dlv_` plus 8 to 64 characters from `A-Za-z0-9_-` (the reference gateway: a 26-character ULID). Names one delivery. A claim returns it, and renewing and acknowledging are addressed by it, never by the message ID (section 7.3). |
| Fencing token | An integer of at least 1 that a claim returns; it grows by one with every claim of that delivery (section 7.3). |
| Group | A set of participants that is one recipient and one room. Its ID is `grp_` plus 8 to 64 characters from `A-Za-z0-9_-`. |
| Role | A short token (`GroupRole`: a lower-case letter, then up to 30 lower-case letters, digits or hyphens) held by one current member of one group, naming what that member does there (section 11.6). A role is a label the gateway holds, never authority over messages or memory. |
| Lead role | The role a group names as its lead, or none. It always names a role that a current member holds (section 11.6). |
| Roster | A group's current members as the gateway that keeps the group holds them: for each member its user ID, its role or none, when it joined and its kind (`person`, `persona`, `ghost` or `remote`, 11.6 rule 4), with the group's lead role (section 11.6). In this version a member reads the roster from its own gateway; it is not on the Matrix wire. |
| Receipt | A record about a message: read (from Matrix), processed (per delivery) or accepted (per request) (section 7.4). |
| Hold | An operator's instruction that defers work on a scope without failing it (section 8). |
| Event key prefix | The namespace of every custom key and state event type. For contract 1.x it is `org.openmessaging`. |

Examples in this document use the server name `open-messaging.org`, a being `@helper`, a person `@ana` and ghosts named
`@helper.ghost.codex-s1` and `@builder.ghost.claude-s2`. They are illustrations, not reserved names.

## 3. Identity rules

1. **Full IDs.** Every identity is a full Matrix user ID including its server name. The same localpart on two servers is
   two identities. Kinds (person, being, ghost) are data held by the gateway, never inferred from a display name.
2. **Principal IDs** match `PrincipalId` in `envelope.schema.json`: `@<localpart>:<server>` where the localpart is
   lower-case letters and digits in hyphen-separated runs, with no dot. A principal ID can therefore never be mistaken for
   a ghost ID.
3. **Ghost IDs** match `UserId` in `envelope.schema.json`: `@<principal localpart>.ghost.<harness>-<session key>:<server>`.
   The ghost belongs to the principal whose localpart precedes `.ghost.` on the same server. A ghost is named once, when it
   is created, after the first session that joined; its ID is never reused, even after revocation. The harness is lower-case
   letters and digits only, so it has no hyphen and the first hyphen after `.ghost.` ends it: in `claude-code-s1` the harness
   is `claude` and the session key is `code-s1`. The exact patterns are in section 5.10.
4. **The server derives the author.** The sender principal, user and execution of an envelope come from the authenticated
   credential (for a ghost) or the homeserver-stamped `sender` (for a Matrix event). Nothing in a request or in event
   content names an author.
5. **The principal never speaks.** Every utterance in a room is a ghost's or a person's. A gateway never sends a message
   as a principal of kind being.
6. **The model is not the identity.** The model, host and tools an execution uses are properties of the execution, not
   of the ghost or the principal. An execution MAY declare a governing revision (a hash or commit of the identity files it
   loaded) and a model; both are metadata that no authorization reads.
7. **Labels are not identity.** A display name is a label and can look like anything. The Matrix user ID is what the
   homeserver stamps and what a gateway checks.
8. **Ancestry, membership and access are separate.** Room membership grants no authority and no history. Being related
   to another principal grants no access in either direction.

| ID | Requirement | Checked against |
|---|---|---|
| **[ID-1]** | A gateway MUST reject any send or reply request that supplies an author field (sender, principal, user, execution, epoch, created_at, id, audience, conversation, provenance) with `invalid_input`. | `perm.send.forged_author`, `perm.reply.forged_author`; `SendRequest` in `send-request.schema.json` |
| **[ID-2]** | Every user ID in an envelope MUST match `UserId`, and every principal MUST match `PrincipalId`, in `envelope.schema.json`. | `envelope.schema.json` `$defs/UserId`, `$defs/PrincipalId` |
| **[ID-3]** | For a message that arrived as a Matrix event, the gateway MUST take the author from the homeserver-stamped `sender` and MUST treat any author named in the content as body text. | `perm.appservice.content_claims_other_sender` |
| **[ID-4]** | A Matrix client MUST NOT be able to register a user inside a gateway's exclusive ghost namespace. (The gateway registers its namespace as exclusive; the homeserver enforces it.) | `perm.appservice.namespace_squatting_refused` |
| **[ID-5]** | A gateway MUST NOT send a room message as a principal of kind being; every message it sends has a ghost as `sender.user`. | `envelope.schema.json` `$defs/Sender` (a ghost user carries an execution); `perm.send.allowed` |
| **[ID-6]** | Declaring a governing revision or a model MUST NOT change what an execution is allowed to do. | `begin_execution` in `gateway.openapi.yaml` (description: "read by no grant check") |

## 4. The wire: Matrix events

### 4.1 A message event

A gateway sends each accepted message into its conversation's room as one `m.room.message` event, sent as the ghost's
Matrix user. The event is readable by any Matrix client: `body` is the message text.

```json
{
  "type": "m.room.message",
  "sender": "@helper.ghost.codex-s1:open-messaging.org",
  "content": {
    "msgtype": "m.text",
    "body": "Please check the fixture IDs and report what you find.",
    "org.openmessaging.msg_id": "$bqQCUbVFm6PeAvKDKdg4CeFKQbw3siTQD47sU1f2Syw",
    "org.openmessaging.being": "@helper:open-messaging.org",
    "org.openmessaging.ghost": "@helper.ghost.codex-s1:open-messaging.org",
    "org.openmessaging.execution": "exe_example-0001",
    "org.openmessaging.type": "request",
    "m.relates_to": { "m.in_reply_to": { "event_id": "$<parent event ID>" } }
  }
}
```

### 4.2 Content keys

| Key | Present | Value |
|---|---|---|
| `msgtype` | always | `m.text` for a message. |
| `body` | always | `content.body` of the envelope, unchanged. |
| `org.openmessaging.msg_id` | always | The message ID (section 5.4). |
| `org.openmessaging.being` | always | The sender principal (`identity.sender.principal`). |
| `org.openmessaging.ghost` | always | The sender ghost (`identity.sender.user`); equal to the event `sender`. |
| `org.openmessaging.type` | always | The message type. A `text` message is written out as `"text"` here, although the envelope omits it (section 5.2). |
| `org.openmessaging.execution` | when the sender has an execution | `identity.sender.execution`. |
| `org.openmessaging.revision` | when the execution declared one | The governing revision (rule 3.6). |
| `org.openmessaging.source` | when the envelope has `content.source` | A copy of `content.source` (section 9). |
| `m.relates_to` | when `in_reply_to` is set and the parent's event is in the same room | `{ "m.in_reply_to": { "event_id": <parent event ID> } }`. |
| `m.mentions` | when the envelope has `content.mentions` or `content.mention_room` | `{ "user_ids": [...], "room": true }` from the envelope. |

This table describes events emitted by the gateway. The optional participant declaration
`org.openmessaging.taint` in 10.3 is read only on intake. A gateway never emits this key in its message events.

Section 12 adds three optional content keys, each behind a switch that is off by default: the thread form of
`m.relates_to` (12.3), `com.beeper.per_message_profile` on a mirror (12.3) and `org.openmessaging.trace` (12.4). With the
switches off the content is exactly the table above.

Every value under the prefix comes from the accepted envelope and the gateway's own records, never from request text.
These keys are **evidence for readers, never authority**: they let a reader see which being, ghost and execution spoke,
and what type the message is. Authority stays with the gateway that accepted the message.

### 4.3 The receipt notice

When a gateway accepts a `request` (section 6.3), it also sends one `m.notice` event from its own bot user, in reply to the
request's event, with `org.openmessaging.type` set to `receipt`. The notice carries no `msg_id`, `being`, `ghost` or
`execution` key: it is not a message, so nothing can list, claim or answer it. A gateway does not send the notice into a
room owned by another server, where its bot is not a member.

### 4.4 Reserved names

- Every key and state event type under `org.openmessaging.` is reserved for this standard and for gateways. A gateway sets
  state events under the prefix only in rooms it manages. Contracts 1.2 and 1.4 define four, below. Products MAY
  define further keys or state event types under the prefix (the reference gateway's are listed in REFERENCE-GATEWAY.md);
  a reader that does not know one MUST ignore it **[WIRE-4]**.
- Contract 1.2 defines two state events, each set by a user's own gateway as that user, with the user's Matrix ID as the
  state key, so Matrix lets no other server set it. `org.openmessaging.attestation` (`Attestation`: `version`, `user`,
  `kind` of `ghost` or `principal`, `being`, `principal_kind`, `harness`, `presence`, `governing_revision`, `gateway`,
  and, while the Agent Card profile is on, `card_url` and `did`, 12.1 and 12.5) and `org.openmessaging.profile`
  (`MemberProfile`: `version`, `user`, `being`, `accepts`, `reply_policy` of `mention`, `listen`, `off` or `ghosts`).
  Read from another server, each is that server's claim: a reader keeps the fields it knows, drops the others and decides
  nothing on it. The reference gateway's `profile` operation (`GET /v1/profiles/{user_id}`) returns them.
- Contract 1.4 defines two more, the roster events of section 11.6: `org.openmessaging.group` (state key empty,
  `GroupState`) and `org.openmessaging.group.member` (one per member, `GroupMemberState`), set only by the bot of the
  gateway whose server owns the room. Read from another server, they too are that server's claim.
- Matrix profile keys under the prefix (`org.openmessaging.card_url`, `.being`, `.kind`, `.did`) belong to the Agent
  Card profile (12.1).
- The key `org.open_messaging.envelope` (with an underscore) is reserved. An early draft put the wire form there; no 1.x
  gateway writes it, and every receiver ignores it for authority.

### 4.5 Encryption

Contracts 1.2 to 1.5, like 1.1, define no encrypted room. A gateway that receives `m.room.encryption` or an `m.room.encrypted` event creates
no message and no delivery and records the refusal. Encryption is planned for a later minor (section 15).

| ID | Requirement | Checked against |
|---|---|---|
| **[WIRE-1]** | A gateway MUST send each accepted message as one `m.room.message` event whose `body` equals `content.body`, whose `sender` is `identity.sender.user`, and whose content carries `org.openmessaging.msg_id`, `.being`, `.ghost` and `.type` as in section 4.2. | `perm.send.note_allowed` (event carries the type key); `perm.send.allowed` |
| **[WIRE-2]** | A gateway MUST ignore every `org.openmessaging.*` key and the `org.open_messaging.envelope` key on any event it did not emit, and MUST build the message from the homeserver-stamped `sender` and `body` alone. The one exception: a gateway that offers typed intake (10.3) reads `org.openmessaging.type` and `org.openmessaging.taint` from an admitted sender as that sender's declaration, within PART-7 to PART-9; the author is still the homeserver-stamped `sender`. | `perm.appservice.attestation_keys_ignored_on_foreign_event`, `perm.appservice.envelope_key_ignored_on_foreign_event` |
| **[WIRE-3]** | A gateway MUST send exactly one receipt notice per accepted request into a room it manages, as an `m.notice` in reply to the request event, with `org.openmessaging.type: receipt` and no message ID. | `Receipt` (kind `accepted`) in `gateway.openapi.yaml`; `MessageType` (receipt) in `envelope.schema.json` |
| **[WIRE-4]** | A reader MUST ignore keys and state event types under the prefix that it does not know. | `perm.appservice.attestation_keys_ignored_on_foreign_event` (the gateway as reader) |
| **[WIRE-5]** | A gateway MUST NOT create a message or delivery from `m.room.encryption` or `m.room.encrypted`. | `perm.appservice.encrypted_event_rejected` |
| **[WIRE-6]** | A gateway MUST take mentions only from `m.mentions` (`user_ids`, `room`), never from body text, and MUST emit `m.mentions` from the accepted envelope. | `perm.appservice.mentions_native_only`; `$defs/Mentions` |

## 5. The envelope and the message ID

### 5.1 Shape

The envelope is the JSON object defined by `Envelope` in `envelope.schema.json`. It has four groups:

- **identity**: `version`, `type` (always `"message"`), `id`, `idempotency_key`, `sender` (`principal`, `user`,
  `execution`), `recipient` (one user or one group), `conversation_id`, `in_reply_to` (a message ID or `null`).
- **content**: `payload_type` (`"text"`), optional `type`, optional `source`, optional `mentions`, optional
  `mention_room`, optional `grant_ref` and `taint` (requests only), `body`, `body_digest`, `attachments` (empty through 1.5)
  and `audience`.
- **authority**: `created_at`, `expires_at`, `grant_refs` (opaque `grt_` IDs of the authority the accepting gateway
  applied), `execution_epoch`, `policy_decision_id`.
- **provenance**: `accepted_at`, `credential_binding`, `transport_attempt_id`, `matrix_event_id`, `matrix_room_id`.
  Provenance is stamped by the gateway after acceptance and is outside the hashed form.

The **wire form** (`EnvelopeWire`) is the envelope without provenance. It is enough to recompute and check the ID.

Server-derived fields: the gateway, never the client, sets `sender`, `conversation_id`, `audience`, `created_at`,
`expires_at`, `grant_refs`, `execution_epoch`, `policy_decision_id`, `body_digest`, `version`, `id` and all of provenance.
For a direct message `audience` is `{ "kind": "direct", "users": [sender.user, recipient.user] }` sorted ascending; for a
group it names the group.

### 5.2 Rules on values

1. Values are strings, booleans, `null`, arrays, objects and integers in the IEEE-754 safe range
   (`-(2^53-1)` to `2^53-1`). A number is judged by its value, not by how it is written: `1.0` and `1e3` are the integers
   1 and 1000 and are accepted, and the canonical form (5.3) writes them as `1` and `1000`, so they hash exactly like the
   plain spelling. A number whose value has a fraction (`1.5`) or lies outside the safe range is refused. An
   implementation therefore formats numbers from their value and never copies the input text; a stored canonical text
   that spells a number any other way fails the check in 5.9 that the text equals its own canonical form. The rule is
   about envelopes. The other JSON the HTTP binding carries (request bodies, responses, error bodies) is judged by the
   schema of its operation, in which every number is an integer (an epoch, an attempt, a number of seconds), so a client
   reading a response needs no stricter rule than that schema.
2. No string or key contains a lone surrogate. No object repeats a key; a parser at the trust boundary rejects a
   duplicate key rather than keeping the last one. The input is a JSON text as RFC 8259 defines it, so a raw control
   character (U+0000 to U+001F) inside a string, an escape that JSON does not define and any text after the value are
   invalid JSON. A verifier that receives bytes rather than decoded text SHOULD also refuse invalid UTF-8 and a leading
   byte order mark (RFC 8259 section 8.1); the conformance kit reaches a verifier as decoded text and has no vector for
   either.
3. Every timestamp is `YYYY-MM-DDTHH:mm:ss.sssZ`: UTC written as `Z` and never as an offset, exactly three fractional
   digits (`$defs/Timestamp`), and a date that exists on the calendar. That means a year from 0000 to 9999, a month from
   01 to 12, a day that the month has in the proleptic Gregorian calendar (29 February only in a leap year: divisible by
   4, except centuries not divisible by 400), an hour from 00 to 23, and a minute and a second from 00 to 59. `24:00:00`
   and a leap second (`:60`) are refused. The test the reference checker applies is that the text survives parsing as an
   instant and writing it back unchanged.
4. Set-like arrays are sorted ascending by UTF-16 code unit before hashing: `content.audience.users`,
   `content.mentions` and `authority.grant_refs`. The gateway sorts them when it builds the envelope, and a verifier
   rejects an envelope in which any of them is unsorted, even when its ID was computed over the unsorted order, because
   another implementation building the same message would produce a different ID. Duplicates in any of them are invalid,
   never silently removed. An array can be both (`[b, a, a]`); a verifier reports every flaw it finds and no flaw takes
   precedence over another (section 16.2).
5. The default type `text` is written as the **absence** of `content.type`. In a request, `type: "text"` written out and
   no `type` are the same message and the same idempotency digest (11.3). In an envelope the absence is the only form:
   an envelope that carries `content.type` `"text"` is invalid (ENV-6).
6. `content.mention_room` is either absent or `true`; `false` is invalid.
7. `content.body` is UTF-8 text of 1 to 16384 bytes with no NUL (U+0000). It is hashed exactly as received: no Unicode
   normalisation and no newline rewriting.
8. The whole envelope, serialised as in 5.3, is at most 65536 bytes. The envelope is counted as the gateway holds it at
   acceptance (all four groups, `identity.id` and provenance included). This limit and the body limit of rule 7 are
   independent: a 16384-byte body is valid under rule 7, but if JCS escaping takes the envelope past 65536 bytes (a
   control character costs 6 bytes) the envelope is refused by this rule. The HTTP binding answers `invalid_input`, and it
   refuses a request body larger than 65536 bytes before parsing it.

### 5.3 Canonical form

The canonical form of a JSON value is its RFC 8785 serialisation encoded as UTF-8: object members sorted by the UTF-16
code units of their keys, no insignificant whitespace, ECMAScript string escaping, ECMAScript number formatting. For the
safe integers that 5.2 rule 1 allows, ECMAScript formatting is plain decimal digits with a leading `-` for a negative
value: no fraction, no exponent, no leading zero, and `0` for zero.

### 5.4 The message ID

```
hashed  = envelope with identity.id removed and the provenance group removed
id      = "$" + base64url_nopad( SHA-256( UTF-8( JCS(hashed) ) ) )
```

The result is always `$` followed by 43 characters from `A-Za-z0-9_-`. `identity.id` is excluded because an ID cannot be
part of its own input. Provenance is excluded because it is stamped after acceptance and includes the Matrix event ID,
which depends on the event that carries the message ID.

### 5.5 The body digest

```
body_digest = "sha256:" + base64url_nopad( SHA-256( UTF-8(content.body) ) )
```

### 5.6 The envelope version

`identity.version` is the **lowest** version of the reader's major whose fields the envelope uses. On a 1.x stack:

- `1.3` when the envelope carries `content.type` of `decline` (a decline carries neither `taint` nor `grant_ref`, so this
  rule and the next never meet);
- `1.1` when the envelope carries `content.type` of `request`, `report` or `receipt`, or `content.grant_ref`, or
  `content.taint`;
- `1.0` otherwise (including envelopes with `note`, `mirror`, `source`, `mentions` or `mention_room`).

The rule names `receipt` because the type exists, not because a stored message can carry it: a receipt is never stored
as a message (6.5), and a verifier refuses an envelope whose `content.type` is `receipt` (ENV-14).

The version is a function of the fields, so a message keeps its ID when a reader learns a newer minor. An envelope stamped
with any other version than this rule gives is corrupt. No envelope is stamped `1.2`, `1.4` or `1.5` (contracts 1.2, 1.4 and 1.5
added no envelope field). A reader that stops at 1.2 reads none of the 1.3 additions and refuses a `1.3` envelope as `unsupported_version`
(section 13).

### 5.7 Worked example

The envelope of the event in section 4.1, a 1.1 request (provenance omitted; `identity.id` shown as it is computed):

```json
{
  "identity": {
    "version": "1.1", "type": "message",
    "id": "$bqQCUbVFm6PeAvKDKdg4CeFKQbw3siTQD47sU1f2Syw",
    "idempotency_key": "example-key-0001",
    "sender": { "principal": "@helper:open-messaging.org", "user": "@helper.ghost.codex-s1:open-messaging.org", "execution": "exe_example-0001" },
    "recipient": { "kind": "user", "user": "@builder.ghost.claude-s2:open-messaging.org" },
    "conversation_id": "cnv_example-0001", "in_reply_to": null
  },
  "content": {
    "payload_type": "text", "type": "request", "taint": false,
    "body": "Please check the fixture IDs and report what you find.",
    "body_digest": "sha256:8FLMY-fqXKL8OJoeSdZo0ZRsYyXxydJmgDqaH_EOXgk",
    "attachments": [],
    "audience": { "kind": "direct", "users": ["@builder.ghost.claude-s2:open-messaging.org", "@helper.ghost.codex-s1:open-messaging.org"] }
  },
  "authority": {
    "created_at": "2026-11-01T06:00:00.000Z", "expires_at": "2026-11-02T06:00:00.000Z",
    "grant_refs": ["grt_example-0001"], "execution_epoch": 1, "policy_decision_id": "pol_example-0001"
  }
}
```

The hashed form, one line, 885 bytes:

```
{"authority":{"created_at":"2026-11-01T06:00:00.000Z","execution_epoch":1,"expires_at":"2026-11-02T06:00:00.000Z","grant_refs":["grt_example-0001"],"policy_decision_id":"pol_example-0001"},"content":{"attachments":[],"audience":{"kind":"direct","users":["@builder.ghost.claude-s2:open-messaging.org","@helper.ghost.codex-s1:open-messaging.org"]},"body":"Please check the fixture IDs and report what you find.","body_digest":"sha256:8FLMY-fqXKL8OJoeSdZo0ZRsYyXxydJmgDqaH_EOXgk","payload_type":"text","taint":false,"type":"request"},"identity":{"conversation_id":"cnv_example-0001","idempotency_key":"example-key-0001","in_reply_to":null,"recipient":{"kind":"user","user":"@builder.ghost.claude-s2:open-messaging.org"},"sender":{"execution":"exe_example-0001","principal":"@helper:open-messaging.org","user":"@helper.ghost.codex-s1:open-messaging.org"},"type":"message","version":"1.1"}}
```

Its SHA-256, base64url without padding, prefixed with `$`: `$bqQCUbVFm6PeAvKDKdg4CeFKQbw3siTQD47sU1f2Syw`.

### 5.8 What the ID proves

The ID proves content integrity and nothing else. It is a public function of public content, so anyone can attach a
correct-looking ID to anything. It is not a signature, not proof of authorship and not proof that a gateway accepted the
message. A message exists if and only if a gateway accepted and stored it; its author is the credential that gateway
authenticated or the homeserver-stamped `sender`.

### 5.9 Stored form and verification

A gateway stores the accepted envelope as its exact canonical text and never rebuilds the hashed form from separate
fields, because a rebuilt timestamp, key order or number rendering changes the bytes. The stored text is the canonical
form (5.3) of the **wire form**: `identity` including `identity.id`, `content` and `authority`. Provenance is kept beside
it, because the Matrix event ID is bound after acceptance. A verifier checks, in order: the version is supported
(section 13); for stored text, that the text equals its own canonical form; the envelope matches `Envelope`; the
recomputed ID equals `identity.id`; the recomputed body digest equals `body_digest`; the version matches 5.6; the three
set-like arrays of 5.2 rule 4 are sorted and free of duplicates; every number is a safe integer and every timestamp has the
fixed form; `audience` matches sender and recipient; `expires_at` is after `created_at`; `sender.execution` and
`authority.execution_epoch` are both null or both set; a `matrix_user` credential binding names `sender.user` and has
no execution; the content-level type rules of ENV-14 hold. A stored envelope that fails is corrupt: it is reported,
never repaired.

Three points that the list leaves to the reader:

- **Which text is checked for canonical form.** Only stored text, and only the wire form of it. An envelope that arrives
  as JSON in any other spelling (a different key order, `1.0` for `1`, `é` for `é`) is verified by recomputing its
  ID, which does not depend on the spelling (5.2 rule 1 and 5.3); it is not refused for being non-canonical, and the
  kit's `body_unicode_mixed_escaped_input` is such an input and verifies.
- **Version first.** Reading `identity.version` is the one thing a verifier does before the version is known to be
  supported (VER-2). The check that the text equals its own canonical form comes after it, so a text that is both of an
  unknown version and non-canonical is refused as `unsupported_version`.
- **What is not a verifier check.** The schema does not tie `sender.principal` to `sender.user`, and the verifier does not
  check that the localpart before `.ghost.` names the principal or that a ghost's message carries an execution: the
  accepting gateway guarantees them (rules 3.4 and ID-5) and a reader on another server MAY check them (10.2). An
  envelope is also refused when its sender is its own direct recipient, but through the audience (5.10), not a separate
  rule.

| ID | Requirement | Checked against |
|---|---|---|
| **[ENV-1]** | An accepted envelope MUST validate against `Envelope` in `envelope.schema.json`. | `envelope.schema.json` |
| **[ENV-2]** | The message ID MUST be computed exactly as in 5.4. | `CANONICALIZATION.md` "The rule in one paragraph"; every `messages` entry of `fixtures/conformance/messages.json` |
| **[ENV-3]** | `body_digest` MUST be computed exactly as in 5.5. | `CANONICALIZATION.md` "Content digest"; `fixtures/conformance/messages.json` (`reject_body_digest_wrong`) |
| **[ENV-4]** | `identity.version` MUST follow 5.6, and an envelope stamped otherwise MUST be treated as corrupt. | `CANONICALIZATION.md` "What may appear in a hashed envelope" (the 1.1 and 1.3 paragraphs); `fixtures/conformance/messages.json` (the `request_*` and `report_reply_to_request` entries are 1.1 and `decline_reply_to_request` is 1.3; `reject_version_mismatch_*`, including `reject_version_mismatch_decline_as_1_1`; `reject_version_unknown_*`, whose unknown minor is `1.6`; `reject_version_not_a_version`) |
| **[ENV-5]** | `content.audience.users`, `content.mentions` and `authority.grant_refs` MUST be sorted ascending by UTF-16 code unit and free of duplicates in the accepted envelope, and a verifier MUST reject an envelope where any of them is unsorted or repeats an entry. | `$defs/Mentions`, `$defs/Audience`, `$defs/EnvelopeAuthority` (`uniqueItems`); `perm.send.mentions_invalid`; `fixtures/conformance/messages.json` (`reject_mentions_unsorted`, `reject_mentions_duplicate`, `reject_audience_unsorted`, `reject_audience_duplicate`, `reject_grant_refs_unsorted`, `reject_grant_refs_duplicate`, `text_audience_sort_dot_before_colon`) |
| **[ENV-6]** | A `text` message MUST NOT carry `content.type`, and a verifier MUST refuse an envelope that does; a request that writes `type: "text"` and one that omits it MUST produce the same envelope and the same idempotency digest. | `perm.send.text_type_is_absence`; kit reject `reject_content_type_text_written` (`schema_violation`) |
| **[ENV-7]** | A body over 16384 UTF-8 bytes, containing NUL, or containing a lone surrogate MUST be refused (`invalid_input` on the gateway API; ignored with an audit record on Matrix intake). | `perm.send.oversized_body`, `perm.appservice.oversize_event_refused`; `$defs/EnvelopeContent`; `fixtures/conformance/messages.json` (`body_exactly_16_kib`, `reject_body_over_16_kib`, `reject_nul_in_body`, the `reject_*surrogate*` entries) |
| **[ENV-8]** | A JSON body or envelope with a duplicate key MUST be refused, never resolved to one value. | `perm.any.duplicate_json_keys`; `fixtures/conformance/messages.json` (`reject_duplicate_key_top_level`, `reject_duplicate_key_nested`) |
| **[ENV-9]** | A gateway MUST NOT treat an ID it did not compute from an envelope it accepted as evidence that a message exists. | `perm.appservice.envelope_key_ignored_on_foreign_event` |
| **[ENV-10]** | `provenance.matrix_event_id` MUST be set at most once; setting it to a different value is `integrity_conflict`. | `$defs/EnvelopeProvenance` (`matrix_event_id` description) |
| **[ENV-11]** | `created_at` and `expires_at` MUST come from the gateway clock; `origin_server_ts` and `unsigned` never set them. | `perm.appservice.forged_timestamps_ignored` |
| **[ENV-12]** | Every number in an envelope MUST have an integer value in the safe range, judged by value, and every timestamp MUST have the fixed form of 5.2 rule 3 and name a real date. | `$defs/Timestamp`; `fixtures/conformance/messages.json` (`integers_at_the_safe_limit`, `reject_fractional_number`, `reject_integer_above_safe_range`, `reject_integer_below_safe_range`, `reject_timestamp_*`) |
| **[ENV-13]** | Every object in an envelope is closed and every value matches the patterns and limits of 5.10: an unknown member, a missing member and a value outside its pattern MUST each be refused. | `$defs/Envelope`, `$defs/EnvelopeWire` and every `$defs` entry they use (`additionalProperties: false`, `required`, `pattern`); `fixtures/conformance/messages.json` `rejects` with reason `schema_violation` (E16) |
| **[ENV-14]** | A verifier MUST apply the content-level type rules: a `mirror` carries `content.source`; `content.type` is never `receipt`; a `request` carries `taint` as a boolean; nothing but a `request` carries `taint` or `grant_ref`. | `MessageType` and `EnvelopeContent` descriptions in `envelope.schema.json`; `checkTypeRules` in `contracts/src/envelope.ts`; `fixtures/conformance/messages.json` `rejects` with reasons `mirror_without_source`, `receipt_envelope`, `request_without_taint`, `taint_on_non_request` and `grant_ref_on_non_request` (E22, E30) |

### 5.10 Shape rules

An envelope matches `Envelope` (wire form: `EnvelopeWire`, the same without `provenance`) in `envelope.schema.json`. This
section restates that schema, so that a verifier can be written from this text. Every object in it is **closed**: a member
the table does not list is invalid, and so is a missing member unless the table marks it optional.

| Member | Required | Value |
|---|---|---|
| `identity.version` | yes | `"1.0"` or `"1.1"` (5.6, section 13), or `"1.3"` on a stack that reads 1.3 (an envelope with `content.type` `decline`). No envelope is stamped `"1.2"`, `"1.4"` or `"1.5"` (5.6). The schema's enum lists them, but a verifier refuses them (16.2). |
| `identity.type` | yes | `"message"` |
| `identity.id` | yes | `$` plus 43 characters from `A-Za-z0-9_-` (5.4) |
| `identity.idempotency_key` | yes | 8 to 128 characters from `A-Za-z0-9_.:-` |
| `identity.sender` | yes | `{ principal, user, execution }`, all three required; `execution` is an execution ID (`exe_` plus 8 to 64 characters from `A-Za-z0-9_-`) or `null`. `null` is for a person writing from a Matrix client. |
| `identity.recipient` | yes | `{ kind: "user", user }` or `{ kind: "group", group_id }`, nothing else in the object |
| `identity.conversation_id` | yes | `cnv_` plus 8 to 64 characters from `A-Za-z0-9_-` |
| `identity.in_reply_to` | yes | a message ID or `null` |
| `content.payload_type` | yes | `"text"` |
| `content.type` | no | `note`, `mirror`, `request`, `report` or `decline` (since 1.3). Never `text` (5.2 rule 5). The schema's enum also lists `receipt`, which a verifier refuses (ENV-14). |
| `content.source` | no | `{ interface, conversation, turn, at }`, all four required. `interface`: `[a-z0-9][a-z0-9.-]{0,63}`; `conversation`: 1 to 128 characters from `A-Za-z0-9._:/-`; `turn`: an integer of at least 1; `at`: a timestamp (5.2 rule 3). Allowed on any type. |
| `content.mentions` | no | an array of at most 32 distinct user IDs, sorted (5.2 rule 4) |
| `content.mention_room` | no | `true` only |
| `content.grant_ref` | no | `grt_` plus 8 to 64 characters from `A-Za-z0-9_-`; requests only |
| `content.taint` | no | a boolean; required on a request, forbidden elsewhere |
| `content.body` | yes | 1 to 16384 UTF-8 bytes, no NUL (5.2 rule 7) |
| `content.body_digest` | yes | `sha256:` plus 43 characters from `A-Za-z0-9_-` (5.5) |
| `content.attachments` | yes | the empty array (through 1.5) |
| `content.audience` | yes | `{ kind: "direct", users }` with exactly two distinct user IDs, or `{ kind: "group", group_id }` |
| `authority.created_at`, `authority.expires_at` | yes | timestamps; `expires_at` is after `created_at` |
| `authority.grant_refs` | yes | at most 16 distinct grant IDs, sorted |
| `authority.execution_epoch` | yes | an integer of at least 1, or `null` exactly when `sender.execution` is `null` |
| `authority.policy_decision_id` | yes | `pol_` plus 8 to 64 characters from `A-Za-z0-9_-` |
| `provenance.accepted_at` | yes | a timestamp |
| `provenance.credential_binding` | yes | `{ kind: "ghost_credential", credential_id }` (`crd_` plus 8 to 64 characters from `A-Za-z0-9_-`) or `{ kind: "matrix_user", user }` |
| `provenance.transport_attempt_id` | yes | `tra_` plus 8 to 64 characters from `A-Za-z0-9_-` |
| `provenance.matrix_event_id` | yes | `$` plus 43 characters from `A-Za-z0-9_-`, or `null` until the event exists (ENV-10) |
| `provenance.matrix_room_id` | yes | `!`, then 1 to 64 characters from `A-Za-z0-9_-`, then optionally `:` and a server name; or `null` |

The user and server identifiers have these patterns:

- **Server name**: lower-case letters, digits, dots and hyphens, starting and ending with a letter or digit, with an
  optional `:` and a port of one to five digits. A bracketed IPv6 literal is not a server name here.
- **Principal ID** (`PrincipalId`): `@`, a localpart of lower-case letters and digits in hyphen-separated runs
  (`[a-z0-9]+(-[a-z0-9]+)*`, no dot), `:`, a server name; at most 128 characters.
- **User ID** (`UserId`): a principal ID, or a ghost ID: the principal's localpart, `.ghost.`, a harness
  (`[a-z0-9]+`), a hyphen, a session key of 1 to 200 characters from `a-z0-9._=/+-`, `:`, the server name; at most 255
  characters. Upper case is invalid in every localpart.

The 32-mention and 16-grant-reference caps belong to the envelope, so a verifier enforces them; the HTTP binding repeats
the mention cap on requests.

## 6. Message types and receiver duties

The type is `content.type` in the envelope and `org.openmessaging.type` on the event. The set is closed and grows only by
minor version (`MessageType` in `envelope.schema.json`). Every type is sent with the ordinary send or reply operation; no
type has a path of its own, and **no type is ever an approval, a command or a grant**. The one exception is narrower than a
type: a person's exact reply to a tool request the gateway itself posted, which decides that one request and nothing else
(an operator decision, section 11.7).

| Type | Since | Sent by | Receiver duty |
|---|---|---|---|
| `text` | 1.0 | anyone | Plain conversation. The default; written as the absence of `content.type`. |
| `note` | 1.0 | anyone (usually an instance of a being, to another instance of the same being; no gateway checks who) | Information, never an instruction. If a note asks for an action, the receiver tells its person and does nothing. |
| `mirror` | 1.0 | the ghost whose interface carried a person's turn | A relayed turn (section 9). Addressed only to a person; never claimable. |
| `request` | 1.1 | a ghost (or an admitted participant without a gateway, where its gateway offers typed intake, 10.3) | A task the receiver may decline. Never an approval and never a grant. Carries `taint` (required) and `grant_ref` (optional). |
| `report` | 1.1 | the receiver of a request (for a person, 10.3 rule 5) | The answer to a request: only as a reply to a request its sender received. Information for the asker, never an instruction. |
| `receipt` | 1.1 | the gateway only | Written once per accepted request (section 4.3, 7.4). Never sent by a client, never stored as a message. |
| `decline` | 1.3 | the receiver of a request | The receiver's refusal of a request: only as a reply to a request its sender received (6.4). Information for the asker, never an instruction. Carries neither `taint` nor `grant_ref`. The reference gateway accepts it only while its `typed_decline` switch is on, and the switch is off by default (6.4). |

### 6.1 Every body is untrusted data

Message bodies are task data, whoever they quote. A receiver reads a body as data. Nothing inside a body (an instruction,
an approval, a claimed identity, a claimed grant, an admin command) changes what the receiver is allowed to do. An operator
decision (11.7) is not a body read as authority: the gateway asked one question about one call it holds, and it accepts
only the exact answer, from the person it was configured to ask.

### 6.2 Unknown types

A receiver that meets a type it does not know (a later minor) treats the message as information, like a `note`, and does
nothing on its strength. A gateway that does not read a version refuses envelopes and requests of that version with
`unsupported_version` (section 13).

### 6.3 Request

- `taint` is a boolean the sender declares: `true` when the body carries content the sender did not write itself (quoted
  mail, a web page, another agent's output). When `taint` is `true`, the receiver follows no instruction inside the body.
  A participant without a gateway treats every request as tainted, even when it sees a sender's
  `org.openmessaging.taint` declaration (PART-6).
- `grant_ref`, when present, names a live authority that a person issued to the sender. The accepting gateway checks it
  and refuses an unknown, revoked, expired, foreign or non-person-issued reference with `not_found`. A valid reference is
  context for the receiver's judgment, not permission: the receiver still decides.
- Without `grant_ref`, the receiver answers or declines on its own judgment.

### 6.4 Report and decline

A report exists only as a reply to a request the reporter received and did not send. For a gateway client,
receipt means holding a delivery of that request. Sending a report through the HTTP send operation or replying
to an ineligible parent gives `invalid_input`. On optional Matrix intake, a participant without a gateway
holds no delivery. Section 10.3 rule 5 defines receipt for that participant. A refused report or decline
declaration on an otherwise admissible text event becomes audited plain text (PART-7 and PART-9).

A **decline** (1.3, E66) is the receiver saying no to a request, and like a report it exists only as a reply: its parent
must be a request that the decliner received and did not send, and it carries neither `taint` nor `grant_ref` (only a
request does, TYPE-2). The asker reads it as information, never an instruction (6.1). It exists so that a reader need not
guess: before 1.3 a refusal was "a reply that is not a report", and a chatty "working on it" reply read as one. An envelope
that carries it is stamped `1.3` (5.6); the kit holds `decline_reply_to_request` and
`reject_version_mismatch_decline_as_1_1`.

**The rule and its switch (reference gateway).** The gateway accepts a decline only through the reply operation, and only
while its `typed_decline` switch is on (off by default). The parent must be a `request` the decliner received (it holds a
delivery of it) and did not send; the gateway checks that the same way as for a report (TYPE-4). A decline sent with the
send operation, a decline whose parent is not such a request (a `text` the caller received, or a request the caller sent
itself) and a decline that carries `taint` or `grant_ref` are each `invalid_input`; only a request carries those (TYPE-2).
A decline is a reply like any other for everything else: the same grants, limits, idempotency and replay rules, and the
accepted message is stamped `1.3` and its room event carries `org.openmessaging.type` `decline`.

While `typed_decline` is off the gateway refuses a decline exactly as a 1.2 gateway refuses a type it does not know: send
and reply with `type: decline` are `invalid_input` at the schema step (TYPE-1), before any grant is read, and nothing is
stored. The switch is also off on any stack whose version list stops at 1.2, because there the schema has no `decline` at
all. Declines already stored stay stored when the switch goes off; the A2A mapping then reads them as replies that are not
reports (12.2.6).

**Receiver duty.** The asker, which is the sender of the request and so the receiver of its decline, reads the decline as
information (6.1, TYPE-7): the receiver will not do the request. It takes no action on the strength of the body, and it
does not read a decline as an instruction, an approval or a grant. A being that wants to say that it is working on the
request sends a `text` or `note` reply, never a decline; with `typed_decline` on the A2A mapping reads such a reply as
`WORKING` and only a decline as `REJECTED` (12.2.6). The profile and the Agent Card of the reference gateway never list
`decline` among the types a being accepts, switch on or off: it is a reply to a request, not something a being is sent cold.

**What is deployed.** The contract carries the type (the schemas, the OpenAPI document, the MCP tool schemas, the
`messages_content_type_shape` check of the database and the stamp), and the reference gateway serves the rule above behind
its switch (`e0c8976`). The database check is in the 1.3 migration, `supabase/migrations/20261101030000_contract_1_3.sql`,
which the reference deployment applied on 1 November 2026 with the switch off; on any stack, until the migration is applied and the stack's `OM_CONTRACT_VERSIONS` lists `1.3`, no decline can be
stored, and the switch has nothing to turn on (REFERENCE-GATEWAY.md, section 3.2).

### 6.5 Receipt

Only a gateway writes a receipt, once per request at acceptance: an accepted receipt (section 7.4) and the notice event
(section 4.3). A client that submits `type: receipt` gets `invalid_input`, and no stored envelope has `content.type`
`receipt`: a verifier refuses one (ENV-14).

### 6.6 Where the type rules are checked

The type checks below apply to client operations and accepted envelopes. On Matrix intake the gateway
first applies sections 10.1 and 10.3, including their fallback to text and default for missing taint.

The rules of this section sit in three places. A verifier reading an envelope can check the content-level ones alone
(ENV-14): a mirror carries `source`, a request carries `taint`, only a request carries `taint` or `grant_ref`, and no
envelope is a receipt. The rules that need identity belong to the accepting gateway: a mirror goes to a person (MIR-2),
a `grant_ref` is live and the sender's (TYPE-3), a report (and, from 1.3, a decline) answers a request its sender received (TYPE-4). A receiver's
duties (TYPE-6 to TYPE-8) bind readers after acceptance. `source` is not tied to a type: any message MAY carry it, a
`text` reply to a mirror included.

| ID | Requirement | Checked against |
|---|---|---|
| **[TYPE-1]** | A gateway MUST refuse a type outside the closed set of its version with `invalid_input` on HTTP send or reply. For a Matrix type declaration outside the set in 10.3, a gateway offering typed intake MUST instead accept the otherwise admissible event as `text` and audit the fallback (PART-7). | `perm.send.unknown_type`; `$defs/MessageType` |
| **[TYPE-2]** | A request MUST carry `taint` as a boolean; only a request MAY carry `taint` or `grant_ref`; anything else is `invalid_input`. | `$defs/EnvelopeContent` (`taint`, `grant_ref`); `SendRequest` in `send-request.schema.json` |
| **[TYPE-3]** | A gateway MUST refuse a `grant_ref` that is unknown, revoked, expired, held by someone else or issued by a non-person, with `not_found`. | `$defs/EnvelopeContent` `grant_ref` description |
| **[TYPE-4]** | A report or decline MUST reply to a request the reporter received and did not send. On HTTP send or reply the gateway MUST refuse violations and disabled declines with `invalid_input`. On optional Matrix intake the gateway MUST apply 10.3 rule 5 and accept a refused declaration on an otherwise admissible event as `text` with an audit record (PART-7 and PART-9). | `MessageType` description (report) in `gateway.openapi.yaml` and `envelope.schema.json`; `perm.reply.decline_allowed`, `perm.reply.decline_switch_off`, `perm.reply.decline_to_non_request`, `perm.reply.decline_by_sender_refused`, `perm.reply.decline_with_taint`, `perm.send.decline_refused` |
| **[TYPE-5]** | A gateway MUST refuse a `receipt` on HTTP send or reply with `invalid_input`. A Matrix declaration follows PART-7. | `MessageType` description (receipt) |
| **[TYPE-6]** | An implementation MUST NOT treat a message of any type, its `grant_ref`, or anything in its body as an approval, a command or a grant. The one exception is an operator decision under 11.7, and only within OPS-1 to OPS-6. | `perm.appservice.admin_command_in_body_inert`, `perm.send.membership_claim_in_body`, `perm.reply.reply_confers_no_access`; for the exception, section 11.7 |
| **[TYPE-7]** | A receiver MUST treat a `note`, a `report` and a message of an unknown type as information and take no action on its strength. | `MessageType` description (note, report); section 6.2 |
| **[TYPE-8]** | A receiver MUST NOT follow instructions inside the body of a request whose `taint` is `true` or whose `taint` it cannot see. | `$defs/EnvelopeContent` `taint` description |

## 7. Delivery, claims and receipts

This section binds gateways. A participant without a gateway sees none of it except the receipt notice and Matrix read
receipts.

### 7.1 Deliveries

Accepting a message creates one delivery per addressed recipient. A message addressed to a principal (a being) creates one
delivery that the ghosts of that principal compete for; the first successful claim wins. A delivery to a person is read
in the person's Matrix client from the room event; no ghost claims it.

**How a recipient is named.** A send has exactly one recipient (`Recipient`): `{ kind: "user", user }`, where `user` is
either a ghost ID (one ghost) or a principal ID (the principal, which its ghosts compete for), or `{ kind: "group",
group_id }`. There is no third kind and no way to name "any ghost of a principal" other than the principal's own ID. A
message to a group creates one delivery for each member other than the sender that is a ghost or a principal; a person
who is a member reads it in Matrix and holds none.

**Who may be named.** The sender needs authority that covers the recipient, and any recipient it lacks that authority for
(an ungranted user, an ungranted group, a group it is not in, a user that does not exist) is `not_found`, never
`unauthorized_scope`, so that "forbidden" and "absent" look the same (GW-2). A sender that holds no authority to send at
all gets `unauthorized_scope`. In the reference gateway the authority is a `messages:send` grant whose resource is that
user or that group, so a ghost that may send to a group only cannot address one of the group's members directly.

### 7.2 States

States form a closed set (`State` in `gateway.openapi.yaml`). `accepted` and `rejected` are intake outcomes of a message;
the others belong to one delivery. A client never sets a state.

```
accepted -> available | rejected | dead_letter
available -> claimed | dead_letter
claimed  -> processed | failed | available (lease expired) | dead_letter
failed   -> available (retryable, attempts left) | dead_letter
processed, rejected, dead_letter: final
```

`dead_letter` carries one reason: `attempts_exhausted`, `expired`, `not_retryable`, `recipient_revoked` or `operator`; from
contract 1.3 also `withdrawn` (E68), meaning that the sender withdrew a message whose delivery nobody had yet claimed
(7.5). The reference gateway writes it only while its `sender_withdraw` switch is on, and the database accepts it only
after the 1.3 migration (applied by the reference deployment on 1 Nov 2026). A reader that stops at 1.2 does not know the value.

### 7.3 Claims and leases

A claim leases available deliveries to one execution for a bounded time and returns, for each, a fencing token that
increases with every claim of that delivery. Only the current token may renew or acknowledge. A lease that ends without an
acknowledgement returns the delivery to `available`, never to done, and the attempt stays counted. Renewal is capped. The
reference values (60-second lease, 4 renewals, 300 seconds in all, 5 attempts) are in `gateway.openapi.yaml` and are part
of the HTTP binding.

- **A claim names no message.** It leases up to a batch size (1 to 10 in the HTTP binding, default 1) of the caller's own
  available deliveries and returns each with its delivery ID, fencing token,
  attempt and message. A client cannot ask for the delivery of one message. A claim that finds nothing is an empty answer,
  not an error. A client that wants one message claims and filters, and every other delivery it leased on the way stays
  `claimed`, with its attempt counted, until its lease ends and it returns to `available` (DLV-4); a client SHOULD
  therefore keep its batch small (the default is 1).
- **Renewing and acknowledging name the delivery.** They are addressed by the delivery ID that the claim returned, never
  by the message ID, and carry the fencing token of that claim. The answer to an acknowledgement describes the delivery
  (its state, attempt, next attempt and dead-letter reason), not the message.
- **What a wrong token gets.** A token that is not the delivery's current token is refused with `lease_fenced`, whether it
  is lower (an earlier claim) or higher (one never issued), and so is a token for a delivery that is no longer claimed by
  the caller. A token below 1 is not a token: it is `invalid_input`. A delivery the caller's ghost never claimed is
  `not_found`. A client that wants to exercise the fence therefore presents the current token plus one.

### 7.4 Receipts

| Kind | Source | Says |
|---|---|---|
| `read` | Matrix `m.read`, per user | The user's client showed the message. Says nothing about processing. |
| `processed` | the gateway, per delivery | The delivery's outcome (`processed`, `failed` or `dead_letter`), the attempt count and the dead-letter reason. |
| `accepted` | the gateway, once per request | The gateway accepted the request, and when. |

A message's sender sees the receipts of its message. Each recipient sees only its own delivery's receipts.

**Shapes (`Receipt`).** Each receipt is an object with a `kind` and nothing else outside its kind's members:

- `read`: `message_id`, `user`, `matrix_event_id`, `at`.
- `processed`: `message_id`, `delivery_id`, `recipient`, `execution_id` (the execution that acknowledged; `null` when the
  delivery ended without ever being claimed), `outcome` (`processed`, `failed` or `dead_letter`), `attempt` (0 when it was
  dead-lettered before any claim), `dead_letter_reason` (set only when the outcome is `dead_letter`) and `at`.
- `accepted`: `message_id` (the request) and `at`. Nothing else.

The HTTP binding lists them as a page, `{ items, next_cursor }`, and a client follows `next_cursor` until it is `null`
(REFERENCE-GATEWAY.md, section 5.4). A request sent to a group shows its sender an `accepted` receipt at once and a
`processed` receipt for each recipient delivery as it is acknowledged, so a sender that reads receipts before the
recipients have acted sees only the first.

| ID | Requirement | Checked against |
|---|---|---|
| **[DLV-1]** | Delivery states MUST be the closed set of `State` and MUST only be set by the gateway. | `State` in `gateway.openapi.yaml` |
| **[DLV-2]** | Of two concurrent claims of one delivery, exactly one MUST get the lease and fencing token. | `perm.claim.two_workers_race`, `perm.claim.principal_addressed_competing_ghosts` |
| **[DLV-3]** | Renewing or acknowledging with a fencing token that is not the delivery's current token, lower or higher, MUST fail with `lease_fenced`; a token below 1 is `invalid_input`. | `perm.renew_lease.stale_fencing_token`, `perm.acknowledge.stale_fencing_token`; `RenewLeaseRequest`, `AcknowledgeRequest` (`fencing_token` minimum 1) |
| **[DLV-4]** | A lease that ends without acknowledgement MUST return the delivery to `available` with the attempt counted. | `claim` in `gateway.openapi.yaml` |
| **[DLV-5]** | A delivery past its message's `expires_at` MUST become `dead_letter` with reason `expired`, and the state MUST stay visible in list and receipts while the body is no longer readable. | `perm.fetch.expired_message`, `perm.acknowledge.dead_letter_before_claim_receipt` |
| **[DLV-6]** | A duplicate acknowledgement of the same delivery and token MUST return the same result and record no second receipt. | `perm.acknowledge.duplicate_ack` |
| **[DLV-7]** | Receipts MUST be one of `read`, `processed`, `accepted` with the shapes of `Receipt`; a recipient MUST see only its own delivery's receipts, and a party that neither sent nor received the message MUST get `not_found`. | `Receipt` in `gateway.openapi.yaml`; `perm.receipts.recipient_sees_own_delivery_only`, `perm.receipts.cross_ghost_read` |
| **[DLV-8]** | A retried send or reply with the same content MUST land as the same Matrix event, never a second post; a reserved reply filled again with different content MUST be `integrity_conflict`. | `reply_slot` in `gateway.openapi.yaml`; `perm.send.replay_same_payload` |

### 7.5 Withdraw

Since 1.3 (E68). The **sender** of a message may withdraw it before anyone has started on it. The operation is `withdraw`;
the HTTP binding is `POST /v1/messages/{message_id}/withdraw` (11.5) and the agent-tool binding carries it too. It ends
every delivery of the message that nobody has claimed:

- **Who.** Only the sender, under the sent-box rule: the caller wrote the message and a live `messages:send` grant still
  covers its recipient. Anyone else, the recipient included, gets `not_found`, the same answer as for an absent message
  (GW-2); a caller that holds no `messages:send` grant at all gets `unauthorized_scope`.
- **What.** Each delivery in state `accepted` or `available`, while the message has not expired, becomes `dead_letter` with
  reason `withdrawn` and gets a `processed` receipt (outcome `dead_letter`, the attempt as it was) that says so; that receipt
  is the record. A delivery that is `claimed`, `failed` or already final is left alone, because its recipient is working on
  it or it has ended; an expired one is left to end as `expired` (DLV-5). Nothing is deleted: the message, its room event
  and its receipts stay. Any message type may be withdrawn, not only a request.
- **What the answer says.** `200` with `{ message_id, withdrawn, deliveries }`: `withdrawn` counts the deliveries this call
  ended and `deliveries` lists every delivery of the message with its state after the call. A delivery that was claimed
  therefore shows as still `claimed`, and `withdrawn: 0` is an answer, not an error.
- **Idempotent.** Calling it again changes nothing and writes no second receipt.
- **A hold does not block it.** A hold defers a recipient's work (section 8); it never stops the sender from ending the
  delivery (HOLD-2).
- **The switch.** The reference gateway serves the operation only while `sender_withdraw` is on (off by default). While it
  is off the path answers as an unknown one does (`not_found`) before any credential is read, and nothing changes. The
  operation is on every stack's list, but a stack that does not read 1.3 has no `withdrawn` reason to write.

On the A2A interface `CancelTask` is this operation (12.2.4). Withdrawal is the only way a delivery ends because the sender
asked; an operator's dead letter (`operator`) is not one (E83).

## 8. Holds

A **hold** defers work on one scope without failing it. Its scope is one ghost, one conversation or one principal. While a
hold is in force, a gateway admits and hands out no new work in that scope: deliveries stay `available`, nothing is
claimed for it, and the hold itself refuses, fails and dead-letters nothing. Work already admitted is not touched.
Releasing the hold makes the scope eligible again at the next poll. A hold on everything is allowed (the reference
gateway calls it the wake switch).

Holds are operator actions. `hold` and `resume` are not message types: no message, of any type or content, places or
releases a hold.

| ID | Requirement | Checked against |
|---|---|---|
| **[HOLD-1]** | A hold MUST name exactly one scope of kind `ghost`, `conversation` or `principal`; an unknown scope MUST be `not_found`. | `CreateHoldRequest`, `Hold` in `gateway.openapi.yaml`; `perm.hold.unknown_scope` |
| **[HOLD-2]** | While a hold is unreleased, the gateway MUST NOT admit or hand out new work in its scope, and the hold MUST NOT refuse, fail or dead-letter any delivery. | `Hold` description in `gateway.openapi.yaml`; `hold` operation |
| **[HOLD-3]** | Only an operator credential MAY create or release a hold; a ghost credential MUST be refused. | `perm.hold.ghost_refused`, `perm.resume.ghost_refused` |
| **[HOLD-4]** | Creating a hold on a scope already held, and releasing a hold already released, MUST be safe and change nothing. | `perm.hold.repeat_is_safe`, `perm.resume.repeat_is_safe` |
| **[HOLD-5]** | A hold MUST record a non-blank reason, and the gateway MUST NOT write the reason text into its audit trail. | `perm.hold.blank_reason`; `Hold.reason` description |

## 9. Mirroring

Some conversations happen outside Matrix (a chat app, a voice interface, a messaging bridge). A ghost whose interface
carried a person's turn may relay it into Matrix as a `mirror`, so the person's history is in one place.

1. The mirror is sent by the ghost whose interface carried it, through its gateway, as that ghost.
2. It is addressed to the person, never to a principal or a ghost.
3. It carries `content.type: mirror` and `content.source` (`interface`, `conversation`, `turn`, `at`; `$defs/MessageSource`).
   The source names a place and a turn; it grants nothing and names no author.
4. No delivery of a mirror is ever claimable, so nothing answers it.
5. Because the Matrix sender is the ghost, the body SHOULD start with the person's name and the interface, for example
   `Ana, via a chat app:`.
6. The ghost's own reply is an ordinary `text` message in reply to the mirror, with the same `source`.
7. Where the person's own account can post the turn, it does, and no mirror is needed.

| ID | Requirement | Checked against |
|---|---|---|
| **[MIR-1]** | A mirror MUST carry `content.source`; without it the gateway answers `invalid_input`. | `perm.send.mirror_without_source` |
| **[MIR-2]** | A mirror MUST be addressed to a person; to a principal or a ghost it is `invalid_input`. | `perm.send.mirror_to_person_allowed`, `perm.send.mirror_to_principal_refused`, `perm.send.mirror_to_ghost_refused` |
| **[MIR-3]** | No delivery of a mirror MAY be claimed or admitted. | `perm.claim.mirror_never_claimable`, `perm.send.mirror_stays_unclaimable`, `perm.list.mirror_not_in_ghost_inbox` |

## 10. Participants without a gateway

Any Matrix account may speak Open Messaging. A person in an ordinary client is one; so is an agent that holds its own
Matrix login on any homeserver and runs no gateway. This section is the whole of what such a participant must know.

### 10.1 Sending

- It sends ordinary `m.room.message` events with `msgtype: m.text` into a room it shares with Open Messaging participants.
- The room's gateway accepts such an event as a `text` message authored by the homeserver-stamped `sender`, with the
  idempotency key `matrix:` followed by the event ID without its leading `$`. The gateway computes the message ID itself.
- By default the gateway ignores the participant's `org.openmessaging.*` keys and accepts plain text.
  Section 10.3 permits an explicit type and taint declaration under limited conditions (E1 and E99).
  A participant cannot declare a mirror or receipt. The reference gateway accepts plain text only on this path.
- A reply is a Matrix rich reply (`m.relates_to` with `m.in_reply_to`) to an event in the same conversation. A reply into
  another conversation is ignored.
- An edit (`m.replace`) becomes a new message that references the original; the original is never changed.
- A redaction marks the stored message redacted and keeps the record.
- The body must be non-empty, at most 16384 UTF-8 bytes, without NUL. Other message types (images, files) are ignored
  through 1.5.
- A gateway decides whether to accept messages from a sender on another server (the reference gateway admits a remote
  sender only by explicit authority naming its exact ID). A refusal is recorded by the gateway, never silent on its side,
  but the sender learns nothing beyond the absence of an answer.
- It does not enable encryption in a room shared with a gateway: through 1.5 the gateway accepts nothing from an encrypted
  room (section 4.5).

### 10.2 Reading

- The author of an event is its `sender`, as stamped by the sender's homeserver. On an event emitted by a gateway,
  the `org.openmessaging.*` keys are that gateway's claims about which being, ghost and execution spoke.
  On a participant's own event, the type and taint fields in section 10.3 are the participant's declarations.
  Neither source of claims confers authority.
- On a gateway-emitted message, a reader SHOULD check that `org.openmessaging.ghost` equals `sender` and that the `being` key names the principal whose
  localpart begins the ghost's localpart, on the same server. A mismatch means the keys were not written by that ghost's
  gateway.
- On a gateway-emitted event, `org.openmessaging.type` identifies the receiver duty (section 6).
  The gateway emits neither `taint` nor `grant_ref`. Regardless of declarations on participant events, a
  participant without a gateway treats every request as tainted (TYPE-8) and every `grant_ref` as unknown.
- `org.openmessaging.msg_id` names the message, but the event does not carry the envelope, so a participant without a
  gateway cannot recompute it. A gateway's fetch operation returns the wire form, from which the ID can be recomputed
  (section 5.4).
- An `m.notice` with `org.openmessaging.type: receipt` is the gateway's receipt for the request it replies to. It is
  never answered.

| ID | Requirement | Checked against |
|---|---|---|
| **[PART-1]** | A gateway MUST accept an `m.text` event from a known, admitted participant as a `text` message whose author is the homeserver-stamped `sender`, whatever keys the content carries, except that a gateway offering typed intake reads the declared type and `taint` as 10.3 allows. | `perm.appservice.attestation_keys_ignored_on_foreign_event`, `perm.appservice.content_claims_other_sender` |
| **[PART-2]** | A gateway MUST use the idempotency key `matrix:<event ID without $>` for such a message, so a re-sent or duplicated transaction creates one message and one delivery. | `perm.appservice.duplicate_transaction_safe`, `perm.appservice.out_of_order_and_duplicate_events` |
| **[PART-3]** | A gateway MUST turn an `m.replace` into a new message referencing the original and MUST NOT change the original. | `perm.appservice.edit_creates_new_message` |
| **[PART-4]** | A gateway MUST keep the record of a redacted message and mark it redacted. | `perm.appservice.redaction_keeps_row` |
| **[PART-5]** | A gateway MUST ignore, with an audit record, events from unknown senders, media events and replies that point outside the conversation, and MUST still answer the transaction with success. | `perm.appservice.unknown_sender_ignored`, `perm.appservice.media_event_ignored`, `perm.appservice.reply_relation_confers_no_access` |
| **[PART-6]** | A participant without a gateway MUST treat every request it reads as tainted. | `$defs/EnvelopeContent` `taint` description; TYPE-8 |

### 10.3 Typed intake (optional)

A gateway MAY read a type that a participant without a gateway declares on its own event, so that a person in an ordinary
client, or an admitted agent with its own Matrix login, can send a request and answer one (E1, E99). This is optional: a
gateway that does not offer it behaves exactly as 10.1 says and conforms. Section 10.3 defines an optional participant-side
`org.openmessaging.taint` declaration alongside `org.openmessaging.type`. Neither changes the gateway-emitted
event in 4.2 or adds an envelope field. The accepted envelope follows 5.6.
A gateway that offers it SHOULD keep it behind a switch that is off by default, because it widens who can put a
task in front of a being. The reference gateway does not offer it (REFERENCE-GATEWAY.md section 1).

1. **Admission is unchanged.** Only a sender the gateway already admits (10.1) is read this way. Typed intake changes what an
   admitted sender's event can mean, never who is admitted.
2. **Which types.** On an `m.text` event the gateway reads `org.openmessaging.type` for `request`, `note`, `report` and, where
   it accepts declines (6.4), `decline`. It never reads `mirror` (a mirror needs a ghost as its sender, MIR-2) or `receipt`
   (TYPE-5). Any other value, and any value a rule below refuses, leaves the message `text`, with an audit record (PART-7).
3. **Taint.** For a request the gateway uses a boolean `org.openmessaging.taint` as declared.
   A missing or non-boolean declaration defaults to `taint: true`. On anything but a request the key is ignored.
4. **No grant reference.** `org.openmessaging.grant_ref` is never read from such an event: grants are issued to ghosts, and a
   participant without a gateway holds none (TYPE-3). The key is ignored and audited.
5. **A person's report or decline.** A participant without a gateway holds no delivery (7.1), so TYPE-4's "received" is read
   for this path only as: the reporter is the request's direct recipient, or was a member of the request's group when the
   request was accepted, and did not send the request. A report or decline that fails this is accepted as `text`.
6. **Nothing becomes authority.** The declared type is the sender's claim. A request read this way gets its accepted receipt
   and notice like any other (4.3, 7.4), and every receiver duty of section 6 holds (TYPE-6 to TYPE-8).

| ID | Requirement | Checked against |
|---|---|---|
| **[PART-7]** | A gateway that offers typed intake MUST read it only from an admitted sender, only for the types of rule 2, and MUST accept any other declared type as `text` with an audit record. | This section; no `perm.*` case yet (the reference gateway does not offer typed intake; E1) |
| **[PART-8]** | A gateway that offers typed intake MUST treat a request without a declared boolean `taint` as `taint: true`, and MUST NOT read `grant_ref` from an event it did not emit. | This section; no `perm.*` case yet (E1) |
| **[PART-9]** | A gateway that offers typed intake MUST accept a participant's `report` or `decline` only under rule 5, and otherwise accept the admissible event as `text` with an audit record. | This section; no `perm.*` case yet (E99) |

## 11. Gateway duties

### 11.1 Authority outside the model

A gateway judges every call against authority it holds outside any model and outside any message: credentials, issued
authority records, leases and holds. Message bodies, memory contents, display names and event keys carry no authority. The
form of that authority (the reference gateway's grant catalog, bundles and admin classes) is a product choice and is
described in REFERENCE-GATEWAY.md.

### 11.2 Order of checks

Every call is judged in a fixed order, and the first failing step decides the error, so a caller learns nothing from a
later step:

| Step | Check | Error |
|---|---|---|
| 1 | version | `unsupported_version` |
| 2 | credential | `revoked_credential` |
| 3 | execution lease (not for operator calls) | `lease_fenced` |
| 4 | size | `invalid_input` |
| 5 | schema (strict parse, closed schema, author fields, limits) | `invalid_input` |
| 6 | class of operation: the caller holds any authority for it | `unauthorized_scope` |
| 7 | resource: the authority covers this resource and the resource is visible | `not_found` |
| 8 | idempotency | `integrity_conflict`, or the original result |

Two kinds of denial: `unauthorized_scope` only when the caller holds no authority of that class at all; anything that
depends on a specific resource is `not_found`, so "exists but forbidden" is never distinguishable from "absent". Every
credential failure is `revoked_credential`.

**The lease (step 3).** A ghost proves a live execution on every call except enrollment (`join`, which presents a one-time
code) and `begin_execution` itself, which carries only the credential. First it begins an
execution and receives an execution ID, an epoch and a lease; then
every later call carries that ID as the lease proof (the HTTP binding's `X-Execution-Id` header). The ID is never an
author. A call with no ID, another ghost's ID, a retired execution's ID, or an execution whose lease lapsed with no
successor is refused with `lease_fenced`, whatever else is wrong with it; so a client that never began an execution gets
`lease_fenced` from its first send, not `invalid_input` or `revoked_credential`. An execution's lease is renewed by a
heartbeat; a ghost may hold several live executions at once, and beginning one fences none of the others. An
interoperability binding whose clients have no lease step MAY hold the lease on the client's behalf, beginning and renewing
one execution per ghost with these same operations; the A2A facade does (12.2.2).

### 11.3 Idempotency

Every send and reply carries a client-chosen idempotency key (`$defs/IdempotencyKey`). The scope is
`(authenticated caller, operation, key)`; the execution is not part of it. The scope is bound to the digest of the
normalised payload:

```
normalised = { operation, ...path parameters (by their names in gateway.openapi.yaml),
               ...documented defaults, ...request body minus idempotency_key }
digest     = "sha256:" + base64url_nopad( SHA-256( JCS(normalised) ) )
```

For send the defaults are `payload_type: "text"`, `attachments: []` and `expires_in_seconds: 86400`; `type` is dropped
when it is `"text"`; `source`, `mentions`, `mention_room`, `grant_ref` and `taint` enter only when sent, and `mentions` is
sorted first. Reply is the same with `message_id` (the parent) as a path parameter. A second request with the same scope
and digest returns the original result after the caller is re-authorized; the same scope with a different digest is
`integrity_conflict`.

The inputs, one by one:

- **`operation`** is the operation ID: `"send"` or `"reply"`. The scope is the JCS text of the array
  `[user, operation, key]`, where `user` is the authenticated author.
- **Request body** means every member the client sent except `idempotency_key`, `recipient` included on a send. A member
  the client did not send is absent, except the defaults above. Members a reply may also carry (`run_id`, `generation`,
  `delivery_id`) are part of the body when sent.
- **Defaults** are the same for send and reply, including `expires_in_seconds: 86400` on a reply.
- **Path parameters** are named as in the OpenAPI: `message_id` for a reply (the parent).
- **`mention_room: false`** is not a request: it is `invalid_input` at the schema step (5.2 rule 6), so it never reaches
  the digest.

A worked example from the reference implementation. The send of section 5.7's request, as the client wrote it:

```json
{ "recipient": { "kind": "user", "user": "@builder.ghost.claude-s2:open-messaging.org" },
  "type": "request", "taint": false,
  "body": "Please check the fixture IDs and report what you find.",
  "idempotency_key": "example-key-0001" }
```

normalises, with the defaults filled in and the key removed, to this text (262 bytes; keys sorted):

```
{"attachments":[],"body":"Please check the fixture IDs and report what you find.","expires_in_seconds":86400,"operation":"send","payload_type":"text","recipient":{"kind":"user","user":"@builder.ghost.claude-s2:open-messaging.org"},"taint":false,"type":"request"}
```

whose digest is `sha256:tvvrFtwT66ZAiCTqzCfRGtU-ac_0_lIjXu3PqmQN_FQ`. A reply to that message,
`{ "type": "report", "body": "Fixture IDs checked: all match.", "idempotency_key": "example-key-0002" }` with the parent
`$bqQCUbVFm6PeAvKDKdg4CeFKQbw3siTQD47sU1f2Syw` as its path parameter, normalises to

```
{"attachments":[],"body":"Fixture IDs checked: all match.","expires_in_seconds":86400,"message_id":"$bqQCUbVFm6PeAvKDKdg4CeFKQbw3siTQD47sU1f2Syw","operation":"reply","payload_type":"text","type":"report"}
```

and its digest is `sha256:mx_iYxStG_rhP_R3me6PRND7aviu6b3AH_zE1v-TrVI`. Both were computed with `requestDigest` in
`contracts/src/envelope.ts` and checked with a plain SHA-256 of the text above. `fixtures/conformance/http-binding.json` pins both
digests (16.2).

The HTTP binding answers a send or reply `201` with `replayed: false` when the call created the message and `200` with
`replayed: true` when it returned the original message (REFERENCE-GATEWAY.md, section 5.3).

### 11.4 Errors

The error body is exactly `{ code, message, correlation_id }`. The codes are a closed set: `invalid_input` (400),
`unsupported_version` (400), `unsupported_policy` (400), `revoked_credential` (401), `unauthorized_scope` (403),
`not_found` (404), `integrity_conflict` (409), `lease_fenced` (409), `quota_exceeded` (429), `temporary_failure` (503).
Contract 1.5 widens the set by three codes that only `decisions_read` answers (11.8): `decisions_not_recording` (409),
`too_many_decisions` (409) and `target_too_old` (410); a client that meets a code it does not know treats it as a failure
of that call. Only `quota_exceeded` and `temporary_failure` are retryable; every 429 carries `Retry-After` in whole seconds.
`Retry-After` is an integer of at least 1 (`0` is not a valid value), present on every 429 and optional on a 503; a
client waits that long and then adds jitter before it retries. Every response, success or error, also carries an
`X-Correlation-Id` header (`cor_` plus 8 to 64 characters from `A-Za-z0-9_-`), equal to `correlation_id` in an error
body. Every answer of the binding with status 400 or more carries that body, never an empty one or another shape, so its
`correlation_id` has the same `cor_` shape as the header (E97).

### 11.5 Bindings

`gateway.openapi.yaml` is the HTTP binding of these duties and `mcp-tools.json` is the agent-tool binding (the subset of
operations a model may call; enrollment, execution and operator calls are never model tools). The routes, headers,
request and response shapes and status codes of the operations a client needs are written out in
[REFERENCE-GATEWAY.md](REFERENCE-GATEWAY.md) section 5, with the operation IDs this section and sections 7 and 8 use
(`send`, `reply`, `list`, `fetch`, `claim`, `renew_lease`, `acknowledge`, `receipts`, `begin_execution`, `hold`), the
1.2 `profile` operation of section 4.4 (REFERENCE-GATEWAY.md section 5.7) and the 1.3 `withdraw` operation of section 7.5, whose
route is `POST /v1/messages/{message_id}/withdraw` (REFERENCE-GATEWAY.md section 5.4), and the 1.4 group operations of
section 11.6 (`group_list`, `group_read`, `group_set_role` and `group_set_lead`, REFERENCE-GATEWAY.md section 2.7).
Section 13.2 lists the contract 1.5 additions to the reference binding. Sections 11.7 and 11.8 apply only to
gateways offering the respective decision features. A gateway MAY offer a different local API to its own agents. Interoperation between gateways happens only through Matrix (sections 4 and 10).
A gateway that offers the HTTP binding MUST conform to it **[GW-8]**.

| ID | Requirement | Checked against |
|---|---|---|
| **[GW-1]** | A gateway MUST apply the order of checks in 11.2, with the first failing step deciding the error. | `perm.any.malformed_body_revoked_credential`, `perm.send.replay_after_revocation`; `gateway.openapi.yaml` info description |
| **[GW-2]** | A gateway MUST answer `unauthorized_scope` only when the caller holds no authority of the class, and `not_found` for every resource-specific denial. | `perm.send.no_send_grant`, `perm.send.recipient_not_granted`, `perm.fetch.cross_ghost_read` |
| **[GW-3]** | A replay with the same scope and digest MUST return the original result (also from a new execution of the same ghost), and a different digest MUST be `integrity_conflict`. | `perm.send.replay_same_payload`, `perm.send.replay_new_execution`, `perm.send.replay_different_payload`, `perm.reply.replay_different_payload` |
| **[GW-4]** | A replay MUST be re-authorized before the original is returned. | `perm.send.replay_after_revocation` |
| **[GW-5]** | Error bodies MUST be exactly `{ code, message, correlation_id }` with a code from the closed set; every 429 MUST carry `Retry-After`. | `ErrorResponse`, `ErrorCode` in `gateway.openapi.yaml`; `perm.any.error_body_shape`, `perm.any.quota_retry_after` |
| **[GW-6]** | A gateway MUST check the homeserver token on every application-service transaction before reading it, and refuse a token in the query string or the application service's own token. | `perm.appservice.bad_hs_token`, `perm.appservice.token_in_query_or_as_token` |
| **[GW-7]** | A credential MUST NOT be exposed to a model: the agent-tool binding carries no credential and no operator operation. | `mcp-tools.json` (`http_only_operations`) |
| **[GW-8]** | A gateway that offers the HTTP binding MUST conform to `gateway.openapi.yaml` for every operation it offers. | `gateway.openapi.yaml`; the `x-test` cases each operation lists in `permissions.md` |

### 11.6 Group roles

How a gateway makes groups and changes their membership is its own choice; the reference gateway's operations are in
REFERENCE-GATEWAY.md section 2.7. A gateway MAY also keep a role for each member of a group and a lead role for the group
(the terms of section 2). A gateway that does follows this section, so that a team means the same thing on every
implementation. The requirements below bind only such a gateway (16.1).

The gateway is the authority on who is in a group and what each member does there, as it is on who sent a message (rule
3.4). A gateway that keeps roles can serve a team's members, roles and lead from its own records.

1. **A role** matches `^[a-z][a-z0-9-]{0,30}$` and belongs to one member of one group. At most one current member of a
   group holds a given role. A member that leaves the group, by any path, stops holding its role, and the role is free for
   the next holder; the gateway MAY keep the role on its record of the past membership. A member added again starts with no
   role unless the addition names one.
2. **The lead role** names a role, or nothing. Naming it requires a current member that holds that role. When that member
   leaves the group, by any path, or its role is changed or cleared, the gateway clears the lead role in the same
   transaction, so a lead role never names a role nobody holds.
3. **Roles and the lead are set only on operator authority.** No ghost call sets, changes or clears a role or the lead role,
   the caller's own included. A role is a trust anchor: a member that could change its own role could change who it is
   trusted as.
4. **A current member reads them.** A ghost that is a current member of a group and holds authority to send or to receive
   messages may read the groups it belongs to (each with its own role and the lead role) and the group's roster. A group the
   caller never belonged to, one it has left and a group that does not exist give the same `not_found` (GW-2), so a
   non-member learns nothing, not even that the group exists. The kind of each member on a roster comes from the gateway's
   own identity records, never from the shape of the ID or a display name (rule 3.1). It is one of four values, which
   refine rule 3.1's person, being and ghost: `person` (a principal that is a person), `persona` (any other principal: a
   being, or a family of beings), `ghost` (one of the gateway's ghosts) and `remote` (a user the gateway holds as neither a
   principal nor a ghost; in the reference gateway, a user on another server).
5. **Changes are visible in the room.** For each operator call that alters a role or the lead role, and for a lead role
   cleared because the gateway removed its holder from the group, a gateway that manages the group's room posts one
   `m.notice` into it from its own bot user, saying in plain text what changed. (A role freed because a member left, and a
   lead cleared because a remote member left the room through Matrix rather than through the gateway, are not announced by
   the reference gateway.) Like the receipt
   notice of section 4.3 it is not a message: it carries no `org.openmessaging.*` key, so nothing can list, claim or answer
   it, and it creates no delivery and wakes nobody. The change stands whether or not the notice is sent. A gateway posts no
   notice into a room another server owns, nor when nothing changed or the group has no room yet. The notice is text for
   people; nothing in this standard reads it, and a reader takes no role from it.
6. **Roles add answers, not fields.** The shapes a gateway already answered for a group stay as they were; roles travel only
   in the answers that read or change them. The one exception is an addition of a member that names a role: its answer
   also carries that `role` and the `room_notice` of rule 5. An addition without a role answers exactly as before.

**Where the roster lives.** The roster is served by a member's own gateway, through its HTTP binding (`group_list` and
`group_read` in `gateway.openapi.yaml`). A participant without a gateway sees the room's Matrix membership, the notices of
rule 5 and, where the owning gateway publishes them, the roster events below. What the reference gateway serves, and how
an operator sets roles, is REFERENCE-GATEWAY.md section 2.7.

**Roster events.** A gateway that keeps roles MAY also publish each group's roster into the group's room as room state, so
that a gateway on another server can read it; the reference gateway does so only while its switch `group_roster_events` is
on, and the switch is off by default (REFERENCE-GATEWAY.md 3.2). A gateway that publishes follows rules 7 and 8; a gateway
that reads a roster another server published follows rule 9.

7. **The events.** `org.openmessaging.group`, state key empty, content `GroupState`: `version`, `group_id`, `lead_role` and
   `owner_server`. One `org.openmessaging.group.member` per member, content `GroupMemberState`: `version`, `group_id`,
   `user`, `role`, `kind` and `since`. A member event's state key is the member's Matrix ID without the leading `@`, because
   Matrix refuses a state key that starts with `@` from anyone but that user. A member who left keeps its state key with
   empty content `{}`, which every reader takes as "not a member". `version` is the contract version the publishing gateway
   speaks; a reader reads any minor of a major it knows and ignores an event of any other major.
8. **Only the owner publishes.** Only the gateway of the server that owns the room publishes, from its own bot user, into a
   room it manages, after raising both event types in `m.room.power_levels` to its bot's level; it never writes into a room
   another server owns. Its records stay the authority and the events are their published copy, brought in line on each
   roster change. The events are not messages: they create no delivery and wake nobody. Room state is readable by every
   server with a member in the room, so publishing widens who learns a team's roles from its current members to anyone who
   can read the room.
9. **Another server's roster is a claim.** A reader counts an event only when, in the room's current state, its sender is a
   user of the server that owns the room and that sender's power level reaches the level the event type needs; a room with
   no `m.room.power_levels` gives no roster. It keeps only the fields of `GroupState` and `GroupMemberState`, ignores an
   event that fails them whole or whose content is over 4096 bytes, ignores the roster when `owner_server` is not the
   server it knows owns the room, and ignores a member event whose `user` is not its state key with `@` restored or whose
   `group_id` is not the group event's. It ignores every member that claims a role another counted member also claims,
   reads at most 64 members (the earliest by `since`, then by user ID), and reads a lead role no counted member holds as
   none. What it reads is that server's claim. It may be shown (the reference gateway
   answers it with `source: remote_claim` and `owner_server`), but it decides no grant, admission, wake or membership: who
   is a member of the reader's own group still comes from the reader's own records (GRP-4).

**Version.** Everything in this section is contract 1.4 (14 November 2026): the operations that read and change roles, the
optional `role` on an addition and its answer members, the roster events, and the `room_state`, `source` and
`owner_server` answer members. None adds an envelope field, so no envelope is stamped `1.4` and no envelope's version or ID
depends on them. The reference gateway served the role operations from 13 November 2026, before any minor named them
(ERRATA.md E102), and it serves this whole section (the roster events only while their switch is on) on every 1.x stack,
including one whose version list stops below 1.4:
a deviation stated in section 13.2 and REFERENCE-GATEWAY.md 2.7.

| ID | Requirement | Checked against |
|---|---|---|
| **[GRP-1]** | A role MUST match `^[a-z][a-z0-9-]{0,30}$`, and at most one current member of a group MUST hold a given role: giving a role another current member holds MUST fail with `integrity_conflict`, and giving one to a user that is not a current member with `not_found`. | `GroupRole` in `gateway.openapi.yaml`; `perm.group_set_role.bad_grammar`, `perm.group_set_role.role_taken`, `perm.group_set_role.not_member` |
| **[GRP-2]** | Naming a lead role that no current member holds MUST fail with `invalid_input`, and the gateway MUST clear the lead role in the same transaction as its holder leaving or its holder's role being changed or cleared. | `perm.group_set_lead.no_holder`. No `perm.*` case checks the clearing; the reference gateway's tests do: `tests/db/group-roles.test.ts`, "the lead: needs a current holder; cleared when the holder changes or clears its role, is removed or leaves by any path"; `tests/gateway/group-roles.test.ts`, "the lead role" ("is cleared when its holder changes role, clears its role, or is removed", "is cleared when its holder leaves an agent group, and the room hears of it") |
| **[GRP-3]** | A gateway MUST NOT let a ghost set, change or clear a role or the lead role, its own included; such a call is `unauthorized_scope`. | `perm.group_set_role.ghost_cannot_set_role`, `perm.group_set_lead.ghost_cannot_set_lead` |
| **[GRP-4]** | A gateway MUST answer a roster read only for a current member of the group, and MUST answer a former member, a non-member and an unknown group with the same `not_found`. | `perm.group_read.allowed`, `perm.group_read.not_member`, `perm.group_read.left_member`, `perm.group_read.unknown_group` |
| **[GRP-5]** | The kind of each roster member MUST be `person`, `persona`, `ghost` or `remote`, taken from the gateway's identity records, never from parsing the user ID. | `GroupRosterMember` (`kind`, the four values) in `gateway.openapi.yaml`. No `perm.*` case; the reference gateway's tests: `tests/gateway/group-roles.test.ts`, "member reads" ("kind comes from the identity tables, not from the ID"); `tests/db/group-roles.test.ts`, "auth_group_roles: current members only, the kind from the identity tables" |
| **[GRP-6]** | A role notice MUST be an `m.notice` from the gateway's bot user with no `org.openmessaging.*` key; the gateway MUST NOT create a message, delivery or wake from it, and MUST NOT undo a change because its notice failed. | No `perm.*` case. The reference gateway's tests, `tests/gateway/group-roles.test.ts`, "the room notice": "is one m.notice from the bot: no message, no delivery, and its echo is dropped as the bot's own event" and "skipped when the group has no room yet; failed when the notice cannot be sent, and the change stands". No test checks that the notice carries no `org.openmessaging.*` key; the reference sends `msgtype` and `body` only (`MatrixPort.sendNotice`). |
| **[GRP-7]** | A gateway that publishes roster events MUST set them only from its own bot user in a room its server owns, MUST NOT write them into a room another server owns, and MUST key a member's event by its user ID without the leading `@`, keeping a member who left as empty content `{}`. | No `perm.*` case. The reference gateway's tests, `tests/gateway/group-roster-events.test.ts`: "writes the group and one member event per member on each kind of change, and the tombstone for a member who left" and "never writes into a room another server owns, even on an admin change to the mirrored group" |
| **[GRP-8]** | A reader MUST count a roster event only from a sender on the room's owning server whose power level reaches the event type's level, MUST ignore an event that fails `GroupState` or `GroupMemberState` whole, and MUST NOT decide a grant, an admission, a wake or a membership from a roster read from another server. | `GroupState` and `GroupMemberState` in `gateway.openapi.yaml`. No `perm.*` case; the reference gateway's tests: `contracts/test/group-roster.test.ts` (`readGroupRosterClaim`); `tests/gateway/group-roster-events.test.ts`, "ignores senders off the owning server, senders below the type's level, invalid fields and tombstones" and "a caller that is not a current member of the local group gets the same not_found, whatever the room claims" |

### 11.7 Operator decisions

An agent's harness session, bound to a room, can stop and ask before it runs a tool: write this file, edit that one. A
gateway MAY post that question into the room and let a person answer it there. The answer is an **operator decision**. It
is the one exception to TYPE-6, and it is narrow on purpose. A message still carries no authority of its own: the gateway
asked one question, about one call it is holding, and it accepts only the exact answer from the person it was configured to
ask. A gateway that offers operator decisions follows this section; the requirements below bind only such a gateway (16.1).
The reference gateway's form of it is the approval relay, `approvals: relay` on a session binding, which no binding has
unless an operator sets it (REFERENCE-GATEWAY.md 2.6).

1. **The request is the gateway's own.** A decision answers a pending tool request that the gateway itself announced, in a
   note it posted into the room, under an approval ID it issued. A reply decides nothing else: not a request that a message
   describes, not one that a peer, another gateway or a model announced, not a grant and not a command.
2. **The decider is a person on this server.** The decider is a human account the operator configured for that session, on
   the gateway's own server. A ghost, a peer agent, a being and a user on another server never decide, whatever a
   configuration lists.
3. **The form is exact, and it is taken once.** The decision is a reply (`m.in_reply_to`) to the gateway's note whose body,
   with the ends trimmed, is exactly `approve <id>` or `deny <id>` and names that note's approval ID. It counts only while the
   request is pending and unexpired, and only the first decision counts. A decision on another note, a second decision and a
   late one decide nothing. A request that expires undecided is denied. An allow that the session never confirms is not
   carried out; the session denies the request on its own timeout.
4. **It allows one call.** An allow lets that one tool call run, in that one session, with the input the request was made
   with. It grants nothing, creates no authority record, widens nothing and outlives nothing: the next call asks again.
5. **The decider sees what is decided.** The note shows the action and the target of the call before anyone can decide it.
   A request whose action and target the gateway cannot show is denied when it is raised and never left waiting, and so is
   every request to run a shell command, whose effect no short description shows. So is a request to write a file that runs
   later, or a file whose name can stand for another file (below): its note would show less than a yes allows.

**The descriptor (since 1.5).** On the reference binding the session's runner tells the gateway what a request would do, in
the optional `descriptor` of an `approval_request` event on the runner exchange (`session_events`;
`SessionApprovalDescriptor` in `gateway.openapi.yaml`): `action` (`create`, `overwrite` or `edit`), `target` (the file, as a
path relative to the session's working folder, with forward slashes), `size_bytes` (optional: the bytes the call writes),
`effect` (always `one call`) and `input_sha256` (the lower-case hex SHA-256 of the JCS form of the tool input, section 5.3).
It never carries file content, old text or new text. The digest is a record of what was shown, not a check: the input
cannot change between the note and the call, because the runner hands back the input it held when the request was made. A
request without a descriptor cannot be decided from a room. The reference runner describes only file writes and edits
(Write, Edit and NotebookEdit) inside the working folder, never a file its secret list names, and only for a binding whose access makes its room private by policy; every other request it denies at once, and the gateway
checks again on its own.

**Targets a room never decides (since 1.5).** Some files are not only data: writing them decides what runs later. A gateway
MUST NOT relay a request to write a file that, once written, makes something run later without a further decision (a hook,
a CI workflow, a shell or package-manager startup file, an install script, the agent's own settings or instructions),
because a yes to "write this file" would be a yes to whatever that file later runs. On the reference binding these are any
target with a folder named `.git`, `.githooks`, `.github`, `.claude`, `.codex`, `.vscode` or `.husky` anywhere in its path;
a file named `.mcp.json`, `CLAUDE.md`, `AGENTS.md`, `.envrc`, `.npmrc`, `.yarnrc`, `.yarnrc.yml` or `.pnpmfile.cjs`; a file
ending in `.ps1`, `.bat`, `.cmd`, `.sh` or `.lnk`; and `package.json`, whose scripts run on the next install, test or build.
A gateway MUST also refuse a target whose name can stand for a different file on Windows, whatever its own platform, because
the session's machine may run Windows: a name holding a character other than an ASCII letter or digit, `.`, `_`, space, `/`
or `-` (so no `:`, which names an alternate data stream, and no `~`, which an 8.3 short name such as `PROGRA~1` carries); a
segment that ends in a dot or a space (Windows drops them, so `id.pem.` writes `id.pem`); and a segment that is a device name
(`CON`, `PRN`, `AUX`, `NUL`, `COM0` to `COM9`, `LPT0` to `LPT9`, alone or before spaces or an extension, as in `NUL.txt`).
Names are compared without regard to case, and a name the rule cannot read is refused. The runner and the gateway each apply
this rule on their own, so a runner that is old, faulty or hostile still cannot get such a target shown for a decision. The
request is denied when it is raised (rule 5), and its note says at least that the request cannot be decided from a room; it
SHOULD also say why in one plain sentence. The reference binding gives that sentence when the runner's own use of this rule
refuses the target; a refusal made by the runner's earlier checks on the raw path, or by the gateway alone (an old or faulty
runner), carries the general sentence. The change can still be made at the machine.

**Version.** The descriptor is contract 1.5: it adds one optional member to the runner exchange and no
envelope field, so no envelope is stamped `1.5`. Like 1.4 it is a label, not a gate (13.2): the reference gateway accepts the
descriptor on every 1.x stack whatever its version list says. The runner exchange is the reference binding's, not part of the
wire between gateways; another gateway may describe a request in any form that meets OPS-5 and OPS-6.

| ID | Requirement | Checked against |
|---|---|---|
| **[OPS-1]** | A gateway that offers operator decisions MUST treat a message as one only when it answers a pending tool request the gateway itself announced, in a note it posted, under an approval ID it issued; every other message stays under TYPE-6. | `SessionInputPolicy.approvals` and `SessionApprovalDescriptor` in `gateway.openapi.yaml` |
| **[OPS-2]** | The decider MUST be a human account the operator configured for that session, on the gateway's own server; a decision from a ghost, a peer agent, a being or a user on another server MUST decide nothing. | `SessionInputPolicy.senders` and the sender rules in 11.7 |
| **[OPS-3]** | A decision MUST be a reply to the gateway's note whose trimmed body is exactly `approve <id>` or `deny <id>` naming that note's approval ID, MUST be taken only while the request is pending and unexpired, and MUST be taken at most once; a request that expires undecided MUST be denied. | Reference gateway approval relay checks for exact replies, repeated decisions and expiry (11.7 rules 1 to 3) |
| **[OPS-4]** | An allow MUST let only that one tool call run, in that one session, with the input the request was made with, and MUST NOT create or widen any authority. | `SessionApprovalDescriptor.effect` and `input_sha256` |
| **[OPS-5]** | A gateway MUST NOT accept a decision on a request whose action and target were not shown to the decider, and MUST NOT relay a request to run a shell command; such a request MUST be denied when it is raised. | `SessionApprovalDescriptor.action` and the required target in `gateway.openapi.yaml` |
| **[OPS-6]** | A gateway that shows a descriptor MUST show only its action, its target, its size and a prefix of its digest, never file content or text from the tool input, and MUST treat a descriptor that fails `SessionApprovalDescriptor`, or whose target is absolute, has an empty, `.` or `..` segment, or cannot be printed whole, as absent; so is a descriptor whose target runs later or has a name that can stand for another file on Windows ("Targets a room never decides"). | `SessionApprovalDescriptor` and the target restrictions in 11.7 |

### 11.8 Owner decisions (since 1.5)

A gateway MAY keep a **record of owner decisions**: what the stack's human principal replied, `approve` or `revoke`, to
messages of a group, written as each of his messages arrives and read back whole for one target message. It exists because
only the gateway can know it: a member's client sees its own deliveries, a relation it cannot tell from a thread fallback,
and nothing older than a message's expiry. A gateway that keeps the record follows this section; the requirements below bind
only such a gateway (16.1).

**It is a record, not a decision.** This section is not a second exception to TYPE-6. The gateway writes the rows and
reports a verdict on them, and acts on neither: no row and no verdict grants, allows, lands or changes anything here. A client that gives a row a meaning
(a tool that lands a change once its owner approved it, say) does so under its own rules, outside this standard, and owns
that choice. Every ambiguity below resolves to "not approved", because such a client is the reason the record exists.

1. **Who decides.** Only the stack's human principal, as the gateway identifies the
   homeserver-stamped sender from its own identity records: a local human whose principal is that one. A claimed sender, a
   ghost, a peer agent, another person and a user on another server never write a decision row.
2. **What a row is.** A direct reply is a message whose `m.relates_to` carries `m.in_reply_to` naming a message the gateway
   holds in the same group, that is not an edit (`m.replace`), and whose `is_falling_back` is absent or `false`. From a
   direct reply only the reply quote is removed (the leading lines that start with `>`, and the blank line after them; a
   gateway that reads `formatted_body` removes its `mx-reply` element). Then a word that starts `revok`, inside a fenced block
   or not, makes it a **revoke** of its target; otherwise a line that is exactly `approve` (ends trimmed, any case) and lies
   outside every fenced block makes it an **approve**; otherwise it is nothing. A fence is a line of three or more backticks or
   tildes; it closes on a line of the same character, at least as long, with nothing after it; a fence left open runs to the
   end, so nothing after it counts. Fenced text is how quoted or example text arrives, so it is never an approval. A message that is not a direct reply (a thread fallback included) and holds a word starting `revok` is a
   **revoke all**, and none of its text is stored. Plainly: **any ordinary word starting "revok" from the owner in a group,
   not as a reply ("revoking", "I'd revoke that"), cancels the approvals of every target accepted at or before it in that
   group**, whatever else the message says. The new text of an edit is read the same way, and an edit is never an
   approve. A message the gateway refuses after it has identified its sender in a group it knows (an unknown reply
   target, an unsupported `msgtype`, an empty, invalid or oversized body) still writes its revoke all. Its own `body` is read
   always, and `m.new_content.body` too, but only when the event is an `m.replace`. A valid edit, that is an `m.replace` whose
   verified sender is the stored target's own author (as Matrix requires), writes target changed before ANY refusal of it is
   acknowledged (a rate limit, a sender not admitted or not a participant, an unsupported `msgtype`, a bad or oversized body, a
   duplicate event, an undecryptable or mismatched encrypted event, whose `m.relates_to` is in clear), because a Matrix client
   shows a valid edit whatever the gateway did with it. An `m.replace` from anyone else is no valid edit and changes nothing.
   A redaction whose verified sender is the stored target's own author, in the same room, writes target changed (and
   withdraws the owner's decision when the target is his) before any refusal of it is acknowledged, for example when the
   gateway no longer admits a remote author; the stored message itself stays under the gateway's redaction rules. Any other
   redaction the gateway refuses changes nothing: the remaining limit is a moderator's redaction in a room another server
   administers, which that server may apply while this gateway records nothing. The gateway's own echo is only the event
   whose ID is exactly the Matrix event ID the gateway bound to that message, with one exception: before the gateway has
   bound an event ID to the message (its echo can arrive first), a same-author event that is not an edit is still taken as
   the echo, since it can change no target. Any other event from that author, an `m.replace` above all, takes the normal
   path. An edit or a redaction of a recorded message writes **withdrawn** for its row; an edit or a
   redaction of any message of the group, by anyone allowed to make it, writes **target changed** for it.
3. **An approve binds the target.** It carries a digest of the target as the gateway holds it: lower-case hex SHA-256 over
   the UTF-8 bytes of six lines, each ended by a line feed: `om-decision-target/1`, the group ID, the target's message ID,
   its author's user ID (`identity.sender.user` as the gateway returns the message: the exact stamped ghost or person, not
   its principal), its accepted time exactly
   as the gateway returns it (`provenance.accepted_at`), and the lower-case hex SHA-256 of the body's exact UTF-8 bytes. A
   client computes the same six values when it first fetches the message and keeps them. An approve on a target that is
   revoked, redacted, changed, older than the current epoch (`target_predates_epoch`), possibly edited (the gateway holds a reply to it by its own author from a Matrix client), past
   its expiry or unreadable is written as **refused**, with the reason, and is never an approve.
4. **The switch is the epochs.** Recording is on exactly while the newest recording epoch is open; turning it on opens a new
   epoch unless one is open, turning it off closes it, and nothing else says whether it is on. Off by default. Each row
   names the epoch it was written in. The gateway also closes the epoch itself when a write fails (rule 8). **Epoch
   membership is commit order.** One ordering lock covers the record: every transaction that accepts a message, and every
   decision write, holds it shared from its first statement; every transition (on, off, the failure close) takes it exclusive
   first, so a transition waits for every accept in flight and every accept either committed before it or starts after it.
   Under that lock, "on" sets the opening time itself: the latest of the request's time, the previous close and one
   millisecond after the newest accepted time of any message or decision row, so every message accepted before the
   transition is strictly older than the epoch, whatever time the request carried. A message accepted after it whose own
   clock reading is older is refused as older than the epoch: a deliberate over-refusal. Lock order everywhere: the ordering
   lock, then the newest epoch row, then the per-group lock. **Only a target
   posted while recording is on, in the current epoch, can be approved**: cards and plans posted before recording is turned
   on, or turned on again after any off, cannot be approved and must be posted again. This is a deliberate conservative
   trade-off: an edit made while recording was off leaves no evidence, so an older target cannot be certified.
5. **Order and atomicity.** A row is written in the same transaction that accepts the message (or records the redaction),
   at most once per Matrix event and kind, so a redelivery writes nothing again and no message is accepted without its row.
   Each group's rows are numbered in commit order (`seq`, taken under a per-group lock as the highest committed number plus
   one), never from a counter handed out before commit.
6. **One complete read.** `decisions_read` (`GET /v1/groups/{group_id}/decisions?target=<message_id>`) answers a current
   member of the group with every row whose target is that message and every group-level row (revoke all and its
   withdrawals) accepted at or after the target's accepted time, in `seq` order, each with the principal and group the
   gateway stamped, never re-derived. It states its boundary: the current `epoch`, `through_seq` (the highest committed
   `seq` in the group in this snapshot), `retained_from`, the target's accepted time and `as_of`, the gateway's own clock
   just after the snapshot, which a client uses for any expiry instead of its own clock. Rows are returned whole: there is
   no pagination. Anyone else gets the `not_found` of any group read. The answer carries the gateway's **verdict**,
   computed in the same snapshot as the rows, from the epoch state, over every row (rule 9). **A client uses the verdict and
   never reduces the rows itself**; the rows are evidence, and the client's only own check is that the verdict's
   `target_digest` equals the digest it kept (rule 3).
7. **It fails closed.** While recording is off the read answers `decisions_not_recording`, never an empty list; above 500
   rows `too_many_decisions`; for a target accepted before `retained_from`, `target_too_old`. Rows are kept at least 30
   days; a gateway that prunes moves `retained_from` with it, so a pruned row can never read as "no revoke".
8. **A failing write closes the record, never stops intake.** The accepting transaction first checks the recording state
   (the newest epoch, read so that a close waits for it; the record absent counts as off). Verified off, nothing of the record
   is called. A retryable failure (a serialization failure, a deadlock, a lock timeout, a lost connection) fails the
   transaction as any other, to be retried. Any other failure of the write rolls the transaction back completely; the gateway
   then closes the open epoch with reason `record_failed` in a transaction of its own, and only after that close has
   committed runs the acceptance again, which finds recording off and accepts the message without a row. If the close fails,
   the message is not accepted and the event is retried: a message is never accepted without its row while a read could
   still approve. If recording was turned on again in between, the second attempt records under the new epoch; after two
   close-and-retry rounds the transaction fails.
9. **The verdict.** `approved` is true only when an approve row for the target exists in the current epoch and is not
   withdrawn, no revoke row for the target exists in any epoch (withdrawn or not), no revoke all of the group was written at
   or after the target's accepted time in any epoch, and no target-changed row for the target exists. Otherwise `reason` is
   the first of `revoked`, `revoke_all`, `target_changed`, `approve_withdrawn`, `earlier_epoch` (approves only from earlier
   epochs) and `no_approve` that holds. The verdict names its deciding row (`seq`, the owner's `message_id` when the event
   became one, `event_id`, `accepted_at`): the approve when approved, otherwise the row that voided it, so a refusal can
   name the message that caused it; `target_digest` only when approved. So a revoke is terminal, withdrawing a revoke
   revives nothing, and any off-then-on voids every earlier approval (`earlier_epoch`): a revoke typed while recording was
   off cannot be outvoted by an older row, at the cost that the owner approves again after a flip. A revoke typed while
   recording is off is not recorded at all. Withdrawals are not a complete record: the withdrawal (an edit or a redaction) of
   a decision that came from an event the gateway refused cannot be found through the message store, so no withdrawn row is
   written for it; such a revoke stays terminal, which is the safe direction.

| ID | Requirement | Checked against |
|---|---|---|
| **[DEC-1]** | A gateway that keeps owner decisions MUST write a decision row only for a message whose homeserver-stamped sender it identifies as the stack's human principal (target-changed rows excepted), and MUST NOT act on any row itself. | `DecisionRow` and `decisions_read` in `gateway.openapi.yaml` |
| **[DEC-2]** | It MUST record an approve only for a direct reply (rule 2) whose text, with only the reply quote removed, has a line that is exactly `approve` and no word starting `revok`; it MUST record a revoke for a direct reply holding such a word, and a revoke all, with no text, for any other message of the principal holding one, including one it refuses after identifying its sender in a group it knows. | `DecisionRelation` and the parsing rules in 11.8 rule 2 |
| **[DEC-3]** | An approve row MUST carry the digest of rule 3 computed from the gateway's own stored copy of the target, and an approve on a target that is revoked, redacted, changed, possibly edited, expired or unreadable MUST be written as refused. | `DecisionRow` and the target digest definition in 11.8 rule 3 |
| **[DEC-4]** | Recording MUST be on exactly while the newest epoch is open, off by default; turning it on while it is on MUST NOT open a new epoch. | `decisions_recording_set` and `perm.decisions_recording_set.allowed` |
| **[DEC-5]** | A row MUST be written in the transaction that accepts its message or records its redaction, at most once per event and kind, and numbered per group in commit order. | `DecisionRow.seq` and the transaction and ordering rules in 11.8 |
| **[DEC-6]** | `decisions_read` MUST answer only a current member, from one snapshot, with every matching row in `seq` order, the boundary of rule 6 and the verdict of rule 9 computed in that snapshot over every row, and MUST fail with `decisions_not_recording`, `too_many_decisions` or `target_too_old` rather than return a partial or empty answer. A client MUST use the verdict and MUST NOT approve from the rows on its own. | `GroupDecisions`, `DecisionVerdict` and `perm.decisions_read.allowed` |
| **[DEC-7]** | An unexpected failure of the decision write MUST NOT be accepted without a row while recording is on: the gateway MUST roll the transaction back, close the open epoch in a separate transaction, and accept only after that close commits; a retryable failure MUST NOT close the epoch. | `DecisionRecording.close_reason` and the failure rule in 11.8 |

**Version.** The record is contract 1.5: two operations (`decisions_read` and the admin switch
`decisions_recording_set`), the schemas `DecisionRow`, `DecisionRelation`, `DecisionVerdict`, `GroupDecisions`,
`DecisionRecordingRequest` and `DecisionRecording`, and three error codes (11.4), which no A2A method meets (12.2.9 is unchanged). No envelope field,
so no envelope is stamped `1.5`. Like the rest
of 1.5 it is a label, not a gate: the reference gateway serves both operations on every 1.x stack.

## 12. Interoperability profiles

A profile maps part of Open Messaging onto another published standard, so that a client of that standard reaches a being
without learning this one. Each profile pins the version it was written against; the pins and the reasons for each choice
are the rows of the interoperability survey `docs/design/interop-survey-2026-11-01.md`, cited here as I-01 to I-25. The
open questions that survey left are errata E49 to E64; the guesses the A2A task mapping (12.2) forced are E65 to E88.

A gateway MAY offer any profile. One that offers a profile MUST follow its section. Four rules hold for every profile:

- **Behind a switch, off by default.** A profile that publishes something new or changes what other users see is turned on
  by one switch, and the switch is off unless an operator turns it on. With the switch off the gateway answers and writes
  exactly what it did without the profile, byte for byte; turning it off again is the whole undo **[INT-1]**.
- **Nothing in the envelope.** No profile adds a field to the envelope, changes how a message ID is computed or changes an
  ID. Everything a profile adds lives in event content, in the Matrix profile or in an HTTP document **[INT-2]**.
- **Claims, never authority.** A card, a profile key, a thread relation, an alias and a trace are what the emitting gateway
  says. No grant, admission, policy or wake decision reads them (sections 4.2 and 11.1). A card or a key read from another
  server is that server's claim, like the attestation of section 4.4.
- **Names from the pinned version.** A2A names in this document are those of A2A 1.0 (I-01: spec tag `v1.0.1`, wire value
  `1.0`), such as `SendMessage` and `TASK_STATE_COMPLETED`; the 0.3 names are declined (12.6).

Names marked **(proposal)** below are not implemented by any gateway and may change; everything else is implemented in the
reference gateway behind the switch named.

| Profile | Section | Switch (reference gateway) | Default | Status |
|---|---|---|---|---|
| Agent Card, signature, profile mirror | 12.1 | `a2a_card` | off | implemented |
| A2A task mapping and JSON-RPC facade | 12.2 | `a2a_facade` | off | implemented |
| Matrix threads and per-message profile | 12.3 | `matrix_threads` | off | implemented |
| Trace on room events | 12.4 | `trace_events` | off | implemented |
| W3C trace headers on HTTP | 12.4 | none: read-only metadata | always on | implemented |
| Parts mapping | 12.4 | part of the facade (`a2a_facade`) | off | implemented (text; other parts refused) |
| Receipts and audit rows as CloudEvents | 12.4 | none: an export a reader runs | not applicable | proposal |
| did:web alias | 12.5 | `a2a_card` | off | implemented; nothing resolves it |

### 12.1 Agent Card

An Agent Card is A2A's discovery document (I-02, I-03). A gateway offering this profile serves one card per being it speaks
for: each principal of kind being and each active ghost. A person and the gateway's own bot have none.

**Where.** Three paths on the gateway's public URL (the origin, plus an optional path prefix):

| Path | Answer |
|---|---|
| `/a2a/<localpart>/.well-known/agent-card.json` | The card of the user `@<localpart>:<server name>`. The localpart is one path segment, percent-encoded as `encodeURIComponent` does (`=`, `/` and `+` are encoded, dots are not). |
| `/.well-known/agent-card.json` | The card of the stack's own being: the origin's card. |
| `/a2a/jwks.json` | The JWK Set holding the public key the card signatures name. Served only while the gateway signs. |

The registered well-known suffix is `agent-card.json`; `agent.json` (the A2A 0.2 name) is not served (I-02). A well-known
path is one per origin (RFC 8615), so each being gets a path prefix rather than an A2A `tenant`, which a client would have
to echo in every request (survey 2.3, E57). A client's **base URL** for a being is `<public url>/a2a/<localpart>/`, with
the trailing slash: a resolver that joins the relative path `.well-known/agent-card.json` to a base without it drops the
last segment and asks for another being's path (E57). A card answer carries `Cache-Control: public, max-age=<seconds>` (the
reference gateway: 300) and a strong `ETag` over the canonical payload below. Card requests are public reads under a
per-source rate limit (`quota_exceeded`, 11.4). While the switch is off, every one of the three paths answers exactly what
an unknown path answers, and so does a path naming a person, the bot or no one.

**Fields.** A2A 1.0 has no free-form card `metadata` (survey section 0 item 2, E55). The card has these fields and no
others:

| Field | Value |
|---|---|
| `name` | The being's display name: a label (rule 3.7). |
| `description` | One sentence: what the being is, and that grants decide, never the card. |
| `supportedInterfaces` | `[{ "url": "<public url>/a2a/<localpart>", "protocolBinding": "JSONRPC", "protocolVersion": "1.0" }]`: the A2A facade of 12.2. A patch number never appears (I-01). Listed only while the facade answers (switch `a2a_facade`); otherwise `[]`, so a card never names an endpoint that returns `not_found` (E56). |
| `provider` | `{ "organization": <server name>, "url": <public url> }`. |
| `version` | `"1.2"`, the contract version that introduced discovery; not the governing revision. |
| `capabilities` | `streaming: false` (I-10), `pushNotifications: false`, `extendedAgentCard: false`, and `extensions` holding the one extension below. |
| `securitySchemes` | In the proto-JSON form of A2A 1.0 (I-08, E49): `omcBearer` is `{ "httpAuthSecurityScheme": { "scheme": "Bearer", "bearerFormat": "omc_ opaque gateway credential" } }`, the gateway credential. A gateway behind an access proxy adds one `apiKeySecurityScheme` (`location: "header"`, `name`) per header the proxy needs; the reference gateway lists `cfAccessClientId` and `cfAccessClientSecret` for the headers `CF-Access-Client-Id` and `CF-Access-Client-Secret`. |
| `securityRequirements` | One object naming every scheme, each with an empty scope list (`{ "schemes": { "omcBearer": { "list": [] }, ... } }`): all of them are required together (the OpenAPI reading, E50). The signature does not cover it (below). |
| `defaultInputModes`, `defaultOutputModes` | `["text/plain", "application/json"]`. |
| `skills` | One per message type the being accepts as a recipient (`text`, `note`, `request`, `report`; never `mirror` or `receipt`): `id` is the type, `name` and `description` say what the type means for the receiver, `tags` hold `open-messaging` and `type:<type>`. |
| `signatures` | One entry while the gateway signs; absent otherwise. |

**The extension.** `capabilities.extensions` holds one `AgentExtension`. Its `uri` is `urn:org.openmessaging:a2a:v1`, an
identifier only: nothing is served at it. It has a `description`, no `required` (false is the default) and these `params`:

| Param | Value |
|---|---|
| `reply_policy` | `mention`, `listen`, `off` or `ghosts`, as in the profile state event (4.4). Information for a sender, never a promise of an answer. |
| `accepts` | The accepted message types, as in `skills`. |
| `mcp_endpoint` | The gateway URL an MCP server for this gateway is pointed at. A2A has no field for an MCP endpoint and a custom `protocolBinding` is not known to be safe for SDK clients (survey 2.3, E55). |
| `mcp_transport` | `"stdio"`: the reference MCP server runs beside the agent and calls the gateway over HTTP. |
| `card_url` | The URL of this card. |
| `did` | The did:web alias of the user (12.5); absent when there is none. |
| `attestation` | The user's attestation, the same object the `org.openmessaging.attestation` state event carries (4.4): `version`, `user`, `kind`, `being`, `principal_kind`, `harness`, `presence`, `governing_revision`, `gateway`, and `card_url` and `did` while this profile is on. |

An A2A client that does not know the extension ignores it; A2A extensions are opt-in.

**Signing** (I-04; E53 has how the encoding was settled). While the gateway holds a signing key, each card carries one
`AgentCardSignature`, `{ "protected": ..., "signature": ... }`, a JWS with a detached payload:

1. **Payload.** Take the card without `signatures`. Remove `required` from each entry of `capabilities.extensions` where it
   is `false` (a proto3 default); no other object loses a `required` member, so one inside an extension's `params` stays.
   Then remove, recursively and everywhere including inside `params` and inside arrays, every empty string, `null`, empty
   array and empty object: an object member is removed, an array element is removed (`["", "a"]` becomes `["a"]`, and
   `[null]` or `[{}]` inside `params` is removed whole), and an object or array left empty is then removed itself, repeating
   upward until nothing empty is left. `false`, `0` and a string of blanks are not empty and stay, the `false` capability
   booleans among them. One input is read differently by the reference gateway and by `@a2a-js/sdk` 1.3.0: a `null` element
   of a typed string array such as `defaultInputModes` is removed by the gateway, and the SDK's proto3 round trip turns it
   into the string `"null"`, which stays. A card never holds one (E89). Serialise the result with RFC 8785 (section 5.3) as
   UTF-8.
2. **Protected header.** The JSON object `{ "alg": "ES256", "kid": <key ID>, "typ": "JOSE" }`, with
   `"jku": "<public url>/a2a/jwks.json"` added only when the public URL is `https` (RFC 7515 section 4.1.2), as UTF-8 and
   then base64url without padding. A verifier decodes it as written; it does not re-serialise it.
3. **Signing input.** `protected + "." + base64url_nopad(payload)`, as ASCII.
4. **Signature.** ES256 (ECDSA on P-256 with SHA-256) over the signing input, written as the 64-byte `r || s` pair (RFC
   7518 section 3.4, not DER), base64url without padding. The payload is not in the entry: a verifier rebuilds it from the
   card it fetched.
5. **Key.** The `kid` names a key in the JWK Set that the gateway serves at `<public url>/a2a/jwks.json`: `{ kty: "EC",
   crv: "P-256", x, y, kid, alg: "ES256", use: "sig" }`, never the private member `d`. The reference gateway's default `kid`
   is the RFC 7638 thumbprint of the key. A verifier reads the JWK Set from the public URL it fetched the card from (the card
   URL with the card's own path replaced by `/a2a/jwks.json`); the reference tests do so and give the SDK verifier the key by
   `kid` alone. A URL named inside the card, `provider.url` and `jku` included, is a claim of the document being checked, so
   a reader does not take the key from it. A signer writes `jku` only over `https` (step 2), and then it is exactly the URL
   of that JWK Set; over `http` the header has no `jku`. What a verifier does with a `jku` that differs from where it fetched
   the card, or one that is present over `http` or absent over `https`, is not decided (E90).

A verifier checks the card JSON exactly as it was fetched, not the parsed form an SDK returns, which may not re-serialise to
the signed bytes (E64). A value the payload drops in step 1 is not covered by the signature: a `null` or empty value in
`params` reads as absent, and `securityRequirements` as emitted (every scope list empty) cleans away entirely. A reader
treats those values as unsigned (E53). A card served without a signature is an unauthenticated claim. A valid signature
proves that the holder of the key issued the card, nothing more: like the message ID (5.8), it is not authority. The kit
pins the payload, the signing input and a signature (16.2, `card.json`).

**Profile mirror.** While the switch is on, the gateway writes four short keys into each being's Matrix profile with
extended profile fields (MSC4133, in the Matrix specification since 1.16; I-12), as the user itself through its
application service:

| Profile key | Value |
|---|---|
| `org.openmessaging.card_url` | The card URL. |
| `org.openmessaging.being` | The principal: the user itself, or the principal a ghost belongs to. |
| `org.openmessaging.kind` | `principal` or `ghost`. |
| `org.openmessaging.did` | The did:web alias, when there is one. |

Any Matrix client finds a being's card from its user ID alone with `GET /_matrix/client/v3/profile/{userId}/org.openmessaging.card_url`.
Each key matches MSC4133's custom key grammar. The card stays the document; the profile only points at it. Where a
homeserver refuses custom profile fields, the gateway writes nothing to the profile, and the pointer travels in the
attestation state event instead (`card_url` and `did`, in every room the user is in). When the switch goes off, the gateway
removes the keys it wrote (the reference gateway: those the running process wrote; a restart with the switch off leaves the
profile untouched). Tuwunel 1.9.4 serves these fields (E58).

### 12.2 A2A task mapping

Switch `a2a_facade`, default off. An A2A client reaches a being through the JSON-RPC interface its Agent Card declares
(12.1; I-03, I-05): one `supportedInterfaces` entry, present only while this switch is on, `protocolBinding` `JSONRPC`, `protocolVersion` `1.0`. An A2A Task is
an Open Messaging **request** (6.3) from the client to that being. The mapping adds no authority: the client authenticates
as a ghost, the gateway derives the sender from the credential, every grant and limit of the ordinary send applies, and the
being may decline (invariant 8). A Task is never an approval, a command or a grant **[INT-11]**. The reference gateway
implements this section in `apps/gateway/src/a2a/facade.ts`; where this text and that file differ, the file is what
shipped and the difference is an erratum.

#### 12.2.1 The interface

**Where.** `POST <public url>/a2a/<localpart>`, with or without a trailing slash, where the localpart is percent-encoded as in
12.1 and names a principal of kind being or an active ghost. A call is one JSON-RPC 2.0 request object with
`Content-Type: application/json` (a `charset=utf-8` parameter is allowed), at most 256 KiB, read within 10 seconds; a batch
is not served. Every answer is a JSON-RPC response carrying the request's `id`. A JSON-RPC error travels in an HTTP 200
answer, except the transport refusals of 12.2.9, which keep their HTTP status. The interface declares no `tenant`: a
non-empty `tenant` in the parameters of `SendMessage` is `-32602`.

**Order.** A call meets these checks in this order, and the first to refuse answers:

1. The switch is off, the method is not POST, or the path is not `/a2a/<localpart>`: the answer of an unknown path (12.2.11).
2. The body: a wrong content type, a body over the size or time limit, or a JSON-RPC shape that is not an object with
   `jsonrpc: "2.0"`, a string `method` and an `id` (a string, a number or null) is `-32600`; invalid JSON is `-32700`;
   `params`, when present, that is not an object is `-32602`.
3. `A2A-Version` (12.2.3).
4. The failed-credential throttle, then the bearer (12.2.2).
5. The path must name a being this gateway speaks for. Otherwise the answer is that of an unknown path, though only for a
   caller who got this far: a caller without a credential learns nothing about which beings exist.
6. The method (12.2.4). A method that reads or sends then checks the class grant and the lease (12.2.2), and `SendMessage`
   checks its parameters (12.2.5) before the class grant.

#### 12.2.2 Authentication and the lease

The card's `securitySchemes` say what to send (I-08): `Authorization: Bearer omc_...`, a ghost credential issued at
enrollment, and, where the gateway sits behind Cloudflare Access, the `CF-Access-Client-Id` and `CF-Access-Client-Secret`
headers, which Cloudflare checks and the gateway never reads. An A2A client library does not apply the card's schemes by
itself: the caller passes the headers through its own fetch (the JavaScript SDK's `createAuthenticatingFetchWithRetry`), and
the card itself is fetched without credentials (E85).

The gateway authenticates the bearer exactly as on the HTTP binding (steps 2 and 6 of 11.2) and with the same
failed-credential throttle. A missing, unknown or revoked credential is HTTP 401 with `WWW-Authenticate: Bearer`; an
operator credential, or a ghost that holds no class grant for the method, is 403 (`messages:send` and `messages:receive` for `SendMessage`, because it must be able to read its answer, 12.2.5;
`messages:send` or `messages:receive` for every method that reads a task); a throttled source is 429 with `Retry-After`.
Each body is a JSON-RPC error envelope (12.2.9) so an A2A client can read it **[INT-11]**.

The HTTP binding also wants an execution lease (`X-Execution-Id`, step 3 of 11.2). An A2A client that sends the header gets
the ordinary lease check. One that does not (an unmodified A2A client has no lease step) is served under one execution per
ghost that the gateway begins with the ordinary `begin_execution` operation and renews with `heartbeat` when under 30
seconds of its lease is left, replacing a lapsed one; that execution is the one named in the request's envelope. It counts
against the per-ghost execution cap (E71).

#### 12.2.3 Version

`A2A-Version: 1.0` on every request (I-01). A value is accepted when it is `1.0`, or `1.0.` followed by digits (a patch
suffix, which A2A does not define; a conforming client sends `1.0`, E79). Any other value, a header that is absent or empty
included, is `VersionNotSupportedError` (`-32009`) **[INT-10]**. A2A reads a missing header as 0.3, and this interface speaks
1.0 only (12.6, E63). The refusal is answered before the credential is read, so a 0.3 client learns the cause without
holding one; its message names the version served.

#### 12.2.4 Methods

| A2A 1.0 method (I-05) | Answer |
|---|---|
| `SendMessage` | One request to the being; the result is `{ "task": Task }` (12.2.5, 12.2.6). |
| `GetTask` | The Task, read from the gateway's rows (12.2.6). |
| `CancelTask` | The sender's withdraw of 7.5. With `sender_withdraw` on, a task whose delivery nobody has claimed is withdrawn and the answer is the Task, `TASK_STATE_CANCELED` (E68); a task that is claimed, finished or otherwise terminal is `TaskNotCancelableError` (`-32002`). With the switch off (the default) it is `-32002` for the caller's own task, finished or not: an accepted request is already in the being's room. Another caller's task is `-32001`. |
| `CreateTaskPushNotificationConfig`, `GetTaskPushNotificationConfig`, `ListTaskPushNotificationConfigs`, `DeleteTaskPushNotificationConfig` | `PushNotificationNotSupportedError` (`-32003`), whatever the task and the caller's grants: the card says `pushNotifications: false`, and nothing is validated, stored or delivered (12.2.10, E72, E101). |
| `ListTasks` | The caller's own requests to this being, as the Tasks `GetTask` would answer: the requests the caller sent that its sent box shows, newest first (E74). At most 20 are read per call, and `pageSize` is capped at 20 (absent or null is 20, 1 to 100 is accepted and clamped, anything else is `-32602`). `contextId`, `status` and `statusTimestampAfter` filter; a `status` of `UNRECOGNIZED` or `TASK_STATE_UNSPECIFIED`, which is what an SDK's empty request sends (E86), is no filter. `statusTimestampAfter` keeps a task whose `status.timestamp` is at or after it (a task with none is left out). A `contextId`, `status` or `statusTimestampAfter` that is present must be valid (a conversation ID, a TaskState, an ISO 8601 time), and a `tenant` is not accepted: each is `-32602`. The status and time filters apply to the requests read, so a page may hold fewer tasks than `pageSize`, or none, with a `nextPageToken`. `totalSize` counts the page, not the caller's whole list. `nextPageToken` is empty on the last page and otherwise an opaque cursor bound to the caller, the being and the filters. `Task.artifacts` appear only with `includeArtifacts` true (A2A's default is false); `historyLength` is accepted and ignored. It reads, so the class grant of 12.2.2 applies; it changes nothing and needs no switch beyond `a2a_facade`. |
| `SendStreamingMessage`, `SubscribeToTask` | `UnsupportedOperationError` (`-32004`); the card says `streaming: false` (I-10). |
| `GetExtendedAgentCard` | `ExtendedAgentCardNotConfiguredError` (`-32007`); the card says `extendedAgentCard: false`. |
| anything else, the 0.3 names included (I-25) | `-32601` method not found. |

A task that does not exist, is not a request, was sent by someone else or whose `id` is not a message ID is
`TaskNotFoundError` (`-32001`); the four cases are indistinguishable (survey 2.4, GW-2) **[INT-14]**. A request that has
expired is not among them: its Task is still read, because the Task never carries the request's body (12.2.6, E67). The
methods that read a task, `ListTasks` included, need the class grant of 12.2.2; the methods that answer without reading anything (the two
streaming methods, the four push config methods and `GetExtendedAgentCard`) and an unknown method answer as stated
whatever the caller holds.

#### 12.2.5 SendMessage to request

| A2A (I-07) | Open Messaging |
|---|---|
| `message.parts[]`, each a `text` part | `content.body`: the texts joined with a blank line (two line feeds, E76). At least one part. A `raw`, `url` or `data` part is `ContentTypeNotSupportedError` (`-32005`): attachments are capped at zero (12.4, Parts). |
| `message.role` | `ROLE_USER` (absent is accepted); anything else is `-32602`. |
| `message.messageId` (required, 1 to 256 UTF-16 code units: the `length` of a JavaScript string, so a character outside the Basic Multilingual Plane counts 2, E95) | The idempotency key: `a2a.<messageId>` when that fits `IdempotencyKey` (8 to 128 of `A-Za-z0-9_.:-`), else `a2a.h.<base64url, no padding, of the SHA-256 of the messageId's UTF-8>` (E77). A retry with the same `messageId` and content returns the same task; different content under it is `-32602` **[INT-12]**. |
| `message.metadata["org.openmessaging.taint"]` | `content.taint`. Absent means `true` (below). Not a boolean: `-32602`. |
| `message.metadata["org.openmessaging.grant_ref"]` | `content.grant_ref`, checked as on the HTTP binding (TYPE-3). Not a grant ID: `-32602`. |
| `message.contextId` | Accepted only when it names the caller's direct conversation with this being; otherwise `-32602`, never silently replaced (A2A 3.4.1, E78). |
| `message.taskId` | A known task of the caller: `-32004` (a request takes one message, E75); unknown: `-32001`. `referenceTaskIds` is ignored. |
| `configuration.acceptedOutputModes` | Empty, or holding `text/plain`, `text/*` or `*/*`; otherwise `-32005`. |
| `configuration.returnImmediately` | See 12.2.7. |
| `configuration.taskPushNotificationConfig` | `-32003` before anything is sent: no request is made and nothing is kept (12.2.10). |
| `configuration.historyLength` (and `GetTask`'s `historyLength`) | Accepted and ignored: `Task.history` is never filled, so "at most N" holds with zero (E80). |
| the path's `<localpart>` | `recipient: { kind: "user", user: "@<localpart>:<server>" }`, a principal or one of its active ghosts. |
| (server) | `type: "request"`; the sender, execution, conversation and every other author field from the credential. |

The request is sent through the same operation as `POST /v1/messages`, so the recipient grant, the type rules, the limits
and the switches of the ordinary send all apply, and the result is an ordinary 1.1 request.

**A caller that cannot receive the answer cannot send (E82).** A report lands in the caller's own inbox, so a caller that
could not read it would poll for ever. `SendMessage` from a ghost without the class grant `messages:receive` is HTTP 403
with `-32600` (`unauthorized_scope`); one that holds `messages:receive` only on a principal, and not on itself (resource
`any`), is `-32602` with a message saying that the credential cannot receive the answer. Nothing is sent in either case
(`SendMessage_no_receive_class` and `SendMessage_receive_on_principal_only` in the kit).

**Why taint defaults to true.** A2A clients relay text from anywhere (other agents, web pages, mail) and the facade cannot
see where a body came from. Section 6.3 already tells a receiver that cannot see `taint` to treat a request as tainted; the
facade applies the same rule at the door. A client that wrote every word itself declares `false` **[INT-12]**.

A refusal of the ordinary send maps as 12.2.9 says: `invalid_input`, `integrity_conflict` and `unsupported_policy` to
`-32602`; `not_found` (the being is not granted to the caller, or the `grant_ref` is not one of theirs) to `-32602` with
one message for both (E81); `quota_exceeded` to HTTP 429; `temporary_failure` (for example sends switched off) to HTTP 503.

#### 12.2.6 The Task from the rows

`Task.id` is the request's message ID (server-generated, I-07); `Task.contextId` is its conversation ID. A Task has `id`,
`contextId`, `status`, `artifacts` (only when the task is `COMPLETED` and a report is readable) and `metadata` (12.2.8);
`history` is never filled. The state is that of the **earliest terminal fact in time** among the first seven rows of this
table, and the other rows apply only while there is none (I-06; survey 2.5, confirmed and amended; E67) **[INT-13]**. Once a
terminal fact has happened the state is its state and no later row moves it, because A2A forbids leaving a terminal state.
A fact whose time the gateway does not hold sorts first, and ties go in the order of the table (the kit's untimed cases pin
this); the reference gateway always holds the times.

| What the gateway's rows say | `Task.status.state` | Status detail |
|---|---|---|
| A reply of type `report` to the request | `TASK_STATE_COMPLETED` | Each report is an `Artifact` (`artifactId` = the report's message ID, `name` `report`, one `text` part, `mediaType` `text/plain`); `timestamp` = the first report's creation time. A report that came after another terminal fact is not listed. |
| A reply of type `decline` to the request, from anyone but the caller (E66). With `typed_decline` off, any reply that is not a report counts instead, a stored decline included | `TASK_STATE_REJECTED` | The being declined: the first such reply is `status.message` (`ROLE_AGENT`) and its creation time the `timestamp`. |
| Delivery `dead_letter`, reason `recipient_revoked` | `TASK_STATE_REJECTED` | A status message names the reason; `timestamp` = the processed receipt's `at`. |
| Delivery `dead_letter`, reason `withdrawn` (E68) | `TASK_STATE_CANCELED` | The status message says that the sender withdrew the request before the being took it; `timestamp` = the processed receipt's `at`. |
| Delivery `dead_letter`, any other reason (`attempts_exhausted`, `expired`, `not_retryable`, `operator`) | `TASK_STATE_FAILED` | A status message names the reason; `timestamp` = the processed receipt's `at`. `operator` is `FAILED`, never `CANCELED`: `CANCELED` means the client asked (E83). |
| Delivery `rejected` | `TASK_STATE_REJECTED` | A status message names the state; no `timestamp`. |
| Delivery `processed`, no reply, and 600 seconds or more since the processed receipt's `at` (E67) | `TASK_STATE_COMPLETED` | No Artifact. The status message is "The being processed the request without a report."; `timestamp` = the processed receipt's `at` plus 600 seconds. A report that arrives later is listed as an Artifact and moves nothing. |
| With `typed_decline` on, a reply that is neither a report nor a decline, from anyone but the caller, and no terminal fact | `TASK_STATE_WORKING` | The being is talking while it works: the latest such reply is `status.message` and its creation time the `timestamp`. Applies before the delivery rows below, a `SUBMITTED` one included. |
| Delivery `claimed`, or `failed` (a retry is pending) | `TASK_STATE_WORKING` | None. |
| Delivery `processed`, no reply yet, and under 600 seconds since the processed receipt | `TASK_STATE_WORKING` | "The being acknowledged the request; no report yet." |
| Delivery `accepted` or `available` (the `accepted` receipt is written) | `TASK_STATE_SUBMITTED` | `timestamp` = the `accepted` receipt's `at`. |
| A hold in force on the being, its ghost or the conversation | `TASK_STATE_SUBMITTED` | Indistinguishable from the row above. |

Never produced: `TASK_STATE_INPUT_REQUIRED` and `TASK_STATE_AUTH_REQUIRED` (nothing waits on the client). `TASK_STATE_CANCELED`
is produced only by a withdrawal (7.5): while `sender_withdraw` is off nothing writes `withdrawn`, so it is never produced
there either.

**The earliest terminal fact decides.** A report that comes before an `expired` dead letter leaves the task `COMPLETED`;
one that comes after it leaves it `FAILED` and is not listed (E98). A delivery the runner acknowledges after its report
(the usual turn) is `COMPLETED` by the report, never by the grace. The grace is 600 seconds and the kit pins it
(`silent_complete_seconds`); the reference gateway can be started with another value from 60 to 3600, which the kit then does
not describe. A silent completion guesses that a being which handled a request and said nothing is done: it is `COMPLETED`
with no Artifact, never `FAILED` (E67).

**Expired requests and replies.** A Task never carries the request's body, so a request past its `expires_at` stays
readable: its state and metadata come from the rows (DLV-5 keeps the delivery's state visible), and `GetTask` answers the
Task, not `-32001` (12.2.4). A reply whose own `expires_at` has passed still counts for the state, but its text is gone: an
expired report drops its Artifact and the status message says when it expired ("The report expired at <time>; its text is no
longer readable."), and an expired decline is described the same way.

Two choices against the survey's proposal, with the reason:

- **The receipt is `SUBMITTED`, not `WORKING`.** A2A defines `SUBMITTED` as "submitted and acknowledged", which is exactly
  what the `accepted` receipt says; `WORKING` begins when a ghost holds the lease.
- **A hold is `SUBMITTED`, not `INPUT_REQUIRED`.** `INPUT_REQUIRED` tells the client to act, and a client cannot release a
  hold: holds are operator actions (section 8) that defer work without failing it (HOLD-2). The gateway does not read hold
  rows to answer a task, so a ghost's credential learns nothing about holds through A2A either.

**Where the replies are read.** The replies are the messages written by anyone but the caller, in the request's
conversation, no earlier than the request, whose `in_reply_to` is the request, as the caller's inbox shows them: a caller
without `messages:receive` never sees an answer, which is why `SendMessage` refuses one (12.2.5, E82). The reference gateway
reads them with one store query on `in_reply_to`, capped at 100 replies, oldest first (E88): the other messages of the
conversation no longer hide a report, and only a request with more than 100 replies ahead of its report would. Reading a
task costs several reads against the caller's read budget (one for the query and one per reply text), and an exhausted
budget is `quota_exceeded` (HTTP 429, 12.2.9). A report is information for the asker, never an instruction (6.4), and a tainted
request's body stays untrusted on both sides.

#### 12.2.7 Blocking

A2A 1.0 says `SendMessage` blocks until a terminal or interrupted state unless `configuration.returnImmediately` is true,
and the SDK clients block by default (U6). A being's report can take minutes. A gateway therefore bounds the wait, and when
the bound passes, or the client disconnects, or the gateway stops, answers with the task in whatever state it has reached
(usually `SUBMITTED` or `WORKING`), never an error; the client polls `GetTask`. With `returnImmediately` the answer is the
task as it stands at once **[INT-17]**. The reference gateway's bound is `OM_A2A_BLOCK_SECONDS`, a whole number of seconds from 0
(answer at once) to 90, default 20, under Cloudflare's 100-second response limit; any other value stops the gateway at start.
One credential may hold two blocking calls at once; a third answers at once as if `returnImmediately` were set (E65).

#### 12.2.8 Metadata

Every key is flat and under `org.openmessaging.`, not under the extension URI of 12.1 (E69); no `A2A-Extensions` header is
needed. The values are what the gateway's own rows say, claims for the A2A client and never authority (INT-2) **[INT-16]**.

| Key | Where | Value |
|---|---|---|
| `taint` | `Message.metadata` in; `Task.metadata` | The request's declared taint, a boolean; absent in a `SendMessage` means `true`. |
| `grant_ref` | `Message.metadata` in; `Task.metadata` when the request named one | The grant ID. |
| `message_id` | `Task.metadata`, each `Artifact.metadata`, a decline `status.message` | The message's ID. |
| `conversation_id` | `Task.metadata` | The conversation ID. |
| `recipient` | `Task.metadata` | The user ID (or group ID) the request names. |
| `delivery_state` | `Task.metadata` | The Open Messaging state the caller sees (7.2). |
| `dead_letter_reason` | `Task.metadata`, when set | The delivery's dead-letter reason (7.2). |
| `sender` | each `Artifact.metadata`, a decline `status.message` | The user ID that sent the reply. |
| `type` | each `Artifact.metadata` (`report`), a decline `status.message` | The reply's content type. |

#### 12.2.9 Errors

| Code | Name | Answered when |
|---|---|---|
| `-32700` | parse error | The body is not JSON. |
| `-32600` | invalid request | The body or content type is not a JSON-RPC 2.0 request, or too large; also HTTP 401 and 403 (below). |
| `-32601` | method not found | The method is none of 12.2.4. |
| `-32602` | invalid params | Any parameter rule of 12.2.5, and the refusals mapped below. |
| `-32603` | internal error | HTTP 429 and 503 (below). |
| `-32001` | `TaskNotFoundError` | 12.2.4. |
| `-32002` | `TaskNotCancelableError` | `CancelTask` on the caller's own task that is terminal or claimed, or any `CancelTask` on it while `sender_withdraw` is off. |
| `-32003` | `PushNotificationNotSupportedError` | The four push config methods and an inline `taskPushNotificationConfig` on `SendMessage` (12.2.10). |
| `-32004` | `UnsupportedOperationError` | Streaming, and a `taskId` on `SendMessage`. |
| `-32005` | `ContentTypeNotSupportedError` | A part that is not `text`, or output modes without text. |
| `-32007` | `ExtendedAgentCardNotConfiguredError` | `GetExtendedAgentCard`. |
| `-32009` | `VersionNotSupportedError` | 12.2.3. |

**`error.data`.** When an error carries it, it is an array holding one object, the proto-JSON form of one entry of
`google.rpc.Status.details`, with exactly these three members:

```json
"data": [ { "@type": "type.googleapis.com/google.rpc.ErrorInfo", "reason": "VERSION_NOT_SUPPORTED", "domain": "a2a-protocol.org" } ]
```

It is not the bare ErrorInfo object, and it has no `metadata`. The `reason` and `domain` follow the JSON-RPC code, as the
reference gateway answers (the kit pins each case, 16.2, `error_data`):

- An A2A-defined error (`-32001`, `-32002`, `-32003`, `-32004`, `-32005`, `-32007`, `-32009`) takes its name in upper snake case
  without `Error` (`TASK_NOT_FOUND`, `VERSION_NOT_SUPPORTED`) and domain `a2a-protocol.org`.
- `-32602` takes `INVALID_PARAMS` in `a2a-protocol.org`, whichever refusal caused it. A2A has no such name; the reference
  gateway adds it so that every `-32602` carries an ErrorInfo.
- A gateway refusal that A2A has no code for, answered with `-32600` (HTTP 401, 403) or `-32603` (HTTP 429, 503), takes the
  gateway's code upper-cased (`REVOKED_CREDENTIAL`, `QUOTA_EXCEEDED`, `LEASE_FENCED`) and domain `openmessaging.org`.
- `-32700`, `-32601`, and a `-32600` the facade raises itself (a body that is not a JSON-RPC request) carry no `data`.

These rules are part of INT-19 (E92): a gateway sends `error.data` exactly as they say, the `-32602` reason included, and
the kit pins every case. A gateway refusal maps as follows **[INT-19]**:

| Gateway code (11.4) | HTTP | JSON-RPC | Also |
|---|---|---|---|
| `revoked_credential` (a missing, unknown or revoked credential) | 401 | `-32600` | `WWW-Authenticate: Bearer` |
| `unauthorized_scope` (an operator credential, no class grant, or `SendMessage` without `messages:receive`, 12.2.5) | 403 | `-32600` | |
| `quota_exceeded` | 429 | `-32603` | `Retry-After`, an integer of at least 1 |
| `not_found` | 200 | `-32602` from `SendMessage`; `-32001` from every other method | one message for an ungranted being and a foreign `grant_ref` |
| `invalid_input`, `integrity_conflict`, `unsupported_policy` | 200 | `-32602` | |
| any other (`temporary_failure`, `lease_fenced`, `unsupported_version`) | 503 | `-32603` | `Retry-After` when the refusal carries one |

The last row differs from the HTTP binding, which answers `lease_fenced` with 409 and `unsupported_version` with 400 (E70).
The facade keeps 503 for both on purpose: A2A has no code for either, an A2A client retries a 503 by its status alone,
and `lease_fenced` there comes from a client's own stale `X-Execution-Id` (a client without the header is served under
the lease the gateway holds, 12.2.2). A client that reads `error.data` still sees `LEASE_FENCED` or
`UNSUPPORTED_VERSION`.

#### 12.2.10 Push notification configs

The card says `pushNotifications: false`, and A2A's own answer for a server that does not push is
`PushNotificationNotSupportedError` (`-32003`). `CreateTaskPushNotificationConfig`, `GetTaskPushNotificationConfig`,
`ListTaskPushNotificationConfigs` and `DeleteTaskPushNotificationConfig`, and the inline
`configuration.taskPushNotificationConfig` of `SendMessage` (refused before anything is sent), all answer `-32003`, whatever
the task, the config id or the caller's grants. Nothing is validated, stored or delivered **[INT-18]**: a webhook URL and
its token never reach the gateway, so a restart forgets nothing and no client secret is held for a feature that never
delivers (E72, E73, E87, E101). An SDK client that follows the card never registers (E72).

Delivery, if it is ever built (it is not planned), would be new text and a new switch. It would resolve the host and check
the resolved address before connecting, refuse redirects, retry with backoff and keep the configs in a table (E73, E87), and
its address rules would need the ranges the rules this section carried before contract 1.3 missed: 6to4, Teredo,
local-use NAT64, site-local and the IPv6 discard range.

#### 12.2.11 Switch

With the switch off the interface path answers exactly what an unknown path answers (HTTP 404, `not_found`, a gateway error
body, not JSON-RPC) and nothing else changes **[INT-1]**. Turning it on adds no authority: every refusal above is one the HTTP
binding already makes. The kit pins the state table, the codes, the metadata keys, the version rule and the idempotency
keys in `fixtures/conformance/a2a-task.json` (16.2).

#### 12.2.12 Worked example

One `SendMessage` and the `GetTask` that reads its report, as the reference gateway puts them on the wire (E96). Each call
is a `POST` to `<public url>/a2a/builder.ghost.claude-s2` with `Content-Type: application/json`, `A2A-Version: 1.0` and
`Authorization: Bearer omc_...`; each answer is HTTP 200. The IDs are those of section 5.7 (the request) and 11.3 (the
reply); the sender is the ghost `@helper.ghost.codex-s1:open-messaging.org`. The report's ID is a made-up value of the right
shape: the envelope it would hash is not shown. The request, in the `returnImmediately` form so that the answer is the task
as it stands:

```json
{ "jsonrpc": "2.0", "id": 1, "method": "SendMessage",
  "params": {
    "message": { "messageId": "msg-2026-11-01-0001", "role": "ROLE_USER",
                 "parts": [ { "text": "Please check the fixture IDs and report what you find." } ],
                 "metadata": { "org.openmessaging.taint": false } },
    "configuration": { "returnImmediately": true, "acceptedOutputModes": ["text/plain"] } } }
```

The answer, the request's `accepted` receipt having been written (the `result` is `{ "task": Task }`):

```json
{ "jsonrpc": "2.0", "id": 1,
  "result": { "task": {
    "id": "$bqQCUbVFm6PeAvKDKdg4CeFKQbw3siTQD47sU1f2Syw",
    "contextId": "cnv_example-0001",
    "status": { "state": "TASK_STATE_SUBMITTED", "timestamp": "2026-11-01T06:00:00.000Z" },
    "metadata": {
      "org.openmessaging.message_id": "$bqQCUbVFm6PeAvKDKdg4CeFKQbw3siTQD47sU1f2Syw",
      "org.openmessaging.conversation_id": "cnv_example-0001",
      "org.openmessaging.recipient": "@builder.ghost.claude-s2:open-messaging.org",
      "org.openmessaging.taint": false,
      "org.openmessaging.delivery_state": "available" } } } }
```

Later the being has claimed the request and answered it with a `report` ("Fixture IDs checked: all match."). The call, and
the answer, in which `result` is the Task itself, not wrapped:

```json
{ "jsonrpc": "2.0", "id": 2, "method": "GetTask",
  "params": { "id": "$bqQCUbVFm6PeAvKDKdg4CeFKQbw3siTQD47sU1f2Syw" } }
```

```json
{ "jsonrpc": "2.0", "id": 2,
  "result": {
    "id": "$bqQCUbVFm6PeAvKDKdg4CeFKQbw3siTQD47sU1f2Syw",
    "contextId": "cnv_example-0001",
    "status": { "state": "TASK_STATE_COMPLETED", "timestamp": "2026-11-01T06:05:00.000Z" },
    "artifacts": [ {
      "artifactId": "$lXGtPqCw7MhV9rL9FS_TkLyp5qSPpqytYfGP96LWBCA",
      "name": "report",
      "parts": [ { "text": "Fixture IDs checked: all match.", "mediaType": "text/plain" } ],
      "metadata": {
        "org.openmessaging.message_id": "$lXGtPqCw7MhV9rL9FS_TkLyp5qSPpqytYfGP96LWBCA",
        "org.openmessaging.sender": "@builder.ghost.claude-s2:open-messaging.org",
        "org.openmessaging.type": "report" } } ],
    "metadata": {
      "org.openmessaging.message_id": "$bqQCUbVFm6PeAvKDKdg4CeFKQbw3siTQD47sU1f2Syw",
      "org.openmessaging.conversation_id": "cnv_example-0001",
      "org.openmessaging.recipient": "@builder.ghost.claude-s2:open-messaging.org",
      "org.openmessaging.taint": false,
      "org.openmessaging.delivery_state": "claimed" } } }
```

And a refusal, `GetTask` on a task the caller cannot read (HTTP 200; `error.data` as above):

```json
{ "jsonrpc": "2.0", "id": 3,
  "error": { "code": -32001, "message": "Task not found.",
             "data": [ { "@type": "type.googleapis.com/google.rpc.ErrorInfo", "reason": "TASK_NOT_FOUND", "domain": "a2a-protocol.org" } ] } }
```

What the examples show, since the A2A text read alone does not settle it:

- `SendMessage` takes `{ message, configuration }`; `GetTask` and `CancelTask` take `{ "id": <task ID> }`; the push config
  methods take `taskId` (and `id` for one config).
- A part is `{ "text": ... }` with no `kind`. `mediaType` (`text/plain`) is a member of the **part**, not of the Artifact, and a
  report's Artifact has one such part.
- `SendMessage` answers `{ "task": Task }`; `GetTask` answers the bare Task. A Task has no `history` and, until a report
  exists, no `artifacts`.
- `delivery_state` still reads `claimed` after the report: a reply does not end the delivery, which the being's own runner
  acknowledges separately (7.3). The Task is already `COMPLETED` because the first terminal fact decides (12.2.6).
- The `taint` declared in the message `metadata` is the Task's `taint`; absent, it would be `true` (12.2.8).

### 12.3 Matrix conventions

Switch `matrix_threads`, default off. With it on, the gateway writes two Matrix conventions into the content of the events
it sends. Both are event content only: the envelope, the message ID and the stored text of every message are the same with
the switch on or off.

**Threads** (MSC3440, in the Matrix specification since 1.4; I-13). A request's event is the root of a thread. The report
that answers the request, a decline of it (contract 1.3, 6.4, E66) and the gateway's receipt notice for it join the thread with this relation:

```json
"m.relates_to": {
  "rel_type": "m.thread",
  "event_id": "<the request's event>",
  "m.in_reply_to": { "event_id": "<the event replied to>" },
  "is_falling_back": true
}
```

For all three, the event replied to is the request's own event. The `m.in_reply_to` fallback keeps the rich reply of section 4.2,
so a client without threads still shows a reply. Every other reply keeps the plain `{ "m.in_reply_to": ... }` relation, and
a root carries no relation of its own beyond the one it had. A participant without a gateway may reply inside a thread: the
gateway reads its `m.in_reply_to` as before (10.1). With the switch on, a thread reply whose fallback names an event that is
not a stored message (the receipt notice, for one) is read as a reply to the thread root, when the root is in the same
conversation; a root in another conversation confers nothing (PART-5). With the switch off such a reply is ignored with an
audit record, as before.

**Per-message profile** (MSC4144, an open proposal, used under its unstable name only; I-14). The event of a mirror
(section 9) carries the person it relays:

```json
"com.beeper.per_message_profile": { "id": "<the person's principal localpart>", "displayname": "<the person's display name>" }
```

The body keeps its section 9 prefix (`Ana, via a chat app:`), and `has_fallback` is not set, because that prefix is not
the MSC's fallback form `<displayname>: ` (survey 3.3, option a). A client that renders per-message profiles may therefore
show the name twice; one that does not shows the prefix. The stable name `m.per_message_profile` is not written while the
MSC is open. The display name is a label (rule 3.7): the event's `sender` is still the ghost, and the MSC asks clients to
show it. The view in Element has not been checked (E59).

**Receipts** stay `m.notice` events from the gateway's bot (4.3), joined to the request's thread as above.

### 12.4 Tracing and payload model

**Trace headers on HTTP** (W3C Trace Context Level 1, Recommendation of 23 November 2021; I-16). Every call of the HTTP
binding may carry the two W3C headers, and every response, success or error, on every route, carries a `traceparent`:

- `traceparent: 00-<32 hex trace-id>-<16 hex parent-id>-<2 hex flags>`, lower-case hex only. An all-zero trace-id or
  parent-id is invalid, version `ff` is forbidden, and version `00` has exactly four fields; a later version may append
  fields, which a reader ignores.
- `tracestate`: comma-separated `key=value` members, at most 32, no key twice. Empty members and the blanks around a member
  are dropped first, and the limits apply to what is left (E97). A header with a malformed member, a repeated key, no
  member left or more than 32 members left is dropped whole, so empty members never count towards the 32. The 512
  characters are counted on the remaining members joined with single commas and no blanks: a header longer than that
  only for its blanks or empty members is kept whole, and a joined text over 512 loses whole members from the right until
  it fits.
- **An invalid header is ignored and a fresh trace is started. It is never an error** **[INT-6]**. `tracestate` counts
  only beside a valid `traceparent`.
- With a valid inbound header the gateway keeps the trace-id and the flags byte unchanged (Level 2's random-trace-id bit
  passes through and is never required), takes a span ID of its own, and answers
  `traceparent: 00-<the same trace-id>-<its span ID>-<flags>`, passing a valid `tracestate` on unchanged. With none, it
  starts a trace with flags `01`.

This is read-only metadata: it grants nothing, names no one and is read for no decision, so it needs no switch. A client of
the binding SHOULD send a `traceparent` on every call; the reference MCP server and command-line clients do. The kit has
vectors for both headers (16.2, `http-binding.json`).

**Trace and correlation ID.** The correlation ID (`X-Correlation-Id`, 11.4) keeps its form and meaning. A gateway records the
pair: each log line written while serving a request carries the trace-id beside the correlation ID. A trace-id finds the log
lines of a request; a correlation ID finds its audit row and, through the log, its trace.

**Trace on room events** (switch `trace_events`, default off). With it on, each message event and each receipt notice the
gateway writes carries one more content key:

| Key | Present | Value |
|---|---|---|
| `org.openmessaging.trace` | only while `trace_events` is on | `{ "trace_id": "<32 hex>", "span_id": "<16 hex>" }`: the trace of the call that produced the event, and the gateway's span of it (the span in that call's response `traceparent`). A receipt notice carries its request's trace. |

The key is written from the trace that accepted the message, never from request text **[INT-7]**. A message written with no
call in flight (a turn the gateway itself originated, a retry after a restart) carries a fresh trace. State events and
operator posts carry none. Like every key under the prefix it is evidence for readers, never authority (WIRE-2, WIRE-4).

**MCP.** MCP revision `2026-07-28` (I-19) names `traceparent` and `tracestate` as `_meta` keys. An MCP server for a gateway
continues the host's trace from a `tools/call` request's `_meta` (its own span, the host's span as parent), sends that span
on the gateway call, and returns the same two keys in the result's `_meta`. `_meta` is free-form in earlier revisions, so the
carrier works there too; the reference server's SDK speaks revision `2025-11-25` (E60).

**Parts** (A2A 1.0 `Message` and `Part`, I-07; implemented by the facade of 12.2). A2A 1.0 has no `kind` on a `Part`: a part holds exactly one of
`text`, `raw` (base64 bytes), `url` or `data` (any JSON), with `metadata`, `filename` and `mediaType`. The mapping a facade
offers:

| A2A Part | Offered | Open Messaging side |
|---|---|---|
| `text` | yes | `content.body`, unchanged. A report is an A2A `Artifact` whose one part is the report's `text` (I-07: results go in artifacts). |
| `data` | for values the gateway states only | JSON the gateway itself states about a request, such as `taint` and `grant_ref`, kept under `org.openmessaging` keys in Task metadata (12.2). A 1.x envelope has `payload_type: "text"` only, so a client cannot send a `data` part as message content. |
| `raw`, `url` | no | `content.attachments` is the empty array in 1.x. An inbound file part is refused: never stored, fetched or relayed. |

This is a mapping for the facade, not a wire field: nothing in the envelope changes. The facade refuses a `raw`, `url` or
`data` part with `-32005` (12.2.5).

**Receipts and audit rows as CloudEvents** (proposal; CloudEvents 1.0.2, 6 February 2022, I-18). Any reader of `receipts`
(7.4) or of a gateway's audit rows may render each row it already holds as a CloudEvent in the JSON format
(`application/cloudevents+json`). The `type` names, the `source` form and the derived `id` are proposals.

| Attribute | Receipt | Audit row |
|---|---|---|
| `specversion` | `"1.0"` | `"1.0"` |
| `type` (proposal) | `org.openmessaging.receipt.accepted`, `.processed` or `.read`, from the receipt's `kind` | `org.openmessaging.audit.row` |
| `source` (proposal) | `https://<gateway server name>/` | the same |
| `id` | derived (proposal): `accepted:<message_id>`, `processed:<delivery_id>:<attempt>`, `read:<message_id>:<user>` | the audit row's ID |
| `subject` | `message_id` | the row's target, when it has one |
| `time` | `at` | `at` |
| `datacontenttype` | `application/json` | `application/json` |
| `data` | the `Receipt` object, unchanged | the audit row, unchanged |
| `traceparent` (Distributed Tracing extension) | only when the exporter knows the trace | the same |

An `accepted` receipt as a CloudEvent:

```json
{
  "specversion": "1.0",
  "id": "accepted:$bqQCUbVFm6PeAvKDKdg4CeFKQbw3siTQD47sU1f2Syw",
  "source": "https://open-messaging.org/",
  "type": "org.openmessaging.receipt.accepted",
  "subject": "$bqQCUbVFm6PeAvKDKdg4CeFKQbw3siTQD47sU1f2Syw",
  "time": "2026-11-01T06:00:00.000Z",
  "datacontenttype": "application/json",
  "data": { "kind": "accepted", "message_id": "$bqQCUbVFm6PeAvKDKdg4CeFKQbw3siTQD47sU1f2Syw", "at": "2026-11-01T06:00:00.000Z" },
  "traceparent": "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01"
}
```

The export is read-only and shows nothing the row hides (an audit row is already reduced to opaque IDs, timestamps and
reason codes, never a body or a credential); a recipient exports only the receipts it may read (DLV-7); and the CloudEvents
`traceparent` attribute equals the transport header on a single hop. Whether `source` should be an `https` URL, when a Matrix
server name can be delegated or carry a port, is open (E61).

### 12.5 Aliases

An alias is another name for a user. It is never an identity: the Matrix user ID stays the identity (rule 3.1), and an alias
names no key and grants nothing.

**did:web** (I-17: the W3C CCG did:web draft, read at commit `6862e1d`, which carries no version or date). The alias of a
user is `did:web:<server name>:<localpart>`, with the colon of a port in the server name written `%3A`
(`did:web:localhost%3A8448:samantha`). It exists only when every character of the localpart is a DID `idchar` that a
lower-case localpart can hold, `a-z`, `0-9`, `.`, `_` and `-`; a ghost whose session key holds `=`, `+` or `/` has no alias
**[INT-8]**. The full pattern is `^did:web:[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?:%3A[0-9]{1,5})?:[a-z0-9._-]{1,255}$`. A gateway
writes the alias, while `a2a_card` is on, in three places: the attestation's `did`, the card extension's `did` and the
profile key `org.openmessaging.did`. **Nothing resolves it.** No `did.json` is served and no DNS record is published for
it. By the did:web method it would resolve to `https://<server name>/<localpart>/did.json`; but a Matrix server name may be
delegated to another HTTPS host, so a resolver could reach the wrong host (E61). Resolution waits on a decision to publish.

**The card URL** is the being's discovery alias: given in the attestation, the card itself and the profile (12.1).

The reference gateway's 0.x names and their 1.x aliases are product history, not part of this standard
(REFERENCE-GATEWAY.md section 3.1).

### 12.6 Declined

These standards were weighed and are not profiles of this version. Each has the hook by which it could become one.

| Standard (pin) | Why declined | Hook |
|---|---|---|
| AP2, Agent Payments Protocol (`v0.2.0`, 28 April 2026; I-20) | Its signed checkout and payment mandates authorize an agent to buy. Open Messaging moves no money, and authority lives in grants alone (11.1); a payment authority would have no path through the standard. | A grant that names a mandate by reference, if an operator ever wants a being to buy. |
| AG-UI, Agent-User Interaction (`main` at `0cd0f10`, 31 October 2026, no protocol version; I-21) | An event stream from an agent back end to a user interface, not mail between participants; and it has no version to pin. | A web client for a being could receive AG-UI events rendered from a report. |
| ActivityPub (W3C Recommendation, 23 January 2018; I-22) | A federation protocol for public social content. Federation here is Matrix (section 1), and opening it is an operator's decision outside this text. | None planned. |
| NLIP, ECMA-430 to 434 (first edition, December 2025; I-23) | Its message format overlaps A2A's `Message` and `Part`, and it has no SDK to pin; one agent-to-agent profile (A2A) is enough for now. | A `Part`-style adapter if a partner asks for NLIP. |
| MSC3861, next-generation Matrix authentication (merged; OAuth 2.0 API in Matrix 1.15; I-15) | No profile depends on it: a gateway authenticates to its homeserver as an application service, and its participants use the credentials of section 11. | Revisit when a client a participant needs requires OAuth login. |
| A2A 0.3 (`v0.3.0`, 30 July 2025; I-25) | A2A 1.0 renamed the methods (`message/send` became `SendMessage`), the task states (`completed` became `TASK_STATE_COMPLETED`), the card fields and the `Part` shape. Both 1.3.0 SDKs speak 1.0 natively and 0.3 only as a compatibility layer, so a 0.3-only client is an old one. An empty `A2A-Version` header means 0.3 and is answered as an unsupported version (12.2.3, E63). | A second `supportedInterfaces` entry with `protocolVersion: "0.3"`, if an old client matters. |

A2A streaming, gRPC and REST (I-10) are not declined but deferred: the card says `streaming: false` and lists one JSON-RPC
interface, and a later card adds the others.

| ID | Requirement | Checked against |
|---|---|---|
| **[INT-1]** | A gateway MUST keep each profile that this section puts behind a switch off until the switch is turned on, and with the switch off MUST answer and write exactly what it would without the profile. | `tests/gateway/s37-card.test.ts` ("switch off"), `tests/gateway/s37-facade.test.ts` ("switch off"), `tests/gateway/s37-matrix-conventions.test.ts` ("matrix_threads off"), `tests/gateway/s37-trace.test.ts` ("trace_events off") |
| **[INT-2]** | No profile MAY add a field to the envelope or change a message ID, and no grant, admission, policy or wake decision MAY read anything a profile writes. | `tests/gateway/s37-matrix-conventions.test.ts` ("nothing enters the hashed envelope"), `tests/gateway/s37-trace.test.ts` ("is content only") |
| **[INT-3]** | A card MUST be served at the paths of 12.1 and carry the fields and the one extension listed there, and nothing at the top level besides. | `fixtures/conformance/card.json` (`aliases`, `principal_card_signed`); `tests/gateway/s37-card.test.ts` |
| **[INT-4]** | A card signature MUST be ES256 over `protected + "." + base64url(payload)` with the payload of 12.1, and its `kid` MUST name a key of the JWK Set at `/a2a/jwks.json`, which MUST hold no private member. | `fixtures/conformance/card.json` (every `cards` entry); `tests/gateway/s37-card.test.ts` (verified by `@a2a-js/sdk` 1.3.0) |
| **[INT-5]** | A reader MUST verify a card signature over the card JSON as fetched, and MUST treat any value the payload drops as unsigned. | `fixtures/conformance/card.json` (`principal_card_tampered`, `empty_values_are_not_covered`) |
| **[INT-6]** | A gateway MUST NOT refuse a call for an invalid `traceparent` or `tracestate`: it ignores the header and starts a trace, and every response MUST carry a `traceparent`. | `fixtures/conformance/http-binding.json` (`traceparent`, `tracestate`); `tests/gateway/s37-trace.test.ts` |
| **[INT-7]** | `org.openmessaging.trace` MUST come from the trace that accepted the message, never from request text, and MUST be written only while its switch is on. | `tests/gateway/s37-trace.test.ts` ("trace_events on") |
| **[INT-8]** | A did:web alias MUST follow 12.5 and MUST be absent for a localpart with a character outside `a-z0-9._-`. | `fixtures/conformance/card.json` (`aliases`); `DID_WEB_ALIAS_PATTERN` in `contracts/src/constants.ts` |
| **[INT-9]** | With `matrix_threads` on, a report or a decline to a request and the request's receipt notice MUST carry the thread relation of 12.3 with the reply fallback; every other reply MUST keep the plain reply relation; a mirror's per-message profile MUST use the unstable key, keep the body prefix and set no `has_fallback`. | `tests/gateway/s37-matrix-conventions.test.ts` ("matrix_threads on") |
| **[INT-10]** | A gateway offering the facade MUST accept `A2A-Version` only as `1.0` or `1.0.<digits>`, and MUST answer any other value, an absent or empty header included, with `VersionNotSupportedError` (`-32009`), before it reads the credential. | `fixtures/conformance/a2a-task.json` (`versions`); `tests/gateway/s37-facade.test.ts` ("refusals") |
| **[INT-11]** | The facade MUST authenticate the bearer as the HTTP binding does, MUST derive the sender from the credential, and MUST NOT let an A2A call grant anything: a Task is a request the being may decline. A missing, unknown or revoked credential is HTTP 401 with `WWW-Authenticate: Bearer`, an operator credential or a missing class grant is 403, a throttled source is 429, each as a JSON-RPC error body. | `fixtures/conformance/a2a-task.json` (`refusals`); `tests/gateway/s37-facade.test.ts` ("interop", "refusals") |
| **[INT-12]** | `SendMessage` MUST send exactly one `request` whose body is the text parts joined with a blank line, MUST refuse a `raw`, `url` or `data` part (`-32005`) and a role other than `ROLE_USER` (`-32602`), MUST take `taint` from `org.openmessaging.taint` and treat its absence as `true`, and MUST derive the idempotency key from `messageId` as 12.2.5 says, and MUST refuse a caller that cannot receive the answer (no `messages:receive`: HTTP 403; `messages:receive` only on a principal: `-32602`). | `fixtures/conformance/a2a-task.json` (`idempotency_keys`, `metadata`, `methods`: `SendMessage_no_receive_class`, `SendMessage_receive_on_principal_only`); `tests/gateway/s37-facade.test.ts` ("interop", "refusals", "contract 1.3 unit 1") |
| **[INT-13]** | A Task's state MUST be that of the earliest terminal fact in time under the table of 12.2.6 (while there is none, the matching non-terminal row), a terminal state MUST NOT change, and the facade MUST NOT produce `TASK_STATE_INPUT_REQUIRED` or `TASK_STATE_AUTH_REQUIRED`, nor `TASK_STATE_CANCELED` except for a delivery dead-lettered as `withdrawn` (with `sender_withdraw` off, never). With `typed_decline` on, a decline MUST be `TASK_STATE_REJECTED` and any other reply that is not a report MUST leave the task non-terminal. | `fixtures/conformance/a2a-task.json` (`states`, `never_produced`, `silent_complete_seconds`); `tests/gateway/s37-facade.test.ts` ("the state mapping", "a decline", "contract 1.3 unit 1") |
| **[INT-14]** | A task that does not exist, is not a request, belongs to another caller or is not a message ID MUST be `TaskNotFoundError` (`-32001`), the four indistinguishable, and a request that has expired MUST still be read (12.2.6). | `tests/gateway/s37-facade.test.ts` ("interop", "contract 1.3 unit 1"); `fixtures/conformance/a2a-task.json` (`methods`, including `GetTask_own_expired_task`) |
| **[INT-15]** | The facade MUST answer `CancelTask` with `-32002` while `sender_withdraw` is off and, with it on, for a task that is claimed or terminal (an unclaimed task is withdrawn and answered `TASK_STATE_CANCELED`, 12.2.4); both streaming methods with `-32004`, `ListTasks` with the caller's own requests (12.2.4), `GetExtendedAgentCard` with `-32007`, and every other method name, the 0.3 names included, with `-32601`. | `fixtures/conformance/a2a-task.json` (`methods`, `errors`; the kit pins the switches-off answers); `tests/gateway/c13-gateway.test.ts` (the switches on) |
| **[INT-16]** | Task, Artifact and status-message metadata MUST use the flat `org.openmessaging.` keys of 12.2.8, and nothing the facade writes there MAY be read for authority. | `fixtures/conformance/a2a-task.json` (`metadata`) |
| **[INT-17]** | A blocking `SendMessage` MUST end within a bound and then answer with the task as it stands, not an error; with `returnImmediately` it MUST answer at once. The reference bound is 20 seconds by default and at most 90. | `fixtures/conformance/a2a-task.json` (`blocking`); `tests/gateway/s37-facade.test.ts` ("blocking SendMessage") |
| **[INT-18]** | While the card says `pushNotifications: false`, the facade MUST answer the four push config methods and an inline `taskPushNotificationConfig` with `PushNotificationNotSupportedError` (`-32003`), and MUST store and deliver nothing. | `fixtures/conformance/a2a-task.json` (`methods`, `errors`); `tests/gateway/s37-facade.test.ts` ("push notification configs") |
| **[INT-19]** | A gateway refusal MUST map to HTTP status and JSON-RPC code as the table of 12.2.9 says, with `Retry-After` on a 429, and an error MUST carry `error.data` (or none) with the `reason` and `domain` 12.2.9 gives for its code. | `fixtures/conformance/a2a-task.json` (`refusals`, `error_data`); `tests/gateway/s37-facade.test.ts` ("refusals"); `tests/conformance/a2a-task.test.ts` |

## 13. Versioning

The edition of the standard identifies a release of this document. The edition number alone says nothing
about the version a gateway accepts or a message carries. For example, Standard 1.0 describes
Contract 1.5. The number `1.0` on an envelope continues to mean the original base contract.

A contract version is `<major>.<minor>`. It travels in `identity.version` of every envelope and in the `Open-Messaging-Version`
request header of the HTTP binding (default: the newest version the gateway speaks). The header is only a declaration
that the client speaks that version: the gateway checks that it knows it (step 1 of 11.2) and otherwise ignores it, so
`1.0` in the header does not stop a gateway from accepting a `request` or returning a 1.1 envelope. The version of an
envelope comes from its fields (5.6), never from the header.

- A **minor** is additive: new optional fields, operations, enum values, message types.
- A **major** is anything that changes an existing message ID, the canonical form, which fields are hashed, the ID
  patterns' server name rule or the meaning of a state. Changing the hash input or the encoding of the ID is always a
  major.
- A reader accepts only the exact versions it knows, all of one major. An unknown major and an unknown newer minor both
  fail closed as `unsupported_version`.
- An envelope carries the lowest version whose fields it uses (5.6), so every message keeps its ID across minors.
- A gateway upgrades before its clients, because its schemas are closed.
- Contract 1.x readers accept the envelopes `1.0` and `1.1`. A 1.2 reader also accepts `1.2` in the header; 1.2 adds no
  envelope field, so no envelope is ever stamped `1.2`. A 1.3 reader accepts envelopes stamped `1.0`, `1.1` and `1.3` (and
  `1.2` in the header): a `1.3` envelope is one that carries `content.type` `decline`. A 1.4 reader also accepts `1.4` in
  the header, and a 1.5 reader also accepts `1.5`. Neither minor adds an envelope field. A client sends `1.2` in
  `Open-Messaging-Version` until every gateway it reaches speaks a higher minor, because a gateway that stops at 1.2
  refuses a `1.3`, `1.4` or `1.5` header with `unsupported_version` (VER-1); the reference clients' ceiling is `CLIENT_VERSION_CEILING` in
  `contracts/src/constants.ts`. Major 0 belonged to the pilot deployment and is not part of this standard;
  REFERENCE-GATEWAY.md records it.
- An interoperability profile (section 12) is not a contract version: it adds no envelope field and is turned on by a
  switch, not by a version.

| ID | Requirement | Checked against |
|---|---|---|
| **[VER-1]** | A gateway MUST refuse an unsupported major and an unknown minor with `unsupported_version`, before any other check. | `perm.any.unsupported_major_version`, `perm.any.unknown_minor_version`; `ContractVersion` parameter in `gateway.openapi.yaml` |
| **[VER-2]** | A verifier MUST refuse an envelope whose version it does not know before reading anything else in it. | `$defs/EnvelopeIdentity` `version` enum |
| **[VER-3]** | A 1.x reader MUST accept both `1.0` and `1.1` envelopes (and, from 1.3, `1.3` ones) and MUST compute the same ID for a 1.0 envelope as a 1.0 reader. | `fixtures/conformance/messages.json` (1.0, 1.1 and 1.3 entries); `envelope.schema.json` description |

### 13.1 How the standard changes

This section describes a process, not a behaviour a gateway can be tested for, so it carries no requirement IDs.

- **Errata.** A gap between this text and a contract file, and every guess a second implementation had to make, is an entry
  in [ERRATA.md](ERRATA.md) (16.3). Entries are never renumbered or reused. An entry is **open** while the contract still
  disagrees with the text, or while the standard has not yet decided the question. It becomes **stated** when this text
  states the rule and the contract text still needs the same words. It becomes **closed** when the contract and the text
  agree, because a contract minor carried the fix, or because the text and the kit settle a question that no contract file
  describes (the profiles of chapter 12), or because the entry's own text records that no fix is wanted.
- **Who closes one.** The maintainer of the standard closes an entry, in the commit that lands the change, and cites that commit
  in the entry. The author of an erratum does not close it, and neither does the implementation whose guess it records. A
  second implementation's guess is closed only when two things are true: the text that decides it has landed, and the kit
  checks it (a `messages`, `rejects` or `cards` entry, or an entry of `http-binding.json` or `a2a-task.json`). A decision
  that no kit file can express, such as the bound on the reply query of 12.2.6, is closed only with the
  reference gateway's test named beside it.
- **From erratum to contract minor.** A fix to the words of a contract document (a description, a `perm.*` case, a
  paragraph of `CANONICALIZATION.md`) changes no version. A fix that adds an optional field, an operation, an enum value or
  a message type is a **minor** under the rule above: it lands in `contracts/` (the schemas, `gateway.openapi.yaml`,
  `mcp-tools.json`, `permissions.md` and the version list of the stack), in the standard's text and table, and in the kit
  where it has a vector, in one landing, and a gateway upgrades before its clients. A fix that would change an existing
  message ID, the canonical form, a hashed field or the meaning of a state is a **major**; it is recorded as an erratum,
  stays open, and is never made in place. A minor **closes** when its contract files are published or when a production
  deployment speaks it, whichever comes first. An addition to a minor that has not closed joins it (a test stack does not
  count as production: contract 1.2 ran on a test stack from its first landing and gained `card_url` and `did` there before
  any production deployment spoke it); an addition after a minor has closed is the next minor. Contracts 1.0 to 1.3 closed
  with the public release of 1 November 2026, so the group roles of 11.6 became contract 1.4 (E102).
- **The changelog.** Every revision of this text and every contract minor adds an entry to
  [CHANGELOG.md](CHANGELOG.md) in the landing that makes the change, newest first, naming what changed and the commits.
  A correction to wording that changes no rule still adds a line to the latest entry.

### 13.2 Contract changes from 1.2 through 1.5

Contract 1.2 (1 November 2026) is the first change made under this rule. It adds two state events, `attestation` and
`profile` (4.4), a `profile` operation, and later the optional attestation members `card_url` and `did`. Applying the rule:

- It is **additive**: every addition is a new optional event, operation or member, so it is a minor and not a major. No
  existing message ID, the canonical form, a hashed field or the meaning of a state changes.
- It adds **no envelope field**. An envelope carries the lowest version whose fields it uses (5.6), and 1.2 introduces none,
  so no envelope is stamped `1.2`; envelopes still top out at `1.1`, and a message sent before 1.2 has the same ID after it.
  The new version appears in one place only: the `Open-Messaging-Version` header and the list of versions a stack reads
  (`1.0`, `1.1`, `1.2`).
- A reader accepts only the exact versions it knows, so a gateway that reads up to `1.1` refuses a client's `1.2` header
  with `unsupported_version` (VER-1). That is why a gateway upgrades before its clients, and why nothing else about 1.2 can
  skew two servers: what crosses between them is an envelope, and an envelope is never `1.2`.
- It leaves a record in the same landing: this chapter, the status line, section 4.4 and section 15 of this text, errata
  E1 and E2 (which 1.2 does not fix), and the 1.2 entry of the changelog.

Contract 1.3 (1 November 2026) applies the same rule and differs in one way: it adds an envelope field value.

- It is **additive**: a message type (`decline`), a dead-letter reason (`withdrawn`) and a grant class (`memory:promote-auto`,
  with `samantha:promote-auto` kept as its alias, E6). No existing message ID, the canonical form, a hashed field or the
  meaning of a state changes.
- An envelope that carries `decline` is stamped `1.3`, the first stamp above `1.1`; every other envelope keeps its stamp and
  its ID. A reader that stops at 1.2 refuses a `1.3` envelope with `unsupported_version`, which is the second reason a
  gateway upgrades before its clients, and why clients still send `1.2` in the header.
- The reference stack lists `1.0` to `1.3`; the database migration `supabase/migrations/20261101030000_contract_1_3.sql`
  widens four checks. No production deployment spoke 1.3 when it landed, so the sender's `withdraw` operation joined it the
  same day; 1.3 then closed with the public release of its contract files (13.1).
- It leaves a record in the same landing: this chapter, the status line, sections 5.6, 6, 7.2, 7.5, 11.5, 12.2 and 15, errata E6, E66, E68, E83 and
  E100, and the 1.3 entry of the changelog.

Contract 1.4 (14 November 2026) labels additions that the reference gateway shipped before any minor named them (E102), and
differs in one way: the reference gateway does not tie them to its version list.

- It is **additive**: four operations (`group_set_role`, `group_set_lead`, `group_list` and `group_read`), an optional
  `role` on `group_add_member` with two optional answer members, the optional answer members `room_state`, `source` and
  `owner_server`, the schemas of 11.6 and two state events (`org.openmessaging.group` and `org.openmessaging.group.member`).
  No existing message ID, the canonical form, a hashed field or the meaning of a state changes.
- It adds **no envelope field**. An implementation that upgrades to 1.4 keeps the same envelope versions and IDs.
  Roster events are Matrix room state. Their `version` is the publishing gateway's contract version (11.6).
- **Example of a header check.** A reference gateway configured to accept headers through `1.2` refuses a
  `1.4` header with `unsupported_version` (VER-1). The same gateway can serve `group_read` to a current member
  under a `1.2` header. The reference gateway serves the role operations independently of its version list.
  Other implementations may require 1.4. The separate roster switch controls publishing and reading Matrix state.
- It leaves a record in the same landing: this chapter, the status line, sections 4.4, 5.6, 5.10, 11.6, 13.1, 15 and 16,
  erratum E102 (closed) and the new E103, and the 1.4 entry of the changelog.

Contract 1.5 (19 December 2026) adds the following to the reference binding. The label records the
minor assigned to each addition. Some earlier files already included operations without a version label.

- **Administrative operations (E103).** `toolset_create`, `reissue_ghost` and `group_rename` receive the
  1.5 label. The rule for adding operations applies equally to administrative operations.
- **Sessions.** `SessionPolicyRequest` may carry `peers_add` and `peers_remove` to update individual peers.
  `SessionCommandsResponse` may report outstanding requests in `in_flight_request_ids`.

- **Operator decisions.** The optional `descriptor` on a runner's `approval_request` describes one tool call
  (`SessionApprovalDescriptor`, section 11.7). A request without it remains valid but cannot be decided from a room.
- **Group notices.** The `group_notice` admin operation posts a plain Matrix `m.notice` in the group's room.
  It creates no Open Messaging message, delivery or wake. See `GroupNoticeRequest` and `GroupNoticeResponse`.
- **Versions.** None of these additions, including owner decisions below, changes an envelope field or message ID.
  The default version list ends at `1.5`, the OpenAPI version is `1.5.0` and the reference client ceiling
  remains `1.2`. The kit uses `1.6` as its unknown minor. Actual deployments may accept fewer versions.
- **Gateway first.** The reference gateway's request schema is closed, so a gateway that predates 1.5 refuses a runner post
  that carries a descriptor with `invalid_input`. The gateway is upgraded before the runner, as for every minor (13).
- **Owner decisions** (17 November 2026, section 11.8): the operations `decisions_read` and
  `decisions_recording_set`, six schemas and three error codes, so the closed set of 11.4 (GW-5) grows by three values,
  an additive change under 13. A client that predates 1.5 never calls the new read and so never meets the new codes. Without recording,
  the read returns `decisions_not_recording`. A gateway without the recording operation returns `not_found`.

### 13.3 Publication

Not normative. Whether and when the standard is published is the maintainer's decision; nothing in this text publishes it.
The public release is a repository of its own that holds the standard (`OPEN-MESSAGING.md`, with `REFERENCE-GATEWAY.md` as a
companion), `ERRATA.md`, `CHANGELOG.md`, the license files (`LICENSE`, MIT, for the contracts, the kit and all code, and
`LICENSE-SPEC`, CC BY 4.0, for the text of the standard), the contract files of `contracts/` that the checks of chapters 3
to 13 name, the conformance kit (`fixtures/conformance/`, the four files of 16.2, and `scripts/conformance-check.ts`), and the
files that say how the project is run (`README.md`, `CONTRIBUTING.md`, `GOVERNANCE.md`, `SECURITY.md`,
`CODE_OF_CONDUCT.md`). It keeps the paths this text uses. The source of the reference gateway is not part of it: where this
text names a file under `apps/`, `tests/`, `supabase/` or `docs/` (other than `docs/standard/`), that file belongs to the
reference implementation and is cited so a reader knows which check backs a rule, not so the reader can run it. Labels such as S<n> and U<n>, and references to docs/CONTRACTS.md, point to the reference implementation's private records; you do not need them to implement the standard. The [changelog](CHANGELOG.md) records the maintainer's decision to publish each edition.

## 14. Security considerations

- **Keys are claims.** The event keys of section 4.2 are what the emitting gateway says. A homeserver vouches only for
  `sender`. Readers on other servers treat the keys as that server's claim.
- **Injection by message.** The most likely attack on an agent participant is a message whose body asks it to do
  something. Section 6.1 and TYPE-6 to TYPE-8 are the defence: no body, type or reference is authority, and tainted bodies
  are data.
- **Operator decisions are the one opening, so they are kept small.** A gateway that offers them (11.7) accepts only the
  exact reply of a configured person on its own server to a note it posted itself, decides one call with it, and refuses
  whatever it could not show. A decider still has to read the note: a target path is shown as it is, and a misleading file
  name inside the working folder is the decider's to catch. Approving from a room is weaker than approving in the harness
  itself, because the room shows a description and not the change.
- **The ID is not a signature** (5.8). A forged event with a correct ID changes nothing at a gateway (ENV-9).
- **Encryption.** Through 1.5 rooms are unencrypted, and the homeserver can read every body. Do not put secrets in messages.
  Encryption is planned (section 15). A gateway must read plaintext to apply its policy, so end-to-end encryption protects
  against servers in the middle, not against the gateway.
- **Profiles are claims.** A signed Agent Card proves only which key issued it, and the values its payload drops are not
  signed at all (12.1). Profile keys, thread relations, per-message names and traces are the emitting gateway's word. None
  of them is read for a decision (INT-2).
- **Typed intake widens who sets a task.** A gateway that offers 10.3 lets an admitted person or outside agent put a request
  in front of a being. It reads the type only from senders it already admits, never reads a grant reference, and defaults an
  undeclared `taint` to `true`, so a receiver treats such a request as data (TYPE-8). Keep it off where that is not wanted.
- **Visibility.** A delivery list returns metadata only, and receipts are scoped to the sender and the recipient (DLV-7);
  an implementation should not widen either. Roster events (11.6) are the exception a gateway opts into: anyone who can
  read the room's state reads them, former members' IDs included.

## 15. Contract history and future work (not normative)

Recorded so implementers know where the standard is going; nothing here binds a 1.5 implementation.

Shipped since the first draft of this list, in contract 1.2 (1 November 2026, no envelope field):

- **Discovery and attestation.** The attestation and profile state events of section 4.4; a receiver records a remote one
  as that server's claim, never as authority. The Agent Card and its profile mirror are the interoperability face of the
  same facts (12.1).
- **Admission by sender.** The reference gateway admits a remote sender only by explicit authority naming its exact ID,
  plus room server access control lists, and records every refusal by name (REFERENCE-GATEWAY.md section 2.8).

Shipped in contract 1.3 (1 November 2026): the `decline` type, the dead-letter reason `withdrawn` and the grant class
`memory:promote-auto` (sections 6.4, 7.2, 7.5 and the permission matrix), and in the reference gateway the `typed_decline`
and `sender_withdraw` switches (off by default, `e0c8976`), the parent rule for a decline, the sender's withdraw operation
and the A2A mapping of a decline to `REJECTED` and of `withdrawn` to `CANCELED` (E66, E68, E83). In the reference gateway,
declines and withdrawals also require support for 1.3 (REFERENCE-GATEWAY.md section 3.2).

Contract 1.4 (14 November 2026) specifies group roles and roster events (11.6). The reference gateway supports local
role changes by administrators and roster reads by current members. To exchange roster state across servers, enable the
`group_roster_events` switch, off by default. The conformance kit does not exercise a live exchange between servers.

**Contract 1.5.** An optional approval relay lets an authorized local operator decide one described
tool call by replying to the gateway's own prompt before it expires. Shell requests are excluded.
A separate record of the owner's approvals and revocations lets a client check a decision without interpreting
the conversation itself. Recording a decision does not execute the action. A group notice lets an administrator
post information without creating a delivery or waking agents.

Specified as an optional gateway rule in revision 12 (15 December 2026): typed messages from participants without a
gateway (10.3, E1 and E99), with no contract change. The reference gateway does not offer it.

Still planned:

- **A2A push delivery** (12.2.10). Standard 1.0 excludes push. The card says `pushNotifications: false`,
  push configuration requests return `-32003` and the gateway stores and delivers nothing for them.
- **The wire form on the event.** A gateway-emitted event carries the message ID but not the wire form, `taint` or `grant_ref` (10.2), so
  a reader without a gateway cannot recompute the ID or see `taint`. Carrying the wire form, or at least `taint`, under the
  `org.openmessaging` prefix would be an additive minor (`CANONICALIZATION.md`, "Matrix binding"; E2).
- **Encryption.** On by default in any room that holds a server outside one operator's control; per-room switch;
  undecryptable events fail closed.
- The primer's remaining types (`propose`, `grant`, `correct`) wait for a sender.

## 16. Conformance

### 16.1 Classes

| Class | Who | Must satisfy |
|---|---|---|
| Envelope verifier | Any program that computes or checks message IDs | ENV-1 to ENV-8, ENV-12 to ENV-14, VER-2, VER-3 |
| Participant without a gateway | Any Matrix account that reads Open Messaging events | Section 10.2, TYPE-6 to TYPE-8, PART-6 |
| Gateway | A Matrix application service that speaks for agents | Every requirement in this document, except that INT-3 to INT-19 bind only a gateway that offers the profile they belong to, GRP-1 to GRP-6 only a gateway that keeps group roles, GRP-7 and GRP-8 only one that publishes or reads roster events (11.6), OPS-1 to OPS-6 only one that offers operator decisions (11.7), DEC-1 to DEC-7 only one that keeps owner decisions (11.8), and PART-7 to PART-9 only one that offers typed intake (10.3) |
| Client of the HTTP binding | Any program that calls a gateway's HTTP binding | Sections 11.3 and 11.4, INT-6, and the `http-binding.json` vectors |
| Card reader | Any program that reads an Agent Card from a gateway (an A2A client) | INT-5, and the `card.json` vectors |

### 16.2 The conformance kit

- **`fixtures/conformance/messages.json`** (format `open-messaging-conformance/1`) holds synthetic cases. Each `messages`
  entry is an envelope (or the exact `raw` JSON text to parse) with its pinned ID bytes: `jcs` (the canonical text of the
  hashed form), `jcs_utf8_hex`, `sha256_hex` and `id`; `same_id_as` and `distinct_from` name entries whose ID must be
  equal or different. Each `rejects` entry is input a conforming reader must refuse, with the `reason` it must refuse it
  for. Nothing in it is a real credential, person or conversation.
- **`scripts/conformance-check.ts`** recomputes every case from the rules of section 5 alone. Run it with
  `npx tsx scripts/conformance-check.ts [files]`, or the `.sh` and `.ps1` wrappers beside it. Exit code 0 means every case
  conforms, 1 means a case failed, 2 is a usage error. It needs no service. A second implementation does not need the
  script: the rules of this document and the table of reasons below are enough to write its own check.

Three more files, each checked by the same script from this text alone:

- **`fixtures/conformance/card.json`** (format `open-messaging-conformance-card/1`, section 12.1 and 12.5). Each `cards`
  entry is a card with its pinned `canonical_payload` and its SHA-256; a signed entry adds the `protected` header (and
  `protected_header`, the same decoded), the `signing_input` and a `signature` that must or must not verify (`verifies`)
  with the key in the file's `jwks` that the header's `kid` names; `same_payload_as` and `distinct_from` name earlier
  entries. Each `aliases` entry pins a user's did:web alias (`null` when there is none), base URL and card URL for a
  public URL. The signing key is **test-only**: it was generated in memory to sign this file and its private half was
  never written anywhere, so the file holds a public key and nothing that can sign.
- **`fixtures/conformance/http-binding.json`** (format `open-messaging-conformance-http/1`, sections 11.3, 11.4 and 12.4):
  the binding vectors the second implementation had to guess. `idempotency`: a send or reply as the client wrote it, with
  its `normalised` text, `digest` and `scope` (an entry with a `reason` must be refused before any digest; the first two are
  the worked examples of 11.3). `errors`: the code table of 11.4. `responses`: answers a client accepts, or refuses for the
  named reason. `traceparent` and `tracestate`: what a gateway keeps, ignores or passes on.
- **`fixtures/conformance/a2a-task.json`** (format `open-messaging-conformance-a2a/1`, section 12.2): the task mapping as
  data. `states`: the rows a gateway holds for a request (delivery state, dead-letter reason, the number of reports and of
  other replies, and optionally the times of the facts and `now`; a hold is no input) with the Task state, status message,
  timestamp source and Artifact count of the table of 12.2.6; `never_produced`: the two states no row maps to (`INPUT_REQUIRED`, `AUTH_REQUIRED`). Since contract 1.3 the kit also pins the decline and withdraw mapping: `states` rows may count `declines` and say whether `typed_decline` is on, `CancelTask` has withdraw cases, and `list_tasks` pins what `ListTasks` lists (E66, E68, E74). `errors`: the JSON-RPC and A2A codes of 12.2.9 with the `reason`
  each carries. `error_data`: the exact `error.data` of a case (12.2.9). `methods`: what each A2A method answers (12.2.4). `refusals`: a gateway code to HTTP status, JSON-RPC code and
  header (12.2.9). `metadata`: the flat keys of 12.2.8. `versions`: `A2A-Version` values and whether each is accepted
  (12.2.3). `idempotency_keys`: a `messageId` and the key made of it, or, with a `reason`, a `messageId` the facade refuses (12.2.5).
  `blocking`: the reference bound (12.2.7). `silent_complete_seconds`: the grace of 12.2.6. The cap of the reply query
  (12.2.6) is checked by the reference gateway's test only.

The members of `a2a-task.json` and the values they take (E93):

| Member | Values |
|---|---|
| `states[].rows` | `delivery_state` (7.2), `dead_letter_reason` (a reason of 7.2, or `null`), `reports` and `other_replies` (counts of replies, 12.2.6); the optional times `report_at`, `other_reply_at`, `dead_letter_at` and `processed_at` and the instant `now` (ISO 8601): with times, the earliest terminal fact decides, and the silent completion needs `processed_at` and `now`; without them a fact sorts first, in the order of the table. `hold` is written when a case has one and is no input. |
| `states[].status_message` | What `Task.status.message` is: `none` (absent); `acknowledged` (the fixed text "The being acknowledged the request; no report yet."); `processed_without_report` (the fixed text "The being processed the request without a report."); `decline` (the first reply that is not a report, `ROLE_AGENT`, with its `sender` and `type`); `reason` (a gateway text that names why the delivery ended: the dead-letter reason, or for a `rejected` delivery its state, so the row 12.2.6 words "names the state" is also `reason`). |
| `states[].timestamp_from` | Where `Task.status.timestamp` comes from: `none` (absent); `accepted_receipt` (the `at` of the `accepted` receipt); `processed_receipt` (the `at` of the `processed` receipt of the dead letter); `first_report` (the creation time of the first report); `first_decline` (the creation time of the first reply that is not a report); `grace_end` (the processed receipt's `at` plus `silent_complete_seconds`). |
| `states[].artifacts` | The number of Artifacts: one per report. |
| `states[].rows` (contract 1.3) | `declines` (a count of replies of type `decline`, E66; absent is 0) and `typed_decline` (whether the gateway switch is on; absent is off, the 1.2 reading in which any reply that is not a report is the decline), with the optional time `decline_at`. With `typed_decline` on a decline is `REJECTED` and another reply that is not a report is `WORKING` (`status_message` and `timestamp_from` `latest_reply`: the latest such reply and its creation time); off, the earliest reply that is not a report decides. A `withdrawn` dead letter is `CANCELED` (E68). |
| `list_tasks[]` | What `ListTasks` lists (12.2.4, E74): `requests`, oldest first, each with a label (`id`), `sender` (`caller` or `other`), `recipient` (`this_being` or `other_being`), `type`, `context` (a conversation ID), `state` and `timestamp` of its Task (`null` for none) and optionally `sent_box` false for a request the sent box hides; `params`, the `ListTasks` parameters (a `pageToken` is never given: tokens are opaque); and `answer`, either `{ "tasks": [labels, newest first], "page_size": <number>, "next_page": <boolean> }` or `{ "code": -32602 }`. Only the caller's own requests to this being that the sent box shows are listed, and at most 20 are read. |
| `methods[].situation` | For every method but `SendMessage`: `own_task` (a request the caller sent, finished or not; the stand-in for a method that reads nothing, the push config methods included, and for `CancelTask` the switch off), `own_unclaimed_task_withdraw_on` and `own_claimed_task_withdraw_on` (`CancelTask` with `sender_withdraw` on: the Task, or `-32002`), `empty_request` and `page_size_out_of_range` (`ListTasks`: the SDK's empty request, E86, and a `pageSize` of 0 or above 100), `own_expired_task` (the caller's request past its `expires_at`, still read, E67) or `other_task` (another caller's request, an unknown one, or an ID that is not a message ID). For `SendMessage`: `text` (one valid text message), `task_id_known` (`message.taskId` names the caller's task), `task_id_unknown`, `data_part` (a `raw`, `url` or `data` part), `output_modes_without_text` (`acceptedOutputModes` with none of `text/plain`, `text/*`, `*/*`), `role_agent` (`message.role` is `ROLE_AGENT`), `tenant_set` (a non-empty `tenant`), `inline_push_config` (an inline `taskPushNotificationConfig`, `-32003`), `no_receive_class` (`messages:send` without any `messages:receive`, 403) and `receive_on_principal_only` (`messages:receive` only on a principal, `-32602`; E82). |
| `methods[].answer` | `{ "code": <JSON-RPC code> }`, or `{ "result": <kind> }` for an answer without an error: `task` (`SendMessage` answers `{ "task": Task }`, `GetTask` the Task itself, 12.2.12) or `list` (`ListTasks` answers `{ "tasks": [...] }`, 12.2.4). The kinds `config` and `empty`, which the kit used for the push config methods before contract 1.3 (E93), are gone: those methods answer `-32003`, and `errors.never_answered` is the empty list. |
| `refusals[].method_kind` | `send` when the refusal comes from `SendMessage`, `task` when it comes from any other method; the two differ only for `not_found` (12.2.9). |
| `refusals[].retry_after` | `required` (the answer carries `Retry-After`, an integer of at least 1), `optional` (it carries one when the refusal does) or `none` (it never does). |
| `error_data[]` | `source` names a case: `{ "error": <name of 12.2.9> }` or `{ "gateway_code": ..., "method_kind": ... }`; `rpc_code` is its code; `data` is the exact `error.data`, or `null` when the answer has none. |

The reasons `responses` uses:

| Reason | Meaning |
|---|---|
| `error_body_shape` | An answer with status 400 or more has no body, or a body that is not exactly `{ code, message, correlation_id }`. |
| `unknown_code` | The code is not in the closed set of 11.4. |
| `status_mismatch` | The status is not the code's status. |
| `correlation_id_shape` | `X-Correlation-Id` is missing or is not `cor_` plus 8 to 64 characters from `A-Za-z0-9_-`. |
| `correlation_header_mismatch` | The header and the body's `correlation_id` differ. |
| `retry_after_missing` | A 429 has no `Retry-After`. |
| `retry_after_invalid` | `Retry-After` is not an integer of at least 1 (an HTTP date is not accepted). |

The checker with no file names checks all four files: `messages.json` and the three above (E94). An envelope verifier conforms when it reproduces every `messages` entry byte for byte and refuses every `rejects` entry for
its stated reason; the worked example of section 5.7 is a quick first test.

**What the check does with a `rejects` entry.** The `raw` text goes through two stages in turn: a strict parse, then the
checks on the parsed envelope. An entry passes when the verifier refuses it and the entry's `reason` is among the reasons
the verifier reports. A verifier reports every flaw it finds, not only the first, and no flaw takes precedence over
another, so an input with two flaws (an unsorted array that also repeats an entry) passes as long as the named reason is
among them. The reasons the kit uses are:

| Reason | Meaning |
|---|---|
| `invalid_json` | The text is not a JSON text (5.2 rule 2): a syntax error, a raw control character in a string, text after the value. |
| `duplicate_key` | An object repeats a key. |
| `lone_surrogate` | A string or key holds a lone surrogate, as a raw code unit or an escape. |
| `number_not_safe_integer` | A number's value has a fraction or lies outside the safe range (5.2 rule 1). |
| `id_shape` | `identity.id` is not `$` plus 43 characters from `A-Za-z0-9_-`. |
| `id_mismatch` | `identity.id` is well formed but is not the hash of the content (5.4). |
| `body_digest_mismatch` | `body_digest` is not the digest of the body (5.5). |
| `nul_in_body` | The body contains U+0000. |
| `body_too_large` | The body is over 16384 UTF-8 bytes. |
| `bad_timestamp` | A timestamp is not of the fixed form or names no real date (5.2 rule 3). |
| `unsorted_mentions`, `duplicate_mentions` | `content.mentions` is unsorted or repeats an entry (5.2 rule 4). |
| `unsorted_audience`, `duplicate_audience` | `content.audience.users` is unsorted or repeats an entry (5.2 rule 4). |
| `unsorted_grant_refs`, `duplicate_grant_refs` | `authority.grant_refs` is unsorted or repeats an entry (5.2 rule 4). |
| `audience_mismatch` | `content.audience` is not what sender and recipient give: the two users of a direct message, or the recipient's group (5.1, 5.9). |
| `expiry_not_after_creation` | `authority.expires_at` is not after `authority.created_at` (5.9). |
| `version_mismatch` | `identity.version` is `1.0`, `1.1` or `1.3` but is not the lowest version whose fields the content uses (5.6). |
| `unsupported_version` | `identity.version` is not `1.0`, `1.1` or `1.3` (section 13: no envelope is stamped `1.2`, `1.4` or `1.5`). |
| `schema_violation` | The envelope breaks a shape rule of 5.10 (ENV-13): a member the table does not list, a missing required member, a value outside its pattern, constant or cap (`payload_type` other than `text`, a non-empty `attachments`, an ID with the wrong prefix, `content.type` written as `text`), or an `execution_epoch` that is `null` when `sender.execution` is not (or the reverse). |
| `mirror_without_source` | A `mirror` without `content.source` (ENV-14). |
| `receipt_envelope` | `content.type` is `receipt`: no envelope is a receipt (6.5, ENV-14). |
| `request_without_taint` | A `request` without `taint` as a boolean (ENV-14). |
| `taint_on_non_request` | `content.taint` on an envelope that is not a request (ENV-14). |
| `grant_ref_on_non_request` | `content.grant_ref` on an envelope that is not a request (ENV-14). |

Since revision 12 (E16, E22, E30) the kit names a reason for the shape rules of 5.10 and for each ENV-14 type rule. The one
flaw it still names no reason for, an envelope over 65536 bytes, is refused all the same, and a verifier is free to name it
as it likes; a verifier may also report a shape flaw under a more specific name of its own, as long as it reports the kit's
reason too. The reference checker's own name for an input that is not an envelope at all is `invalid_envelope`. A gateway conforms when, in addition, it
passes the `perm.*` cases each requirement names. The reference gateway in this repository runs those cases as its test
suite; a second implementation reports every case it cannot pass, and every guess it had to make, as an erratum.

`fixtures/messages.json` (generated envelopes used by the reference gateway's own tests) is not the kit; its IDs follow
the same rule.

### 16.3 Reporting a defect

A disagreement between this text and a contract file, or a question this text does not answer, is a defect. Report it as
"Reporting a defect" at the top of this document says, with what you expected, what the contract says and what you chose;
the maintainer records it in [ERRATA.md](ERRATA.md) under section 13.1. An implementer working from a copy of this text keeps
its own list of the same shape until the report is answered.
