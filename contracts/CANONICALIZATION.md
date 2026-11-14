# Canonicalisation and the message ID (contract 0.1 to 1.3)

This file is the rule. `src/canonical.ts` is its reference implementation, and `test/message-id.test.ts` checks the implementation against an independent one and against pinned values. Any slice that computes or verifies a message ID must produce identical output on `fixtures/messages.json`.

## The rule in one paragraph

The message ID is `$` followed by the base64url encoding (RFC 4648 section 5, no padding) of the SHA-256 digest of the UTF-8 bytes of the RFC 8785 (JSON Canonicalization Scheme) serialisation of the accepted envelope **with two things removed: `identity.id` and the whole `provenance` group**. The result is always `$` plus 43 characters from `A-Za-z0-9_-`.

## Steps

1. Take the accepted envelope (the object described by `envelope.schema.json`, after the gateway has set every server-derived field).
2. Delete `identity.id`. The ID cannot be part of its own hash input.
3. Delete the `provenance` group. It is server-stamped after acceptance (acceptance time, credential binding, transport attempt, Matrix event ID) and the Matrix event ID depends on the event content, so it cannot be inside the hashed form.
4. Serialise the remainder with RFC 8785: object members sorted by UTF-16 code units of the key, no insignificant whitespace, ECMAScript string escaping, ECMAScript number formatting.
5. Encode to UTF-8, hash with SHA-256, base64url without padding, prefix `$`.

## What may appear in a hashed envelope

- Strings, booleans, `null`, arrays and objects.
- Numbers only with an integer value inside the IEEE-754 safe range (`-(2^53-1)` to `2^53-1`). A number is judged by its value, not by how it is written: `1.0` and `1e3` are the integers 1 and 1000, are accepted, and hash as `1` and `1000`, exactly like the plain spelling. A value with a fraction (`1.5`) or outside the safe range is refused. So an implementation formats numbers from their value and never copies the input text, and a stored canonical text that spells a number any other way fails the stored-form check below. The contract has no floating point value in the envelope.
- No lone surrogates in any string or key (JCS forbids them).
- No duplicate object keys. A parser at the trust boundary must reject duplicates rather than keep the last one.
- Timestamps use exactly one form, `YYYY-MM-DDTHH:mm:ss.sssZ` (UTC, three fractional digits), so equal instants have equal strings.
- Arrays whose order is not semantic are sorted by the server before hashing, ascending by UTF-16 code unit: `content.audience.users`, `content.mentions` and `authority.grant_refs`. A verifier rejects an envelope in which any of the three is unsorted or repeats an entry, even when its ID was computed over that order, because another implementation building the same message would compute a different ID. Duplicates are invalid, never silently removed; an array that is both unsorted and repeats an entry may be reported for either flaw. Arrays whose order is semantic (none so far) keep their order.
- Since contract 0.2, `content.type` (`note` or `mirror` only: `text` is the absence of the field) and `content.source` (`{ interface, conversation, turn, at }`) may appear. An envelope that uses neither is stamped `identity.version` `0.1` and hashes exactly as before; one that uses either is stamped `0.2`. The version is a function of the fields (`envelopeVersionFor`), so a re-stamped envelope is corrupt and no 0.1 ID ever moves.
- Contract 1.0 (S27): the same rules over envelopes that name the stack's server (`open-messaging.org` by default). A 0.x envelope is `unsupported_version` on a 1.x stack, and the 0.x stack keeps its 0.1 and 0.2 IDs unchanged (frozen fixtures under `fixtures/v0/`). Under 1.0 alone every envelope was stamped `1.0`. The worked example below is the 1.0 fixture.
- Contract 1.1 (S26): `content.type` gains `request`, `report` and `receipt`, and `content.grant_ref` and `content.taint` may appear (a request carries `taint`; only a request carries `taint` or `grant_ref`; no stored envelope is a `receipt`). An envelope carries the lowest version whose fields it uses: on a 1.x stack it is stamped `1.1` exactly when it carries `content.type` `request`, `report` or `receipt`, or `grant_ref`, or `taint`, and `1.0` otherwise (`note`, `mirror`, `source`, `mentions` and `mention_room` included), so every 1.0 envelope keeps its 1.0 ID. Contract 1.2 adds no envelope field, so no envelope is ever stamped `1.2`.
- Contract 1.3 (E66): `content.type` gains `decline`, a reply to a request that carries neither `taint` nor `grant_ref`. An envelope that carries it is stamped `1.3`; every other envelope keeps the stamp and the ID it had, so a 1.3 reader accepts `1.0`, `1.1` and `1.3` envelopes and a 1.2 reader refuses a `1.3` one as `unsupported_version`. Standard section 5.6 states the same rule.

## Content digest

`content.body_digest` is `sha256:` plus base64url of the SHA-256 of the UTF-8 bytes of `content.body` exactly as received. There is no Unicode normalisation and no newline rewriting: two strings that render alike but differ in code points are different content and get different IDs. NUL (U+0000) is not allowed in a body. The body limit is 16 KiB measured in UTF-8 bytes (`LIMITS.bodyMaxBytes`); the schema `maxLength` is only a coarse character bound, so the byte check is mandatory and lives in `checkRequestLimits`. The whole envelope is limited to 64 KiB, measured on its JCS form.

## Integrity properties that follow

- **Same author and ID, different content is structurally impossible.** The ID is a function of the content, so a different body, recipient, sender, timestamp, grant reference, epoch or idempotency key yields a different ID. A stored envelope whose recomputed ID differs from `identity.id`, or whose `body_digest` does not match its body, is corrupt; `verifyEnvelope` reports it.
- **Provenance can change without changing the ID.** The Matrix event ID is bound after the ID exists. It is set once; setting it to a different value later is `integrity_conflict`.
- **The ID is not a signature, and it is not authority.** It proves content integrity only, not authorship and not that the gateway accepted anything. Any Matrix room member can post an event carrying a forged message ID, or a forged wire form under the reserved `org.open_messaging.envelope` key, with a perfectly correct ID, because the ID is a public function of public content. The gateway's own row (written in the acceptance transaction) is the authority: a message exists if and only if the gateway stored it. Authorship is the server-stamped `provenance.credential_binding` for a ghost and the homeserver-stamped `event.sender` for a Matrix event; both are internal and not portable.

## Stored form

The accepted envelope is stored as its exact JCS text: a `canonical_json` column holding the JCS serialisation of the wire form (identity including `identity.id`, content, authority), with the provenance fields in their own columns because the Matrix event ID is bound after acceptance. `canonicalEnvelopeText(envelope)` produces the text and `verifyStoredEnvelope(canonical_json, provenance)` checks it on every read: the version first, then that the text equals its own JCS form, then the schema and `verifyEnvelope`. The hashed form is the stored text minus `identity.id`.

Never rebuild the hashed form from columns. A rebuilt `created_at` with different sub-second precision, a different key order or a different number rendering changes the bytes, so every rebuilt ID would differ from the stored one and `verifyEnvelope` would fail on a healthy row. If a row fails verification it is corrupt: report it, never repair it.

## Idempotency digest (separate from the ID)

Request idempotency is scoped by `(caller, operation, idempotency key)`, serialised as the JCS form of the array `[user, operation, key]`. The caller is the author user for a ghost operation and the admin principal for an admin operation. It is bound to the **normalised payload digest**: `sha256:` plus base64url of the SHA-256 of the JCS form of the normalised payload.

One generic rule covers every operation that takes an `idempotency_key` (send, reply, submit_candidate, enroll_ghost, grant, group_create, promote):

```
normalised = { operation, ...path parameters (OpenAPI names), ...documented defaults, ...request body minus idempotency_key }
digest     = "sha256:" + base64url( SHA-256( JCS(normalised) ) )
```

- `send`: `{ operation: "send", recipient, payload_type, body, attachments, expires_in_seconds }` plus, each only when the request carries it, `type` and `source` (0.2), `mentions` and `mention_room` (S23; `mentions` sorted first) and `grant_ref` and `taint` (1.1)
- `reply`: `{ operation: "reply", message_id, payload_type, body, attachments, expires_in_seconds }` (`message_id` is the parent, a path parameter) plus the same optional members as `send` when sent, and `run_id`, `generation` and `delivery_id` when sent
- `submit_candidate`: `{ operation, kind, content, source }`; an omitted `source` is filled as four nulls
- `enroll_ghost`: `{ operation, principal, harness, machine, label, scopes }`; `scopes` is sorted ascending first; since 0.2 `presence` when sent
- `grant`: `{ operation, subject, grant, resource, expires_at, limits }` or, for a bundle, `{ operation, subject, bundle, expires_at }`; an omitted `expires_at` (and `limits`) is `null`
- `group_create`: `{ operation, name }`
- `group_rename`: `{ operation, group_id, name }` (`group_id` is a path parameter)
- `promote`: `{ operation, candidate_id, note? }`

Defaults are filled in before hashing, so writing a default out and omitting it normalise to the same object; only fields that have a documented default are filled. Contract 0.2 adds the mirror-image rule for fields whose default is the absence of the field: `type: "text"` (send, reply) and `presence: "matrix"` (enroll_ghost) are **dropped** before hashing (`DEFAULT_VALUED_FIELDS`), so every digest recorded under 0.1 stays valid and a 0.2 client that writes the default out replays the 0.1 request instead of conflicting with it. `source` enters the digest only when sent. Path parameters are part of the object, so one key reused against a different parent message, candidate or group is a conflict, never a replay. The idempotency key itself is not part of the digest; it names the scope. `normaliseRequest` and `requestDigest` in `src/envelope.ts` implement the rule. The first request with a scope records its digest; a later request with the same scope and the same digest returns the original result (`replayed: true`, same ID), after reauthorisation (see `docs/CONTRACTS.md`, "Order of checks"); the same scope with a different digest is `integrity_conflict`. The execution is deliberately not part of the scope: a retry from a new execution of the same ghost is a replay, not a duplicate. Matrix's own transaction ID is per device and does not compare bodies (spike findings, side test 1); this contract is wider on purpose.

The inputs for `send` and `reply`, one by one (standard section 11.3 says the same):

- **`operation`** is the operation ID, `"send"` or `"reply"`. The scope is the JCS text of the array `[user, operation, key]`, where `user` is the authenticated author.
- **Request body** is every member the client sent except `idempotency_key`, `recipient` included on a send. A member the client did not send is absent, except the defaults.
- **Defaults** are the same for send and reply: `payload_type: "text"`, `attachments: []` and `expires_in_seconds: 86400`, a reply included.
- **`mention_room: false`** is not a request: it is `invalid_input` at the schema step, so it never reaches the digest.

Standard section 11.3 gives two worked digests (a request and its report) computed with `requestDigest`, and `fixtures/conformance/http-binding.json` pins them with twelve more digests and one refusal.

## Matrix binding

The gateway sends one Matrix event per accepted message, as the sender's Matrix user: type `m.room.message`, `msgtype` `m.text`, `body` equal to `content.body` (so any client shows the text), and keys under the stack's event-key namespace (`org.openmessaging` on a 1.x stack): `msg_id` (the message ID), `being`, `ghost` and `type` always (a `text` message writes `type` out as `"text"`), `execution` and `revision` when set, `source` when the envelope has one, plus `m.relates_to` and `m.mentions` (standard sections 4.1 and 4.2 list them). The gateway then stores `provenance.matrix_event_id` and `provenance.matrix_room_id` against the message. Rooms are unencrypted, so the gateway can read content for policy. The ID rule does not depend on the event shape.

The event does **not** carry the wire form, `taint` or `grant_ref` (R-37 stopped writing the wire form). A reader without a gateway therefore cannot recompute `identity.id` from the event, and treats every request as tainted and every `grant_ref` as unknown (standard section 10.2); a gateway's fetch operation returns the wire form (`message.envelope`), from which anyone can recompute the ID. Putting the wire form, or at least `taint`, on the event would be an additive minor; contract 1.2 does not do it, and standard section 15 lists it as planned.

The key `org.open_messaging.envelope` (with an underscore, outside the namespace) is reserved: an early draft of this section carried the wire form there, and no 1.x gateway writes it. On an event the gateway did not emit (anything whose `event.sender` is not the gateway's own virtual user for that message), the gateway **ignores and audits** that key and every key under the namespace: the author is the homeserver-stamped `event.sender`, the body is the `body` key, the idempotency key is `matrix:` plus the event ID without its leading `$`, and the gateway computes the ID itself. A forged envelope with a matching ID therefore changes nothing. Edits (`m.replace`) are new messages that reference the original; redactions mark the stored message redacted and keep the row; encrypted events are rejected and audited (`docs/CONTRACTS.md`, "Appservice intake").

## Worked example

The first `messages` entry of the conformance kit, `fixtures/conformance/messages.json` (`text_minimal`). Its hashed form, serialised with JCS (one line, 895 bytes of UTF-8; the hashed form omits `identity.id` and `provenance`):

```
{"authority":{"created_at":"2026-10-31T12:00:00.000Z","execution_epoch":1,"expires_at":"2026-11-01T12:00:00.000Z","grant_refs":["grt_conformance-0001"],"policy_decision_id":"pol_conformance-0001"},"content":{"attachments":[],"audience":{"kind":"direct","users":["@samantha.ghost.claude-laptop1:open-messaging.org","@samantha.ghost.codex-laptop1:open-messaging.org"]},"body":"Conformance 1: hello from one ghost to another.","body_digest":"sha256:gsA7TqObWfASRUd1BTxs6iq2MyD0hV9O44JVlCpUyPU","payload_type":"text"},"identity":{"conversation_id":"cnv_conformance-0001","idempotency_key":"conformance-key-0001","in_reply_to":null,"recipient":{"kind":"user","user":"@samantha.ghost.codex-laptop1:open-messaging.org"},"sender":{"execution":"exe_conformance-0001","principal":"@samantha:open-messaging.org","user":"@samantha.ghost.claude-laptop1:open-messaging.org"},"type":"message","version":"1.0"}}
```

SHA-256 of those bytes, base64url, prefixed with `$`:

```
$kmRWop3prMk1mSzIsdD_nGiTloCbXUpb03RK1ip61VE
```

## S23 A1: mentions and wake

Optional `content.mentions` is a set of at most 32 unique full Matrix IDs. Requests may use any order; acceptance and
send/reply idempotency normalization sort it ascending by UTF-16 code unit. Duplicates are invalid, never silently
deduplicated. Stored-envelope verification rejects unsorted or duplicate mentions even when the ID was recomputed.
Optional `content.mention_room` is literal `true`; omit it when absent (`false` is invalid). Both fields enter the
hashed envelope and send/reply normalized payload only when supplied. An explicit empty mentions array remains present.
An envelope using either field is version `0.2`; when both are absent the S18 type/source version rule is unchanged,
and legacy message IDs and request digests are unchanged. Mention membership is checked at acceptance by the gateway.

`wake` is delivery metadata, outside immutable envelope content and the ID. A later wake policy update cannot change
a previously accepted delivery decision. S18 note/mirror type and source semantics remain unchanged.

## Changing the rule

Any change to which fields are hashed, the serialisation, the digest or the encoding changes every ID. It is a major version change (`docs/CONTRACTS.md`, "Version rule"), never a minor one.
