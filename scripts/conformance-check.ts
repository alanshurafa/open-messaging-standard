#!/usr/bin/env -S npx tsx
// Open Messaging conformance checker (S36).
//
// Recomputes the message ID of every envelope in a fixture file from the rule in contracts/CANONICALIZATION.md and nothing
// else. It imports nothing from contracts/src, the gateway or any package of this repository: only Node's built-ins. It is the
// proof that the written rule is enough to build an interoperable implementation, and a starting point for one in another
// language. If this file and the gateway ever disagree, the rule (and then the fixtures) decide which one is wrong.
//
//   npx tsx scripts/conformance-check.ts [fixtures.json ...]     check files (default: the whole kit in fixtures/conformance:
//                                                                messages.json, card.json, http-binding.json, a2a-task.json)
//   npx tsx scripts/conformance-check.ts --id envelope.json      print the message ID of one envelope (or wire form) file
//   add --verbose to list every case, not only the failures
//
// Exit code 0: every case conforms. 1: at least one does not. 2: bad usage or an unreadable file.
//
// The rule, as implemented below (CANONICALIZATION.md, "The rule in one paragraph" and "What may appear in a hashed envelope"):
//   hashed form = the envelope without `identity.id` and without the whole `provenance` group
//   serialisation = RFC 8785 (JCS): members sorted by UTF-16 code units, no whitespace, ECMAScript string escaping,
//                   ECMAScript number formatting (only safe integers may appear)
//   id = "$" + base64url(SHA-256(UTF-8(serialisation))) without padding
// plus the integrity checks the document states: body_digest, body limits, the single timestamp form, sorted unique mentions,
// no duplicate keys, no lone surrogates, safe integers only; and, for major 1 (standard 5.10 and 6.6, E16, E22, E30), the shape
// rules (closed objects, required members, patterns and caps: `schema_violation`) and the content-level type rules of ENV-14.
//
// Two more kit files, checked from the standard's text in the same way (S37 unit 6):
//   card.json          (format open-messaging-conformance-card/1, standard 12.1 and 12.5): each card's canonical payload (the card
//                      without signatures, `required: false` dropped, empty values removed, RFC 8785), the JWS signing input, an
//                      ES256 signature checked with the public key the file carries (no private key exists), and the did:web and
//                      card URL of a user.
//   http-binding.json  (format open-messaging-conformance-http/1, standard 11.3, 11.4, 12.4): idempotency digests, the error
//                      table, error answers a client must accept or refuse, and traceparent / tracestate handling.
//   a2a-task.json      (format open-messaging-conformance-a2a/1, standard 12.2): the A2A task mapping as data: the state table
//                      (the gateway's rows to TASK_STATE_*), the JSON-RPC and A2A error codes, what each method answers, the
//                      gateway-refusal mapping, the exact error.data of an error, the metadata keys, the A2A-Version rule, the
//                      idempotency key of a messageId (and the length that refuses one), the blocking bound, the
//                      silent-completion grace and what ListTasks lists (contract 1.3, E74).

import { createHash, createPublicKey, verify, type JsonWebKey } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// ---------------------------------------------------------------------------------------------
// Strict JSON parsing: what a parser at the trust boundary must do (no duplicate keys, no lone surrogates)
// ---------------------------------------------------------------------------------------------

/** A failure with a stable machine-readable reason, the same names the fixtures use in their reject cases. */
export class ConformanceError extends Error {
  readonly reason: string;
  constructor(reason: string, message: string) {
    super(message);
    this.name = 'ConformanceError';
    this.reason = reason;
  }
}

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

const MAX_DEPTH = 64;

/** True when no code unit of `text` is a surrogate without its partner. */
export function isWellFormed(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff) {
      const next = text.charCodeAt(i + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return false;
      i++;
    } else if (c >= 0xdc00 && c <= 0xdfff) {
      return false;
    }
  }
  return true;
}

/** JSON.parse with the three refusals the rule requires: duplicate keys, lone surrogates, numbers that are not safe integers. */
export function parseStrict(text: string): Json {
  let i = 0;
  const n = text.length;
  const fail = (reason: string, what: string): never => {
    throw new ConformanceError(reason, `${what} at offset ${i}`);
  };
  const skipSpace = (): void => {
    while (i < n) {
      const c = text.charCodeAt(i);
      if (c === 0x20 || c === 0x09 || c === 0x0a || c === 0x0d) i++;
      else break;
    }
  };
  const parseString = (): string => {
    i++; // opening quote
    let out = '';
    for (;;) {
      if (i >= n) return fail('invalid_json', 'unterminated string');
      const c = text.charCodeAt(i);
      if (c === 0x22) {
        i++;
        break;
      }
      if (c < 0x20) return fail('invalid_json', 'control character inside a string');
      if (c !== 0x5c) {
        out += text[i];
        i++;
        continue;
      }
      i++;
      const e = text[i];
      i++;
      switch (e) {
        case '"': out += '"'; break;
        case '\\': out += '\\'; break;
        case '/': out += '/'; break;
        case 'b': out += '\b'; break;
        case 'f': out += '\f'; break;
        case 'n': out += '\n'; break;
        case 'r': out += '\r'; break;
        case 't': out += '\t'; break;
        case 'u': {
          const hex = text.slice(i, i + 4);
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) return fail('invalid_json', 'bad \\u escape');
          out += String.fromCharCode(parseInt(hex, 16));
          i += 4;
          break;
        }
        default:
          return fail('invalid_json', 'bad escape');
      }
    }
    // Surrogates arrive as escapes or as raw code units; either way a lone one is refused, because JCS cannot serialise it.
    if (!isWellFormed(out)) throw new ConformanceError('lone_surrogate', `string contains a lone surrogate (ending at offset ${i})`);
    return out;
  };
  const parseValue = (depth: number): Json => {
    if (depth > MAX_DEPTH) return fail('invalid_json', 'nesting too deep');
    skipSpace();
    const c = text[i];
    if (c === '{') {
      i++;
      const obj: { [key: string]: Json } = Object.create(null) as { [key: string]: Json };
      skipSpace();
      if (text[i] === '}') {
        i++;
        return obj;
      }
      for (;;) {
        skipSpace();
        if (text[i] !== '"') return fail('invalid_json', 'expected a member name');
        const key = parseString();
        if (Object.hasOwn(obj, key)) throw new ConformanceError('duplicate_key', `duplicate object key ${JSON.stringify(key)} at offset ${i}`);
        skipSpace();
        if (text[i] !== ':') return fail('invalid_json', 'expected ":"');
        i++;
        obj[key] = parseValue(depth + 1);
        skipSpace();
        if (text[i] === ',') {
          i++;
          continue;
        }
        if (text[i] === '}') {
          i++;
          return obj;
        }
        return fail('invalid_json', 'expected "," or "}"');
      }
    }
    if (c === '[') {
      i++;
      const arr: Json[] = [];
      skipSpace();
      if (text[i] === ']') {
        i++;
        return arr;
      }
      for (;;) {
        arr.push(parseValue(depth + 1));
        skipSpace();
        if (text[i] === ',') {
          i++;
          continue;
        }
        if (text[i] === ']') {
          i++;
          return arr;
        }
        return fail('invalid_json', 'expected "," or "]"');
      }
    }
    if (c === '"') return parseString();
    if (text.startsWith('true', i)) { i += 4; return true; }
    if (text.startsWith('false', i)) { i += 5; return false; }
    if (text.startsWith('null', i)) { i += 4; return null; }
    const m = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(text.slice(i, i + 400));
    if (!m) return fail('invalid_json', 'unexpected character');
    i += m[0].length;
    const value = Number(m[0]);
    // "Numbers only as integers inside the IEEE-754 safe range". JCS formats numbers by value, so 1.0 is the number 1.
    if (!Number.isSafeInteger(value)) throw new ConformanceError('number_not_safe_integer', `number ${m[0]} is not an integer in the safe range`);
    return value === 0 ? 0 : value; // -0 is the number 0 (JCS prints "0")
  };
  const value = parseValue(0);
  skipSpace();
  if (i < n) fail('invalid_json', 'unexpected text after the value');
  return value;
}

// ---------------------------------------------------------------------------------------------
// RFC 8785 serialisation (restricted to what an envelope may hold)
// ---------------------------------------------------------------------------------------------

/** ECMAScript JSON string quoting as RFC 8785 section 3.2.2.2 requires: only the listed escapes, lower-case \u00xx for other controls. */
export function quoteString(text: string): string {
  if (!isWellFormed(text)) throw new ConformanceError('lone_surrogate', 'string contains a lone surrogate');
  let out = '"';
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c === 0x22) out += '\\"';
    else if (c === 0x5c) out += '\\\\';
    else if (c === 0x08) out += '\\b';
    else if (c === 0x09) out += '\\t';
    else if (c === 0x0a) out += '\\n';
    else if (c === 0x0c) out += '\\f';
    else if (c === 0x0d) out += '\\r';
    else if (c < 0x20) out += `\\u${c.toString(16).padStart(4, '0')}`;
    else out += text[i];
  }
  return `${out}"`;
}

/** Order of two member names: by UTF-16 code units (JavaScript's `<` on strings compares exactly that). */
export function compareUtf16(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** RFC 8785 text of a value. Throws ConformanceError for anything JCS cannot carry under the rule. */
export function jcs(value: Json): string {
  if (value === null) return 'null';
  if (value === true) return 'true';
  if (value === false) return 'false';
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value)) throw new ConformanceError('number_not_safe_integer', `number ${String(value)} is not an integer in the safe range`);
    return value === 0 ? '0' : String(value); // integers print without exponent below 1e21, so ECMAScript formatting is plain digits
  }
  if (typeof value === 'string') return quoteString(value);
  if (Array.isArray(value)) return `[${value.map(jcs).join(',')}]`;
  const keys = Object.keys(value).sort(compareUtf16);
  return `{${keys.map((k) => `${quoteString(k)}:${jcs(value[k] as Json)}`).join(',')}}`;
}

// ---------------------------------------------------------------------------------------------
// The message ID
// ---------------------------------------------------------------------------------------------

type Obj = { [key: string]: Json };

const isObject = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

export function sha256(data: Buffer): Buffer {
  return createHash('sha256').update(data).digest();
}

/** RFC 4648 section 5 base64url, no padding. */
export function base64url(data: Buffer): string {
  return data.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Step 2 and 3 of the rule: delete `identity.id` and the whole `provenance` group. The input is not modified. */
export function hashedForm(envelope: Json): Obj {
  if (!isObject(envelope)) throw new ConformanceError('invalid_envelope', 'an envelope is a JSON object');
  const identity = envelope.identity;
  if (!isObject(identity)) throw new ConformanceError('invalid_envelope', 'envelope.identity is missing');
  const out: Obj = Object.create(null) as Obj;
  for (const [key, value] of Object.entries(envelope)) {
    if (key === 'provenance') continue;
    if (key === 'identity') {
      const copy: Obj = Object.create(null) as Obj;
      for (const [k, v] of Object.entries(identity)) if (k !== 'id') copy[k] = v;
      out[key] = copy;
    } else {
      out[key] = value;
    }
  }
  return out;
}

export interface IdTrace {
  /** The JCS text of the hashed form. */
  jcs: string;
  /** Its UTF-8 bytes. */
  bytes: Buffer;
  /** SHA-256 of those bytes, lower-case hex. */
  sha256Hex: string;
  /** `$` plus base64url of the digest. */
  id: string;
}

export function traceMessageId(envelope: Json): IdTrace {
  const text = jcs(hashedForm(envelope));
  const bytes = Buffer.from(text, 'utf8');
  const digest = sha256(bytes);
  return { jcs: text, bytes, sha256Hex: digest.toString('hex'), id: `$${base64url(digest)}` };
}

export function computeMessageId(envelope: Json): string {
  return traceMessageId(envelope).id;
}

/** `content.body_digest`: `sha256:` plus base64url of the SHA-256 of the UTF-8 bytes of the body, exactly as received. */
export function bodyDigest(body: string): string {
  return `sha256:${base64url(sha256(Buffer.from(body, 'utf8')))}`;
}

// ---------------------------------------------------------------------------------------------
// The integrity properties the document states
// ---------------------------------------------------------------------------------------------

const BODY_MAX_BYTES = 16 * 1024;
const ID_PATTERN = /^\$[A-Za-z0-9_-]{43}$/;
const TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

function isTimestamp(value: unknown): boolean {
  if (typeof value !== 'string' || !TIMESTAMP_PATTERN.test(value)) return false;
  const t = Date.parse(value);
  return Number.isFinite(t) && new Date(t).toISOString() === value; // rejects month 13, day 31 of a 30-day month, and so on
}

/** A problem found in an envelope: a stable `reason` and a sentence. */
export interface Problem {
  reason: string;
  message: string;
}

// The shape rules of standard 5.10 (ENV-13, E16): every object closed, every required member present, every value in its
// pattern or limit. Sorting, duplicates, timestamps, the body's bytes and NUL, the version and the type rules have reasons of
// their own and are not repeated here.
const SERVER_NAME = '[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::[0-9]{1,5})?';
const PRINCIPAL_ID = new RegExp(`^@[a-z0-9]+(?:-[a-z0-9]+)*:${SERVER_NAME}$`);
const USER_ID = new RegExp(`^@[a-z0-9]+(?:-[a-z0-9]+)*(?:\\.ghost\\.[a-z0-9]+-[a-z0-9._=/+-]{1,200})?:${SERVER_NAME}$`);
const prefixed = (prefix: string): RegExp => new RegExp(`^${prefix}_[A-Za-z0-9_-]{8,64}$`);
const EXECUTION_ID = prefixed('exe');
const CONVERSATION_ID = prefixed('cnv');
const GROUP_ID = prefixed('grp');
const GRANT_ID = prefixed('grt');
const POLICY_DECISION_ID = prefixed('pol');
const CREDENTIAL_ID = prefixed('crd');
const TRANSPORT_ATTEMPT_ID = prefixed('tra');
const IDEMPOTENCY_KEY = /^[A-Za-z0-9_.:-]{8,128}$/;
const DIGEST = /^sha256:[A-Za-z0-9_-]{43}$/;
const ROOM_ID = new RegExp(`^![A-Za-z0-9_-]{1,64}(?::${SERVER_NAME})?$`);
const SOURCE_INTERFACE = /^[a-z0-9][a-z0-9.-]{0,63}$/;
const SOURCE_CONVERSATION = /^[A-Za-z0-9._:/-]{1,128}$/;
/** The types an envelope may carry (5.10): never `text`, which is written as the absence of the member (5.2 rule 5). `receipt`
 * is in the schema's enum and is refused by the type rules (ENV-14), so it is not a shape flaw here. */
const ENVELOPE_TYPES = ['note', 'mirror', 'request', 'report', 'receipt', 'decline'];

function checkShape(envelope: Obj): string[] {
  const out: string[] = [];
  const closed = (name: string, value: unknown, required: string[], optional: string[] = []): value is Obj => {
    if (!isObject(value)) {
      out.push(`${name} is not an object`);
      return false;
    }
    for (const key of required) if (!(key in value)) out.push(`${name}.${key} is missing`);
    for (const key of Object.keys(value)) if (!required.includes(key) && !optional.includes(key)) out.push(`${name}.${key} is not a member of ${name}`);
    return true;
  };
  const matches = (name: string, value: unknown, pattern: RegExp, maxLength?: number): void => {
    if (typeof value !== 'string' || !pattern.test(value) || (maxLength !== undefined && value.length > maxLength)) out.push(`${name} does not match its pattern`);
  };
  const isPositiveInteger = (value: unknown): boolean => typeof value === 'number' && Number.isInteger(value) && value >= 1;

  closed('envelope', envelope, ['identity', 'content', 'authority'], ['provenance']);
  const { identity, content, authority, provenance } = envelope;
  if (closed('identity', identity, ['version', 'type', 'id', 'idempotency_key', 'sender', 'recipient', 'conversation_id', 'in_reply_to'])) {
    if ('type' in identity && identity.type !== 'message') out.push('identity.type is not "message"');
    if ('idempotency_key' in identity) matches('identity.idempotency_key', identity.idempotency_key, IDEMPOTENCY_KEY);
    if ('sender' in identity && closed('identity.sender', identity.sender, ['principal', 'user', 'execution'])) {
      const sender = identity.sender as Obj;
      if ('principal' in sender) matches('identity.sender.principal', sender.principal, PRINCIPAL_ID, 128);
      if ('user' in sender) matches('identity.sender.user', sender.user, USER_ID, 255);
      if ('execution' in sender && sender.execution !== null) matches('identity.sender.execution', sender.execution, EXECUTION_ID);
    }
    if ('recipient' in identity) {
      const recipient = identity.recipient;
      if (isObject(recipient) && recipient.kind === 'group') {
        if (closed('identity.recipient', recipient, ['kind', 'group_id'])) matches('identity.recipient.group_id', recipient.group_id, GROUP_ID);
      } else if (isObject(recipient) && recipient.kind === 'user') {
        if (closed('identity.recipient', recipient, ['kind', 'user'])) matches('identity.recipient.user', recipient.user, USER_ID, 255);
      } else out.push('identity.recipient is not { kind: "user", user } or { kind: "group", group_id }');
    }
    if ('conversation_id' in identity) matches('identity.conversation_id', identity.conversation_id, CONVERSATION_ID);
    if ('in_reply_to' in identity && identity.in_reply_to !== null) matches('identity.in_reply_to', identity.in_reply_to, ID_PATTERN);
  }
  if (closed('content', content, ['payload_type', 'body', 'body_digest', 'attachments', 'audience'], ['type', 'source', 'mentions', 'mention_room', 'grant_ref', 'taint'])) {
    if ('payload_type' in content && content.payload_type !== 'text') out.push('content.payload_type is not "text"');
    if ('type' in content && (typeof content.type !== 'string' || !ENVELOPE_TYPES.includes(content.type))) out.push('content.type is not a type an envelope carries (text is written as the absence of the member)');
    if ('source' in content && closed('content.source', content.source, ['interface', 'conversation', 'turn', 'at'])) {
      const source = content.source as Obj;
      if ('interface' in source) matches('content.source.interface', source.interface, SOURCE_INTERFACE);
      if ('conversation' in source) matches('content.source.conversation', source.conversation, SOURCE_CONVERSATION);
      if ('turn' in source && !isPositiveInteger(source.turn)) out.push('content.source.turn is not an integer of at least 1');
    }
    if (Array.isArray(content.mentions)) {
      if (content.mentions.length > 32) out.push('content.mentions holds more than 32 entries');
      content.mentions.forEach((m, k) => matches(`content.mentions[${k}]`, m, USER_ID, 255));
    }
    if ('mention_room' in content && content.mention_room !== true) out.push('content.mention_room is not true');
    if ('grant_ref' in content) matches('content.grant_ref', content.grant_ref, GRANT_ID);
    if ('taint' in content && typeof content.taint !== 'boolean') out.push('content.taint is not a boolean');
    if (typeof content.body === 'string' && content.body.length === 0) out.push('content.body is empty');
    if ('body_digest' in content) matches('content.body_digest', content.body_digest, DIGEST);
    if ('attachments' in content && !(Array.isArray(content.attachments) && content.attachments.length === 0)) out.push('content.attachments is not the empty array');
    if ('audience' in content) {
      const audience = content.audience;
      if (isObject(audience) && audience.kind === 'direct') {
        if (closed('content.audience', audience, ['kind', 'users']) && Array.isArray(audience.users)) {
          if (audience.users.length !== 2) out.push('content.audience.users does not hold exactly two users');
          audience.users.forEach((u, k) => matches(`content.audience.users[${k}]`, u, USER_ID, 255));
        }
      } else if (isObject(audience) && audience.kind === 'group') {
        if (closed('content.audience', audience, ['kind', 'group_id'])) matches('content.audience.group_id', audience.group_id, GROUP_ID);
      } else out.push('content.audience is not { kind: "direct", users } or { kind: "group", group_id }');
    }
  }
  if (closed('authority', authority, ['created_at', 'expires_at', 'grant_refs', 'execution_epoch', 'policy_decision_id'])) {
    if (Array.isArray(authority.grant_refs)) {
      if (authority.grant_refs.length > 16) out.push('authority.grant_refs holds more than 16 entries');
      authority.grant_refs.forEach((g, k) => matches(`authority.grant_refs[${k}]`, g, GRANT_ID));
    }
    if ('execution_epoch' in authority && authority.execution_epoch !== null && !isPositiveInteger(authority.execution_epoch)) out.push('authority.execution_epoch is not an integer of at least 1 or null');
    if ('policy_decision_id' in authority) matches('authority.policy_decision_id', authority.policy_decision_id, POLICY_DECISION_ID);
    if (isObject(identity) && isObject(identity.sender) && 'execution' in identity.sender && 'execution_epoch' in authority && (identity.sender.execution === null) !== (authority.execution_epoch === null)) {
      out.push('authority.execution_epoch is not null exactly when identity.sender.execution is null');
    }
  }
  if (provenance !== undefined && closed('provenance', provenance, ['accepted_at', 'credential_binding', 'transport_attempt_id', 'matrix_event_id', 'matrix_room_id'])) {
    if ('credential_binding' in provenance) {
      const binding = provenance.credential_binding;
      if (isObject(binding) && binding.kind === 'ghost_credential') {
        if (closed('provenance.credential_binding', binding, ['kind', 'credential_id'])) matches('provenance.credential_binding.credential_id', binding.credential_id, CREDENTIAL_ID);
      } else if (isObject(binding) && binding.kind === 'matrix_user') {
        if (closed('provenance.credential_binding', binding, ['kind', 'user'])) matches('provenance.credential_binding.user', binding.user, USER_ID, 255);
      } else out.push('provenance.credential_binding is not a ghost_credential or a matrix_user binding');
    }
    if ('transport_attempt_id' in provenance) matches('provenance.transport_attempt_id', provenance.transport_attempt_id, TRANSPORT_ATTEMPT_ID);
    if ('matrix_event_id' in provenance && provenance.matrix_event_id !== null) matches('provenance.matrix_event_id', provenance.matrix_event_id, ID_PATTERN);
    if ('matrix_room_id' in provenance && provenance.matrix_room_id !== null) matches('provenance.matrix_room_id', provenance.matrix_room_id, ROOM_ID, 128);
  }
  return out;
}

/** The content-level type rules of standard 6.6 (ENV-14, E22, E30), one reason each. */
function checkTypeRules(content: Obj): Problem[] {
  const out: Problem[] = [];
  const type = content.type;
  if (type === 'mirror' && content.source === undefined) out.push({ reason: 'mirror_without_source', message: 'a mirror does not carry content.source' });
  if (type === 'receipt') out.push({ reason: 'receipt_envelope', message: 'content.type is receipt, which is never stored as a message (6.5)' });
  if (type === 'request' && typeof content.taint !== 'boolean') out.push({ reason: 'request_without_taint', message: 'a request does not carry taint as a boolean' });
  if (type !== 'request' && content.taint !== undefined) out.push({ reason: 'taint_on_non_request', message: 'content.taint on an envelope that is not a request' });
  if (type !== 'request' && content.grant_ref !== undefined) out.push({ reason: 'grant_ref_on_non_request', message: 'content.grant_ref on an envelope that is not a request' });
  return out;
}

/**
 * Everything the document lets a verifier check on an envelope it was handed (a full envelope or the wire form without
 * provenance). Returns every problem, not only the first; an empty list means the envelope conforms.
 */
export function checkEnvelope(envelope: Json): Problem[] {
  const problems: Problem[] = [];
  const add = (reason: string, message: string): void => void problems.push({ reason, message });
  if (!isObject(envelope) || !isObject(envelope.identity) || !isObject(envelope.content) || !isObject(envelope.authority)) {
    return [{ reason: 'invalid_envelope', message: 'an envelope has identity, content and authority objects' }];
  }
  const { identity, content, authority } = envelope;

  const id = identity.id;
  if (typeof id !== 'string' || !ID_PATTERN.test(id)) add('id_shape', 'identity.id is not "$" plus 43 characters from A-Za-z0-9_-');
  try {
    const computed = computeMessageId(envelope);
    if (typeof id === 'string' && ID_PATTERN.test(id) && id !== computed) add('id_mismatch', `identity.id ${id} is not the hash of the content (${computed})`);
  } catch (error) {
    if (error instanceof ConformanceError) add(error.reason, error.message);
    else throw error;
  }

  const body = content.body;
  if (typeof body !== 'string') {
    add('invalid_envelope', 'content.body is not a string');
  } else {
    if (content.body_digest !== bodyDigest(body)) add('body_digest_mismatch', 'content.body_digest is not sha256: plus base64url of SHA-256 of the UTF-8 body');
    if (body.includes('\u0000')) add('nul_in_body', 'content.body contains NUL (U+0000)');
    if (Buffer.byteLength(body, 'utf8') > BODY_MAX_BYTES) add('body_too_large', `content.body is longer than ${BODY_MAX_BYTES} UTF-8 bytes`);
  }

  const stamps: [string, unknown][] = [
    ['authority.created_at', authority.created_at],
    ['authority.expires_at', authority.expires_at],
  ];
  if (isObject(content.source)) stamps.push(['content.source.at', content.source.at]);
  const provenance = (envelope as Obj).provenance;
  if (isObject(provenance)) stamps.push(['provenance.accepted_at', provenance.accepted_at]);
  for (const [name, value] of stamps) {
    if (!isTimestamp(value)) add('bad_timestamp', `${name} is not YYYY-MM-DDTHH:mm:ss.sssZ in UTC`);
  }

  const mentions = content.mentions;
  if (mentions !== undefined) {
    if (!Array.isArray(mentions) || mentions.some((m) => typeof m !== 'string')) {
      add('invalid_envelope', 'content.mentions is not an array of strings');
    } else {
      const strings = mentions as string[];
      if (new Set(strings).size !== strings.length) add('duplicate_mentions', 'content.mentions repeats an entry');
      if (strings.some((m, k) => k > 0 && compareUtf16(strings[k - 1] as string, m) > 0)) add('unsorted_mentions', 'content.mentions is not ascending by UTF-16 code unit');
    }
  }

  // The other two sorted arrays (standard 5.2 rule 4, ENV-5): `content.audience.users` and `authority.grant_refs`, each ascending by
  // UTF-16 code unit and free of duplicates. Every flaw is reported; no flaw takes precedence over another (standard 16.2).
  const sortedArrays: [string, unknown, string, string][] = [
    ['content.audience.users', isObject(content.audience) ? content.audience.users : undefined, 'unsorted_audience', 'duplicate_audience'],
    ['authority.grant_refs', authority.grant_refs, 'unsorted_grant_refs', 'duplicate_grant_refs'],
  ];
  for (const [name, value, unsortedReason, duplicateReason] of sortedArrays) {
    if (value === undefined) continue; // a group audience has no users array
    if (!Array.isArray(value) || value.some((m) => typeof m !== 'string')) {
      add('invalid_envelope', `${name} is not an array of strings`);
      continue;
    }
    const strings = value as string[];
    if (new Set(strings).size !== strings.length) add(duplicateReason, `${name} repeats an entry`);
    if (strings.some((m, k) => k > 0 && compareUtf16(strings[k - 1] as string, m) > 0)) add(unsortedReason, `${name} is not ascending by UTF-16 code unit`);
  }

  // The audience matches the sender and the recipient (standard 5.1, 5.9): the two users of a direct message, ascending, or the
  // recipient's group. Judged on the sort-independent set, so an unsorted but matching audience reports only the sort reason.
  const recipient = identity.recipient;
  const sender = identity.sender;
  if (isObject(content.audience) && isObject(recipient) && isObject(sender)) {
    const audience = content.audience;
    let matches: boolean;
    if (recipient.kind === 'group') matches = audience.kind === 'group' && audience.group_id === recipient.group_id;
    else {
      const expected = [sender.user, recipient.user];
      const users = audience.users;
      matches =
        audience.kind === 'direct' &&
        Array.isArray(users) &&
        users.length === 2 &&
        expected.every((u) => typeof u === 'string' && users.includes(u)) &&
        expected[0] !== expected[1];
    }
    if (!matches) add('audience_mismatch', 'content.audience does not match the sender and the recipient');
  }

  // Expiry (standard 5.9): `expires_at` is after `created_at`. Judged only when both timestamps have the fixed form.
  if (isTimestamp(authority.created_at) && isTimestamp(authority.expires_at) && Date.parse(authority.expires_at as string) <= Date.parse(authority.created_at as string)) {
    add('expiry_not_after_creation', 'authority.expires_at is not after authority.created_at');
  }

  // The version (standard 5.6): the lowest version of major 1 whose fields the envelope uses. 1.0, 1.1 and 1.3 are the only
  // versions an envelope carries (no envelope is stamped 1.2, 1.4 or 1.5, standard 13: these three minors add no
  // envelope field; contract 1.3 adds content.type decline), so any other text is `unsupported_version`, and a known version
  // that is not the one the fields give is `version_mismatch`.
  const version = identity.version;
  if (version === '0.1' || version === '0.2') {
    // The pilot's frozen major 0 (fixtures/v0) is outside the standard (section 13): no version rule is applied to it.
  } else if (version !== '1.0' && version !== '1.1' && version !== '1.3') {
    add('unsupported_version', 'identity.version is not 1.0, 1.1 or 1.3');
  } else {
    // 1.3 for content.type decline; 1.1 for content.type request, report or receipt, or content.grant_ref, or content.taint; 1.0
    // otherwise.
    const usesVersion11 = content.type === 'request' || content.type === 'report' || content.type === 'receipt' || content.grant_ref !== undefined || content.taint !== undefined;
    const expectedVersion = content.type === 'decline' ? '1.3' : usesVersion11 ? '1.1' : '1.0';
    if (version !== expectedVersion) add('version_mismatch', `identity.version ${version} is not ${expectedVersion}, the lowest version whose fields the content uses`);
  }
  if (version !== '0.1' && version !== '0.2') {
    // Major 1 only (the frozen major 0 had other shapes): the shape rules of 5.10 and the type rules of ENV-14.
    for (const message of checkShape(envelope)) add('schema_violation', message);
    problems.push(...checkTypeRules(content));
  }
  return problems;
}

// ---------------------------------------------------------------------------------------------
// Fixture files
// ---------------------------------------------------------------------------------------------

/**
 * Two layouts are read.
 *  - The conformance kit (fixtures/conformance/messages.json): `messages` entries with pinned bytes (`jcs`, `jcs_utf8_hex`,
 *    `sha256_hex`, `id`) plus `rejects`, entries that must fail with a named reason.
 *  - The repository's generated fixtures (fixtures/messages.json, messages-v02.json, v0/): `messages` entries holding an
 *    `envelope` whose own `identity.id` is the pin.
 */
export interface CaseResult {
  file: string;
  name: string;
  kind: 'valid' | 'reject' | 'card' | 'http' | 'a2a';
  ok: boolean;
  /** What went wrong, empty when ok. */
  failures: string[];
  /** The ID computed for a valid case. */
  id?: string;
}

function str(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function checkValidCase(file: string, entry: Obj, known: Map<string, string>): CaseResult {
  const name = str(entry.name) ?? '(unnamed)';
  const failures: string[] = [];
  const result: CaseResult = { file, name, kind: 'valid', ok: false, failures };
  try {
    let envelope: Json;
    if (typeof entry.raw === 'string') envelope = parseStrict(entry.raw);
    else if (entry.envelope !== undefined) envelope = entry.envelope;
    else {
      failures.push('the entry has neither `envelope` nor `raw`');
      return result;
    }
    const trace = traceMessageId(envelope);
    result.id = trace.id;
    for (const problem of checkEnvelope(envelope)) failures.push(`${problem.reason}: ${problem.message}`);
    const expectedId = str(entry.id) ?? (isObject(envelope) && isObject(envelope.identity) ? str(envelope.identity.id) : undefined);
    if (expectedId === undefined) failures.push('no pinned id to compare with');
    else if (trace.id !== expectedId) failures.push(`computed id ${trace.id} but the pin is ${expectedId}`);
    if (entry.jcs !== undefined && entry.jcs !== trace.jcs) failures.push('the pinned `jcs` text differs from the computed hashed form');
    if (entry.jcs_utf8_hex !== undefined && entry.jcs_utf8_hex !== trace.bytes.toString('hex')) failures.push('the pinned `jcs_utf8_hex` differs from the computed bytes');
    if (entry.jcs_utf8_length !== undefined && entry.jcs_utf8_length !== trace.bytes.length) failures.push(`the pinned length ${String(entry.jcs_utf8_length)} differs from ${trace.bytes.length} bytes`);
    if (entry.sha256_hex !== undefined && entry.sha256_hex !== trace.sha256Hex) failures.push('the pinned `sha256_hex` differs from the computed digest');
    if (typeof entry.same_id_as === 'string') {
      const other = known.get(entry.same_id_as);
      if (other === undefined) failures.push(`same_id_as names ${entry.same_id_as}, which is not an earlier case`);
      else if (other !== trace.id) failures.push(`should have the same ID as ${entry.same_id_as} but does not`);
    }
    if (Array.isArray(entry.distinct_from)) {
      for (const otherName of entry.distinct_from) {
        const other = typeof otherName === 'string' ? known.get(otherName) : undefined;
        if (other === undefined) failures.push(`distinct_from names ${String(otherName)}, which is not an earlier case`);
        else if (other === trace.id) failures.push(`should differ from ${String(otherName)} but has the same ID`);
      }
    }
    known.set(name, trace.id);
  } catch (error) {
    if (error instanceof ConformanceError) failures.push(`${error.reason}: ${error.message}`);
    else throw error;
  }
  result.ok = failures.length === 0;
  return result;
}

/** The reasons a rejected input is refused for, in the order the parser and the checks find them. */
export function rejectionReasons(raw: string): string[] {
  let envelope: Json;
  try {
    envelope = parseStrict(raw);
  } catch (error) {
    if (error instanceof ConformanceError) return [error.reason];
    throw error;
  }
  return checkEnvelope(envelope).map((p) => p.reason);
}

function checkRejectCase(file: string, entry: Obj): CaseResult {
  const name = str(entry.name) ?? '(unnamed)';
  const failures: string[] = [];
  const expected = str(entry.reason);
  const raw = str(entry.raw);
  if (expected === undefined) failures.push('the reject case names no `reason`');
  if (raw === undefined) failures.push('the reject case has no `raw` text');
  if (expected !== undefined && raw !== undefined) {
    const got = rejectionReasons(raw);
    if (got.length === 0) failures.push(`was accepted but must be refused with ${expected}`);
    else if (!got.includes(expected)) failures.push(`refused with ${got.join(', ')} but must be refused with ${expected}`);
  }
  return { file, name, kind: 'reject', ok: failures.length === 0, failures };
}

export const CARD_FORMAT = 'open-messaging-conformance-card/1';
export const HTTP_FORMAT = 'open-messaging-conformance-http/1';

export function checkFile(file: string): CaseResult[] {
  const results: CaseResult[] = [];
  let data: Json;
  try {
    data = parseStrict(readFileSync(file, 'utf8'));
  } catch (error) {
    const message = error instanceof ConformanceError ? `${error.reason}: ${error.message}` : (error as Error).message;
    return [{ file, name: '(file)', kind: 'valid', ok: false, failures: [`cannot read the fixture file: ${message}`] }];
  }
  if (isObject(data) && data.format === CARD_FORMAT) return checkCardFile(file, data);
  if (isObject(data) && data.format === HTTP_FORMAT) return checkHttpFile(file, data);
  if (isObject(data) && data.format === A2A_FORMAT) return checkA2aFile(file, data);
  if (!isObject(data) || !Array.isArray(data.messages)) {
    return [{ file, name: '(file)', kind: 'valid', ok: false, failures: ['the file has no `messages` array'] }];
  }
  const known = new Map<string, string>();
  for (const entry of data.messages) {
    results.push(isObject(entry) ? checkValidCase(file, entry, known) : { file, name: '(entry)', kind: 'valid', ok: false, failures: ['an entry is not an object'] });
  }
  if (Array.isArray(data.rejects)) {
    for (const entry of data.rejects) {
      results.push(isObject(entry) ? checkRejectCase(file, entry) : { file, name: '(entry)', kind: 'reject', ok: false, failures: ['an entry is not an object'] });
    }
  }
  return results;
}

// ---------------------------------------------------------------------------------------------
// The Agent Card profile (standard section 12.1): canonical payload, signing input, ES256 signature, aliases
// ---------------------------------------------------------------------------------------------

/**
 * The bytes an A2A 1.0 card signature covers (standard 12.1): the card without `signatures`; an extension's `required: false`
 * removed (a proto3 default); then every empty string, null, empty array and empty object removed, recursively, inside
 * extension `params` too; then RFC 8785. Throws for a card that is not an object.
 */
export function cardPayload(card: Json): string {
  if (!isObject(card)) throw new ConformanceError('invalid_card', 'a card is a JSON object');
  const copy = JSON.parse(JSON.stringify(card)) as Obj;
  delete copy.signatures;
  const caps = copy.capabilities;
  if (isObject(caps) && Array.isArray(caps.extensions)) {
    for (const ext of caps.extensions) if (isObject(ext) && ext.required === false) delete ext.required;
  }
  const clean = (value: Json): Json | undefined => {
    if (value === '' || value === null) return undefined;
    if (Array.isArray(value)) {
      const out = value.map(clean).filter((v): v is Json => v !== undefined);
      return out.length > 0 ? out : undefined;
    }
    if (isObject(value)) {
      const out: Obj = {};
      for (const [k, v] of Object.entries(value)) {
        const c = clean(v);
        if (c !== undefined) out[k] = c;
      }
      return Object.keys(out).length > 0 ? out : undefined;
    }
    return value;
  };
  return jcs(clean(copy) ?? {});
}

/** `protected + "." + base64url(payload)`: the JWS signing input with the payload detached from the signature entry. */
export function cardSigningInput(protectedB64: string, payload: string): string {
  return `${protectedB64}.${base64url(Buffer.from(payload, 'utf8'))}`;
}

/** ES256 over the ASCII signing input, signature as the raw r || s pair (RFC 7518 3.4), key a public P-256 JWK. */
export function verifyEs256(jwk: Obj, signingInput: string, signatureB64: string): boolean {
  try {
    const key = createPublicKey({ key: { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y } as unknown as JsonWebKey, format: 'jwk' });
    return verify('sha256', Buffer.from(signingInput, 'ascii'), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(signatureB64, 'base64url'));
  } catch {
    return false;
  }
}

/** The did:web alias of a user ID (standard 12.5), or null when its localpart holds a character outside DID idchar. */
export function didWebAlias(userId: string): string | null {
  const m = /^@([^:]+):(.+)$/.exec(userId);
  if (!m) return null;
  const [, localpart, server] = m as unknown as [string, string, string];
  if (!/^[a-z0-9._-]{1,255}$/.test(localpart)) return null;
  if (!/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::[0-9]{1,5})?$/.test(server)) return null;
  return `did:web:${server.replace(':', '%3A')}:${localpart}`;
}

/** The per-being base URL and card URL (standard 12.1): `<public url>/a2a/<percent-encoded localpart>/`, slash included. */
export function cardUrls(userId: string, publicUrl: string): { base_url: string; card_url: string } | null {
  const m = /^@([^:]+):(.+)$/.exec(userId);
  if (!m) return null;
  const base = `${publicUrl.replace(/\/+$/, '')}/a2a/${encodeURIComponent(m[1] as string)}/`;
  return { base_url: base, card_url: `${base}.well-known/agent-card.json` };
}

function checkCardFile(file: string, data: Obj): CaseResult[] {
  const results: CaseResult[] = [];
  const keys = isObject(data.jwks) && Array.isArray(data.jwks.keys) ? data.jwks.keys.filter(isObject) : [];
  const payloads = new Map<string, string>();
  for (const entry of Array.isArray(data.cards) ? data.cards : []) {
    const name = isObject(entry) ? (str(entry.name) ?? '(unnamed)') : '(entry)';
    const failures: string[] = [];
    if (!isObject(entry) || !isObject(entry.card)) {
      results.push({ file, name, kind: 'card', ok: false, failures: ['the entry has no `card` object'] });
      continue;
    }
    try {
      const payload = cardPayload(entry.card);
      payloads.set(name, payload);
      if (entry.canonical_payload !== payload) failures.push('the pinned `canonical_payload` differs from the computed payload');
      const hex = sha256(Buffer.from(payload, 'utf8')).toString('hex');
      if (entry.canonical_payload_sha256_hex !== undefined && entry.canonical_payload_sha256_hex !== hex) failures.push('the pinned `canonical_payload_sha256_hex` differs');
      const prot = str(entry.protected);
      if (prot !== undefined) {
        const header = parseStrict(Buffer.from(prot, 'base64url').toString('utf8'));
        if (!isObject(header) || header.alg !== 'ES256' || typeof header.kid !== 'string' || header.typ !== 'JOSE') failures.push('the protected header must carry alg ES256, a kid and typ JOSE');
        if (entry.protected_header !== undefined && jcs(header) !== jcs(entry.protected_header)) failures.push('`protected` does not decode to `protected_header`');
        const input = cardSigningInput(prot, payload);
        if (entry.signing_input !== undefined && entry.signing_input !== input) failures.push('the pinned `signing_input` differs from protected + "." + base64url(payload)');
        const sig = str(entry.signature);
        if (sig !== undefined) {
          const jwk = isObject(header) ? keys.find((k) => k.kid === header.kid) : undefined;
          const ok = jwk !== undefined && verifyEs256(jwk, input, sig);
          if (entry.verifies === true && !ok) failures.push('the signature must verify with the key named by kid, and does not');
          if (entry.verifies === false && ok) failures.push('the signature must not verify, and does');
        }
      }
      if (typeof entry.same_payload_as === 'string') {
        const other = payloads.get(entry.same_payload_as);
        if (other === undefined) failures.push(`same_payload_as names ${entry.same_payload_as}, which is not an earlier case`);
        else if (other !== payload) failures.push(`should have the same payload as ${entry.same_payload_as} but does not`);
      }
      for (const otherName of Array.isArray(entry.distinct_from) ? entry.distinct_from : []) {
        const other = typeof otherName === 'string' ? payloads.get(otherName) : undefined;
        if (other === undefined) failures.push(`distinct_from names ${String(otherName)}, which is not an earlier case`);
        else if (other === payload) failures.push(`should differ from ${String(otherName)} but has the same payload`);
      }
    } catch (error) {
      if (error instanceof ConformanceError) failures.push(`${error.reason}: ${error.message}`);
      else throw error;
    }
    results.push({ file, name, kind: 'card', ok: failures.length === 0, failures });
  }
  for (const entry of Array.isArray(data.aliases) ? data.aliases : []) {
    const name = isObject(entry) ? (str(entry.name) ?? '(unnamed)') : '(entry)';
    const failures: string[] = [];
    if (!isObject(entry) || typeof entry.user !== 'string' || typeof entry.public_url !== 'string') {
      results.push({ file, name, kind: 'card', ok: false, failures: ['an alias entry has `user` and `public_url`'] });
      continue;
    }
    const did = didWebAlias(entry.user);
    if (did !== entry.did) failures.push(`did: computed ${String(did)}, pinned ${String(entry.did)}`);
    const urls = cardUrls(entry.user, entry.public_url);
    if (urls === null || urls.base_url !== entry.base_url) failures.push(`base_url: computed ${String(urls?.base_url)}, pinned ${String(entry.base_url)}`);
    if (urls === null || urls.card_url !== entry.card_url) failures.push(`card_url: computed ${String(urls?.card_url)}, pinned ${String(entry.card_url)}`);
    results.push({ file, name, kind: 'card', ok: failures.length === 0, failures });
  }
  return results;
}

// ---------------------------------------------------------------------------------------------
// The HTTP binding (standard 11.3, 11.4 and 12.4): idempotency digests, error answers, trace headers
// ---------------------------------------------------------------------------------------------

/** Standard 11.4: the closed error codes, their status, and the two that are retryable. */
export const ERROR_STATUS: Readonly<Record<string, number>> = {
  invalid_input: 400, unsupported_version: 400, unsupported_policy: 400, revoked_credential: 401, unauthorized_scope: 403,
  not_found: 404, integrity_conflict: 409, lease_fenced: 409, quota_exceeded: 429, temporary_failure: 503,
  // Since 1.5 (standard 11.8): only decisions_read answers these three.
  decisions_not_recording: 409, too_many_decisions: 409, target_too_old: 410,
};
/** The 1.5 codes no A2A method can meet (only decisions_read answers them, and the A2A interface never calls it). */
const DECISION_CODES = ['decisions_not_recording', 'too_many_decisions', 'target_too_old'];
export const RETRYABLE = ['quota_exceeded', 'temporary_failure'];
const CORRELATION_ID = /^cor_[A-Za-z0-9_-]{8,64}$/;

/**
 * Standard 11.3: the normalised payload of a send or reply. Defaults filled in, `type: "text"` dropped, `mentions` sorted, the
 * key removed, path parameters added. `mention_room` other than `true` is refused (`invalid_input`, 5.2 rule 6).
 */
export function normaliseRequest(operation: string, body: Obj, pathParams: Obj): Obj {
  if (operation !== 'send' && operation !== 'reply') throw new ConformanceError('invalid_input', `operation ${operation} is not send or reply`);
  if (body.mention_room !== undefined && body.mention_room !== true) throw new ConformanceError('invalid_input', 'mention_room is true or absent');
  const out: Obj = { payload_type: 'text', attachments: [], expires_in_seconds: 86400 };
  for (const [k, v] of Object.entries(body)) if (k !== 'idempotency_key') out[k] = v;
  if (out.type === 'text') delete out.type;
  if (Array.isArray(out.mentions)) out.mentions = [...(out.mentions as unknown as string[])].sort(compareUtf16);
  for (const [k, v] of Object.entries(pathParams)) out[k] = v;
  out.operation = operation;
  return out;
}

export function digestOf(text: string): string {
  return `sha256:${base64url(sha256(Buffer.from(text, 'utf8')))}`;
}

/** Standard 12.4: a `traceparent` value, or null when it is invalid (and is then ignored, never an error). */
export function parseTraceparent(value: string): { trace_id: string; parent_id: string; flags: string } | null {
  const m = /^([0-9a-f]{2})-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})(-.*)?$/.exec(value);
  if (!m) return null;
  const [, version, traceId, parentId, flags, rest] = m as unknown as [string, string, string, string, string, string | undefined];
  if (version === 'ff' || (version === '00' && rest !== undefined)) return null;
  if (/^0+$/.test(traceId) || /^0+$/.test(parentId)) return null;
  return { trace_id: traceId, parent_id: parentId, flags };
}

/** Standard 12.4: the `tracestate` a gateway passes on, or null when it drops the header. */
export function sanitizeTracestate(value: string): string | null {
  const members: string[] = [];
  const seen = new Set<string>();
  for (const raw of value.split(',')) {
    const member = raw.replace(/^[ \t]+|[ \t]+$/g, '');
    if (member === '') continue;
    const eq = member.indexOf('=');
    if (eq < 1) return null;
    const key = member.slice(0, eq);
    const val = member.slice(eq + 1);
    const keyOk = /^[a-z][_0-9a-z\-*/]{0,255}$/.test(key) || /^[a-z0-9][_0-9a-z\-*/]{0,240}@[a-z][_0-9a-z\-*/]{0,13}$/.test(key);
    if (!keyOk || !/^[\x20-\x2b\x2d-\x3c\x3e-\x7e]{0,255}[\x21-\x2b\x2d-\x3c\x3e-\x7e]$/.test(val) || seen.has(key)) return null;
    seen.add(key);
    members.push(member);
  }
  if (members.length === 0 || members.length > 32) return null;
  while (members.length > 0 && members.join(',').length > 512) members.pop();
  return members.length > 0 ? members.join(',') : null;
}

/** Every flaw of one HTTP answer under standard 11.4, as reasons; empty when it conforms. */
export function responseProblems(status: number, headers: Obj, body: Json): string[] {
  const problems: string[] = [];
  const header = (name: string): string | undefined => {
    for (const [k, v] of Object.entries(headers)) if (k.toLowerCase() === name && typeof v === 'string') return v;
    return undefined;
  };
  const correlation = header('x-correlation-id');
  if (correlation === undefined || !CORRELATION_ID.test(correlation)) problems.push('correlation_id_shape');
  if (status >= 400) {
    const keys = isObject(body) ? Object.keys(body).sort() : [];
    if (!isObject(body) || keys.join(',') !== 'code,correlation_id,message' || typeof body.message !== 'string') problems.push('error_body_shape');
    const code = isObject(body) ? body.code : undefined;
    if (typeof code !== 'string' || ERROR_STATUS[code] === undefined) problems.push('unknown_code');
    else if (ERROR_STATUS[code] !== status) problems.push('status_mismatch');
    if (isObject(body) && body.correlation_id !== correlation) problems.push('correlation_header_mismatch');
    const retryAfter = header('retry-after');
    if (status === 429 && retryAfter === undefined) problems.push('retry_after_missing');
    if (retryAfter !== undefined && !/^[1-9][0-9]*$/.test(retryAfter)) problems.push('retry_after_invalid');
  }
  return problems;
}

function checkHttpFile(file: string, data: Obj): CaseResult[] {
  const results: CaseResult[] = [];
  const push = (name: string, failures: string[]): void => void results.push({ file, name, kind: 'http', ok: failures.length === 0, failures });
  const digests = new Map<string, string>();
  for (const entry of Array.isArray(data.idempotency) ? data.idempotency : []) {
    const name = isObject(entry) ? (str(entry.name) ?? '(unnamed)') : '(entry)';
    const failures: string[] = [];
    if (!isObject(entry) || !isObject(entry.body) || typeof entry.operation !== 'string') {
      push(name, ['an idempotency entry has `operation` and `body`']);
      continue;
    }
    try {
      const normalised = jcs(normaliseRequest(entry.operation, entry.body, isObject(entry.path_params) ? entry.path_params : {}));
      if (typeof entry.reason === 'string') {
        failures.push(`was normalised but must be refused with ${entry.reason}`);
      } else {
        const digest = digestOf(normalised);
        digests.set(name, digest);
        if (entry.normalised !== normalised) failures.push('the pinned `normalised` text differs from the computed one');
        if (entry.digest !== digest) failures.push(`computed digest ${digest} but the pin is ${String(entry.digest)}`);
        if (entry.scope !== undefined && entry.scope !== jcs([entry.user ?? null, entry.operation, entry.body.idempotency_key ?? null])) failures.push('the pinned `scope` is not the JCS of [user, operation, key]');
        if (typeof entry.same_digest_as === 'string' && digests.get(entry.same_digest_as) !== digest) failures.push(`should have the same digest as ${entry.same_digest_as}`);
        for (const other of Array.isArray(entry.distinct_from) ? entry.distinct_from : []) {
          if (typeof other !== 'string' || !digests.has(other)) failures.push(`distinct_from names ${String(other)}, which is not an earlier case`);
          else if (digests.get(other) === digest) failures.push(`should differ from ${other}`);
        }
      }
    } catch (error) {
      if (!(error instanceof ConformanceError)) throw error;
      if (entry.reason !== error.reason) failures.push(`refused with ${error.reason}: ${error.message}${typeof entry.reason === 'string' ? `, but the pin is ${entry.reason}` : ''}`);
    }
    push(name, failures);
  }
  if (isObject(data.errors)) {
    const failures: string[] = [];
    const table = data.errors.status;
    if (!isObject(table) || jcs(table) !== jcs(ERROR_STATUS as Obj)) failures.push('the code-to-status table differs from standard 11.4');
    if (!Array.isArray(data.errors.retryable) || jcs([...data.errors.retryable].sort() as Json) !== jcs(RETRYABLE)) failures.push('the retryable codes differ from standard 11.4');
    push('error_status_table', failures);
  }
  for (const entry of Array.isArray(data.responses) ? data.responses : []) {
    const name = isObject(entry) ? (str(entry.name) ?? '(unnamed)') : '(entry)';
    if (!isObject(entry) || typeof entry.status !== 'number' || !isObject(entry.headers)) {
      push(name, ['a response entry has `status`, `headers` and `body`']);
      continue;
    }
    const got = responseProblems(entry.status, entry.headers, entry.body ?? null);
    const failures: string[] = [];
    if (typeof entry.reason === 'string') {
      if (got.length === 0) failures.push(`was accepted but must be refused with ${entry.reason}`);
      else if (!got.includes(entry.reason)) failures.push(`refused with ${got.join(', ')} but must be refused with ${entry.reason}`);
    } else if (got.length > 0) failures.push(`must conform but has ${got.join(', ')}`);
    push(name, failures);
  }
  for (const entry of Array.isArray(data.traceparent) ? data.traceparent : []) {
    const name = isObject(entry) ? (str(entry.name) ?? '(unnamed)') : '(entry)';
    if (!isObject(entry) || typeof entry.header !== 'string') {
      push(name, ['a traceparent entry has `header`']);
      continue;
    }
    const parsed = parseTraceparent(entry.header);
    const failures: string[] = [];
    if (entry.valid === true && parsed === null) failures.push('must be valid and is not');
    if (entry.valid === false && parsed !== null) failures.push('must be invalid (ignored, a fresh trace started) and is valid');
    if (parsed !== null && entry.trace_id !== undefined && entry.trace_id !== parsed.trace_id) failures.push('trace_id differs');
    if (parsed !== null && entry.flags !== undefined && entry.flags !== parsed.flags) failures.push('flags differ');
    push(name, failures);
  }
  for (const entry of Array.isArray(data.tracestate) ? data.tracestate : []) {
    const name = isObject(entry) ? (str(entry.name) ?? '(unnamed)') : '(entry)';
    if (!isObject(entry) || typeof entry.header !== 'string') {
      push(name, ['a tracestate entry has `header`']);
      continue;
    }
    const got = sanitizeTracestate(entry.header);
    push(name, got === (entry.passed_on ?? null) ? [] : [`passes on ${JSON.stringify(got)}, the pin is ${JSON.stringify(entry.passed_on ?? null)}`]);
  }
  return results;
}

// ---------------------------------------------------------------------------------------------
// The A2A task mapping (standard section 12.2): the state table, the codes, the metadata keys, the version rule
// ---------------------------------------------------------------------------------------------

export const A2A_FORMAT = 'open-messaging-conformance-a2a/1';

/**
 * What the gateway's rows say about one request (12.2.6): the input of the state table. A hold is not an input. The times are
 * optional ISO instants (contract 1.3 proposal E67): the first report's, the first other reply's and the first decline's creation,
 * the dead-letter receipt's `at`, the processed receipt's `at` (outcome processed) and the moment the task is read. Contract 1.3
 * (E66): `declines` counts the replies of type decline, and `typed_decline` is the gateway's switch of that name (absent: off).
 */
export interface A2aRows {
  delivery_state: string;
  dead_letter_reason: string | null;
  reports: number;
  other_replies: number;
  declines?: number;
  typed_decline?: boolean;
  report_at?: string | null;
  other_reply_at?: string | null;
  decline_at?: string | null;
  dead_letter_at?: string | null;
  processed_at?: string | null;
  now?: string | null;
}

export interface A2aTask {
  state: string;
  status_message: 'none' | 'decline' | 'latest_reply' | 'reason' | 'acknowledged' | 'processed_without_report';
  timestamp_from: 'none' | 'first_report' | 'first_decline' | 'latest_reply' | 'processed_receipt' | 'accepted_receipt' | 'grace_end';
  artifacts: number;
}

/** Standard 12.2.6 (E67): a processed delivery with no earlier terminal fact is COMPLETED this many seconds after its processed receipt. */
export const A2A_SILENT_COMPLETE_SECONDS = 600;

/**
 * Standard 12.2.6 with E67's latch: the state is the earliest terminal fact in time (a report COMPLETED, another reply REJECTED, a
 * dead letter REJECTED for recipient_revoked, CANCELED for withdrawn and FAILED otherwise, an intake rejection REJECTED, the end of
 * the silent-completion grace COMPLETED); ties go in that order, and a fact without a time sorts first, so untimed rows keep the
 * table's order. Reports are Artifacts only on a COMPLETED task. With no terminal fact the delivery state decides. Contract 1.3
 * (E66): while typed_decline is off a decline is one more reply that is not a report (the earliest of them is the decline); with
 * it on only a decline is REJECTED, and a reply that is neither a report nor a decline, with no terminal fact, leaves the task
 * WORKING with the latest such reply as the status message. Throws for a delivery state outside the closed set of 7.2.
 */
export function a2aTask(rows: A2aRows): A2aTask {
  if (!DELIVERY_STATES.includes(rows.delivery_state)) throw new ConformanceError('invalid_state', `${rows.delivery_state} is not a delivery state of standard 7.2`);
  const time = (at: string | null | undefined): number => (typeof at === 'string' ? Date.parse(at) : Number.NEGATIVE_INFINITY);
  const facts: { t: number; rank: number; task: A2aTask }[] = [];
  if (rows.reports > 0) facts.push({ t: time(rows.report_at), rank: 0, task: { state: 'TASK_STATE_COMPLETED', status_message: 'none', timestamp_from: 'first_report', artifacts: rows.reports } });
  const declines = rows.declines ?? 0;
  const rejected: A2aTask = { state: 'TASK_STATE_REJECTED', status_message: 'decline', timestamp_from: 'first_decline', artifacts: 0 };
  if (rows.typed_decline === true) {
    if (declines > 0) facts.push({ t: time(rows.decline_at), rank: 1, task: rejected });
  } else if (rows.other_replies + declines > 0) {
    const firsts = [...(rows.other_replies > 0 ? [time(rows.other_reply_at)] : []), ...(declines > 0 ? [time(rows.decline_at)] : [])];
    facts.push({ t: Math.min(...firsts), rank: 1, task: rejected });
  }
  if (rows.delivery_state === 'dead_letter') {
    const state = rows.dead_letter_reason === 'recipient_revoked' ? 'TASK_STATE_REJECTED' : rows.dead_letter_reason === 'withdrawn' ? 'TASK_STATE_CANCELED' : 'TASK_STATE_FAILED';
    facts.push({ t: time(rows.dead_letter_at), rank: 2, task: { state, status_message: 'reason', timestamp_from: 'processed_receipt', artifacts: 0 } });
  }
  if (rows.delivery_state === 'rejected') facts.push({ t: Number.NEGATIVE_INFINITY, rank: 2, task: { state: 'TASK_STATE_REJECTED', status_message: 'reason', timestamp_from: 'none', artifacts: 0 } });
  if (rows.delivery_state === 'processed' && typeof rows.processed_at === 'string' && typeof rows.now === 'string') {
    const end = Date.parse(rows.processed_at) + A2A_SILENT_COMPLETE_SECONDS * 1000;
    if (Date.parse(rows.now) >= end) {
      facts.push({ t: end, rank: 3, task: { state: 'TASK_STATE_COMPLETED', status_message: 'processed_without_report', timestamp_from: 'grace_end', artifacts: rows.reports } });
    }
  }
  facts.sort((a, b) => a.t - b.t || a.rank - b.rank);
  if (facts[0]) return facts[0].task;
  if (rows.typed_decline === true && rows.other_replies > 0) return { state: 'TASK_STATE_WORKING', status_message: 'latest_reply', timestamp_from: 'latest_reply', artifacts: 0 };
  switch (rows.delivery_state) {
    case 'claimed':
    case 'failed':
      return { state: 'TASK_STATE_WORKING', status_message: 'none', timestamp_from: 'none', artifacts: 0 };
    case 'processed':
      return { state: 'TASK_STATE_WORKING', status_message: 'acknowledged', timestamp_from: 'none', artifacts: 0 };
    default:
      return { state: 'TASK_STATE_SUBMITTED', status_message: 'none', timestamp_from: 'accepted_receipt', artifacts: 0 };
  }
}

/** Standard 7.2: the closed set of delivery states and the dead-letter reasons (12.2.6 lists the reasons). */
export const DELIVERY_STATES = ['accepted', 'rejected', 'available', 'claimed', 'processed', 'failed', 'dead_letter'];
export const DEAD_LETTER_REASONS = ['attempts_exhausted', 'expired', 'not_retryable', 'recipient_revoked', 'operator', 'withdrawn'];
/** Standard 12.2.6: the states no row maps to (CANCELED is the sender's withdrawal since contract 1.3, E68). */
export const A2A_NEVER_PRODUCED = ['TASK_STATE_AUTH_REQUIRED', 'TASK_STATE_INPUT_REQUIRED'];

/** Standard 12.2.9: the JSON-RPC codes and A2A error names the facade answers with. */
export const A2A_CODES: Readonly<Record<string, number>> = {
  'parse error': -32700,
  'invalid request': -32600,
  'method not found': -32601,
  'invalid params': -32602,
  'internal error': -32603,
  TaskNotFoundError: -32001,
  TaskNotCancelableError: -32002,
  UnsupportedOperationError: -32004,
  ContentTypeNotSupportedError: -32005,
  PushNotificationNotSupportedError: -32003,
  ExtendedAgentCardNotConfiguredError: -32007,
  VersionNotSupportedError: -32009,
};

/** The `ErrorInfo` reason of 12.2.9 for an error name: upper snake case without `Error`; `-32602` is `INVALID_PARAMS`; the plain JSON-RPC codes carry none. */
export function a2aReason(name: string): string | null {
  if (name === 'invalid params') return 'INVALID_PARAMS';
  if (!name.endsWith('Error')) return null;
  return name.slice(0, -'Error'.length).replace(/([a-z0-9])([A-Z])/g, '$1_$2').toUpperCase();
}

/**
 * A method's answer: a JSON-RPC error code (in an HTTP 200 answer unless `http_status` says otherwise, 12.2.9), or a result
 * (`task`, or `list` for a ListTasks answer).
 */
export type A2aAnswer = { code: number; http_status?: number } | { result: string };

const PUSH_METHODS = ['CreateTaskPushNotificationConfig', 'GetTaskPushNotificationConfig', 'ListTaskPushNotificationConfigs', 'DeleteTaskPushNotificationConfig'];

/**
 * Standard 12.2.4 and 12.2.5: what an authenticated caller holding the class grants gets from a method. `situation` names the
 * task or message the call is about: `own_task` (a request the caller sent, finished or not), `own_expired_task` (one past its
 * `expires_at`: still read, E67), `other_task` (another caller's, unknown, not a request or not a message ID), or for
 * `SendMessage` one of `text`, `task_id_known`, `task_id_unknown`, `data_part`, `output_modes_without_text`, `role_agent`,
 * `tenant_set`, `inline_push_config`, `no_receive_class` (a caller with messages:send but no messages:receive: 403, E82) and
 * `receive_on_principal_only` (messages:receive only on a principal, not on itself, E82). The answer of a method without an error
 * is `task` (SendMessage answers `{ task }`, GetTask the Task itself). The push config methods answer `-32003` whatever the
 * situation: nothing is stored (E72, E87). Contract 1.3: `CancelTask` with the sender_withdraw switch on is the sender's withdraw
 * (E68), so `own_unclaimed_task_withdraw_on` answers the Task and `own_claimed_task_withdraw_on` stays `-32002`; `own_task` is the
 * switch off. `ListTasks` (E74) answers `list` for `empty_request` (the SDK's encoding of `{}`, E86) and `-32602` for
 * `page_size_out_of_range`; a2aListTasks says what the list holds.
 */
export function a2aMethodAnswer(method: string, situation: string): A2aAnswer {
  switch (method) {
    case 'ListTasks':
      switch (situation) {
        case 'empty_request': return { result: 'list' };
        case 'page_size_out_of_range': return { code: -32602 };
        default: throw new ConformanceError('invalid_situation', `${situation} is not a ListTasks situation of standard 12.2.4`);
      }
    case 'SendStreamingMessage':
    case 'SubscribeToTask':
      return { code: -32004 };
    case 'GetExtendedAgentCard':
      return { code: -32007 };
    case 'GetTask':
      return situation === 'own_task' || situation === 'own_expired_task' ? { result: 'task' } : { code: -32001 };
    case 'CancelTask':
      if (situation === 'own_unclaimed_task_withdraw_on') return { result: 'task' };
      return situation === 'own_task' || situation === 'own_claimed_task_withdraw_on' ? { code: -32002 } : { code: -32001 };
    case 'SendMessage':
      switch (situation) {
        case 'text': return { result: 'task' };
        case 'task_id_known': return { code: -32004 };
        case 'task_id_unknown': return { code: -32001 };
        case 'data_part':
        case 'output_modes_without_text': return { code: -32005 };
        case 'role_agent':
        case 'tenant_set':
        case 'receive_on_principal_only': return { code: -32602 };
        case 'inline_push_config': return { code: -32003 };
        case 'no_receive_class': return { code: -32600, http_status: 403 };
        default: throw new ConformanceError('invalid_situation', `${situation} is not a SendMessage situation of standard 12.2.5`);
      }
    default:
      if (PUSH_METHODS.includes(method)) return { code: -32003 };
      return { code: -32601 };
  }
}

export interface A2aRefusal {
  http_status: number;
  rpc_code: number;
  www_authenticate: boolean;
  retry_after: 'required' | 'optional' | 'none';
  reason: string;
  domain: string;
}

/** Standard 12.2.9: a gateway code, from `SendMessage` (`send`) or from any other method (`task`), as the facade answers it. */
export function a2aRefusal(code: string, kind: 'send' | 'task'): A2aRefusal {
  const gateway = (http_status: number, rpc_code: number, extra: Partial<A2aRefusal> = {}): A2aRefusal =>
    ({ http_status, rpc_code, www_authenticate: false, retry_after: 'none', reason: code.toUpperCase(), domain: 'openmessaging.org', ...extra });
  switch (code) {
    case 'revoked_credential': return gateway(401, -32600, { www_authenticate: true });
    case 'unauthorized_scope': return gateway(403, -32600);
    case 'quota_exceeded': return gateway(429, -32603, { retry_after: 'required' });
    case 'not_found':
      return kind === 'send'
        ? { http_status: 200, rpc_code: -32602, www_authenticate: false, retry_after: 'none', reason: 'INVALID_PARAMS', domain: 'a2a-protocol.org' }
        : { http_status: 200, rpc_code: -32001, www_authenticate: false, retry_after: 'none', reason: 'TASK_NOT_FOUND', domain: 'a2a-protocol.org' };
    case 'invalid_input':
    case 'integrity_conflict':
    case 'unsupported_policy':
      return { http_status: 200, rpc_code: -32602, www_authenticate: false, retry_after: 'none', reason: 'INVALID_PARAMS', domain: 'a2a-protocol.org' };
    default:
      if (ERROR_STATUS[code] === undefined) throw new ConformanceError('unknown_code', `${code} is not a gateway code of standard 11.4`);
      return gateway(503, -32603, { retry_after: 'optional' });
  }
}

/**
 * One message the gateway holds, as ListTasks sees it from the caller (contract 1.3, E74): its label, who sent it (the caller or
 * someone else), to whom (the being whose interface is called, or another), its `content.type`, its conversation, whether the
 * caller's sent box shows it (absent: true), and the state and `status.timestamp` its Task has (null: none). Rows are in
 * acceptance order, oldest first.
 */
export interface A2aListRow {
  id: string;
  sender: 'caller' | 'other';
  recipient: 'this_being' | 'other_being';
  type: string;
  context: string;
  sent_box?: boolean;
  state: string;
  timestamp: string | null;
}

/** E74: at most this many of the caller's requests are read by one ListTasks call, and pageSize is capped at it. */
export const A2A_LIST_TASKS_MAX = 20;
const A2A_TASK_STATES = ['TASK_STATE_SUBMITTED', 'TASK_STATE_WORKING', 'TASK_STATE_COMPLETED', 'TASK_STATE_FAILED', 'TASK_STATE_CANCELED', 'TASK_STATE_INPUT_REQUIRED', 'TASK_STATE_REJECTED', 'TASK_STATE_AUTH_REQUIRED'];

export type A2aListAnswer = { tasks: string[]; page_size: number; next_page: boolean } | { code: number };

/**
 * Standard 12.2.4 (contract 1.3, E74): what one ListTasks call returns, without a pageToken. The tasks are the caller's own requests
 * to this being that its sent box shows, newest first; contextId filters them; at most A2A_LIST_TASKS_MAX of them are read, and of
 * those read, status and statusTimestampAfter keep the matching ones (a task with no timestamp fails statusTimestampAfter) until
 * pageSize are kept. pageSize absent or null is A2A_LIST_TASKS_MAX, 1 to 100 is clamped to it, anything else is -32602; a status
 * of UNRECOGNIZED or TASK_STATE_UNSPECIFIED (or empty) is no filter, any other non-TaskState is -32602; contextId must be a
 * conversation ID and statusTimestampAfter an ISO 8601 instant, else -32602; a tenant is -32602. `next_page` is whether a request
 * is left that was not read (the answer then carries a non-empty nextPageToken).
 */
export function a2aListTasks(rows: A2aListRow[], params: { [key: string]: Json }): A2aListAnswer {
  const unset = (v: Json | undefined): boolean => v === undefined || v === null || v === '';
  const refused = { code: -32602 };
  if (!unset(params.tenant)) return refused;
  if (!unset(params.pageToken)) throw new ConformanceError('invalid_case', 'a ListTasks case carries no pageToken: tokens are opaque');
  const { contextId, status, pageSize, statusTimestampAfter: since, includeArtifacts } = params;
  if (!unset(contextId) && (typeof contextId !== 'string' || !/^cnv_[A-Za-z0-9_-]{8,64}$/.test(contextId))) return refused;
  if (!unset(status) && (typeof status !== 'string' || (!['UNRECOGNIZED', 'TASK_STATE_UNSPECIFIED'].includes(status) && !A2A_TASK_STATES.includes(status)))) return refused;
  if (!unset(pageSize) && (typeof pageSize !== 'number' || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100)) return refused;
  if (!unset(since) && (typeof since !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(since) || Number.isNaN(Date.parse(since)))) return refused;
  if (includeArtifacts !== undefined && includeArtifacts !== null && typeof includeArtifacts !== 'boolean') return refused;
  const size = unset(pageSize) ? A2A_LIST_TASKS_MAX : Math.min(A2A_LIST_TASKS_MAX, pageSize as number);
  const wanted = unset(status) || status === 'UNRECOGNIZED' || status === 'TASK_STATE_UNSPECIFIED' ? null : status;
  const after = unset(since) ? null : Date.parse(since as string);
  const candidates = rows
    .filter((r) => r.sender === 'caller' && r.recipient === 'this_being' && r.type === 'request' && r.sent_box !== false && (unset(contextId) || r.context === contextId))
    .reverse();
  const tasks: string[] = [];
  let read = 0;
  for (const row of candidates) {
    if (tasks.length >= size || read >= A2A_LIST_TASKS_MAX) break;
    read += 1;
    if (wanted !== null && row.state !== wanted) continue;
    if (after !== null && (row.timestamp === null || Date.parse(row.timestamp) < after)) continue;
    tasks.push(row.id);
  }
  return { tasks, page_size: size, next_page: read < candidates.length };
}

/** Standard 12.2.3: `A2A-Version` is accepted as `1.0` or `1.0.` and digits; anything else, absent or empty included, is refused. */
export function a2aVersionAccepted(header: string | null): boolean {
  return header !== null && /^1\.0(\.[0-9]+)?$/.test(header);
}

/** Standard 12.2.5: `message.messageId` is 1 to 256 UTF-16 code units (a JavaScript string's `length`, so an astral character counts 2). */
export function a2aMessageIdProblem(messageId: string): 'message_id_length' | null {
  return messageId.length >= 1 && messageId.length <= 256 ? null : 'message_id_length';
}

/** Standard 12.2.9: `error.data`, an array holding one ErrorInfo with exactly `@type`, `reason` and `domain`; null for an error that carries none. */
export function a2aErrorData(reason: string | null, domain: string): Json {
  return reason === null ? null : [{ '@type': 'type.googleapis.com/google.rpc.ErrorInfo', reason, domain }];
}

/** Standard 12.2.5: the idempotency key a `messageId` makes. */
export function a2aIdempotencyKey(messageId: string): string {
  const direct = `a2a.${messageId}`;
  if (/^[A-Za-z0-9_.:-]{8,128}$/.test(direct)) return direct;
  return `a2a.h.${base64url(sha256(Buffer.from(messageId, 'utf8')))}`;
}

/** Standard 12.2.8: every metadata key sits under this prefix; the suffixes by where they appear. */
export const A2A_META_PREFIX = 'org.openmessaging.';
export const A2A_META_KEYS: Readonly<Record<string, readonly string[]>> = {
  message: ['grant_ref', 'taint'],
  task: ['conversation_id', 'dead_letter_reason', 'delivery_state', 'grant_ref', 'message_id', 'recipient', 'taint'],
  artifact: ['message_id', 'sender', 'type'],
  status_message: ['message_id', 'sender', 'type'],
};

/** Standard 12.2.7: the reference bound of a blocking SendMessage, seconds; `configured` null is unset. */
export const A2A_BLOCK_DEFAULT = 20;
export const A2A_BLOCK_MAX = 90;
export function a2aBlockSeconds(configured: number | null): number {
  if (configured === null) return A2A_BLOCK_DEFAULT;
  return Math.min(A2A_BLOCK_MAX, Math.max(0, configured));
}

function checkA2aFile(file: string, data: Obj): CaseResult[] {
  const results: CaseResult[] = [];
  const push = (name: string, failures: string[]): void => void results.push({ file, name, kind: 'a2a', ok: failures.length === 0, failures });
  const list = (key: string): Obj[] => (Array.isArray(data[key]) ? data[key].filter(isObject) : []);
  const expectEqual = (failures: string[], what: string, got: unknown, pinned: unknown): void => {
    const canon = (v: unknown): string => jcs((v === undefined ? null : v) as Json);
    if (canon(got) !== canon(pinned)) failures.push(`${what}: computed ${JSON.stringify(got)}, pinned ${JSON.stringify(pinned ?? null)}`);
  };

  const seenStates = new Set<string>();
  const seenReasons = new Set<string>();
  for (const entry of list('states')) {
    const name = str(entry.name) ?? '(unnamed)';
    const failures: string[] = [];
    const rows = entry.rows;
    if (!isObject(rows) || typeof rows.delivery_state !== 'string' || typeof rows.reports !== 'number' || typeof rows.other_replies !== 'number') {
      push(name, ['a state entry has `rows` with `delivery_state`, `dead_letter_reason`, `reports` and `other_replies`']);
      continue;
    }
    try {
      const at = (v: unknown): string | null => (typeof v === 'string' ? v : null);
      const got = a2aTask({
        delivery_state: rows.delivery_state,
        dead_letter_reason: typeof rows.dead_letter_reason === 'string' ? rows.dead_letter_reason : null,
        reports: rows.reports,
        other_replies: rows.other_replies,
        ...(typeof rows.declines === 'number' ? { declines: rows.declines } : {}),
        ...(typeof rows.typed_decline === 'boolean' ? { typed_decline: rows.typed_decline } : {}),
        report_at: at(rows.report_at),
        other_reply_at: at(rows.other_reply_at),
        decline_at: at(rows.decline_at),
        dead_letter_at: at(rows.dead_letter_at),
        processed_at: at(rows.processed_at),
        now: at(rows.now),
      });
      expectEqual(failures, 'state', got.state, entry.state);
      expectEqual(failures, 'status_message', got.status_message, entry.status_message);
      expectEqual(failures, 'timestamp_from', got.timestamp_from, entry.timestamp_from);
      expectEqual(failures, 'artifacts', got.artifacts, entry.artifacts);
      if (A2A_NEVER_PRODUCED.includes(got.state)) failures.push(`${got.state} is never produced`);
      seenStates.add(rows.delivery_state);
      if (typeof rows.dead_letter_reason === 'string') seenReasons.add(rows.dead_letter_reason);
    } catch (error) {
      if (!(error instanceof ConformanceError)) throw error;
      failures.push(`${error.reason}: ${error.message}`);
    }
    push(name, failures);
  }
  if (Array.isArray(data.states)) {
    const missing = [...DELIVERY_STATES.filter((s) => !seenStates.has(s)), ...DEAD_LETTER_REASONS.filter((r) => !seenReasons.has(r))];
    push('states_cover_every_delivery_state_and_reason', missing.length === 0 ? [] : [`no state case for ${missing.join(', ')}`]);
    push('never_produced', jcs((Array.isArray(data.never_produced) ? [...data.never_produced].sort() : null) as Json) === jcs(A2A_NEVER_PRODUCED) ? [] : ['the never-produced states differ from standard 12.2.6']);
  }

  if (isObject(data.errors)) {
    const errors = data.errors;
    for (const entry of Array.isArray(errors.codes) ? errors.codes.filter(isObject) : []) {
      const name = str(entry.name) ?? '(unnamed)';
      const failures: string[] = [];
      const code = A2A_CODES[name];
      if (code === undefined) failures.push(`${name} is not an error of standard 12.2.9`);
      else {
        expectEqual(failures, 'code', code, entry.code);
        expectEqual(failures, 'reason', a2aReason(name), entry.reason ?? null);
      }
      push(`error_${name.replace(/\s+/g, '_')}`, failures);
    }
    push('error_codes_cover_the_table', jcs((Array.isArray(errors.codes) ? errors.codes.filter(isObject).map((e) => str(e.name) ?? '').sort() : []) as Json) === jcs(Object.keys(A2A_CODES).sort()) ? [] : ['the listed errors differ from the table of standard 12.2.9']);
    push('error_never_answered', jcs((Array.isArray(errors.never_answered) ? errors.never_answered : null) as Json) === jcs([]) ? [] : ['standard 12.2.9: every code of the table is answered (-32003 by the push config methods, E72)']);
  }

  for (const entry of list('methods')) {
    const name = str(entry.name) ?? '(unnamed)';
    const failures: string[] = [];
    if (typeof entry.method !== 'string' || typeof entry.situation !== 'string') {
      push(name, ['a method entry has `method`, `situation` and `answer`']);
      continue;
    }
    try {
      expectEqual(failures, 'answer', a2aMethodAnswer(entry.method, entry.situation), entry.answer ?? null);
    } catch (error) {
      if (!(error instanceof ConformanceError)) throw error;
      failures.push(`${error.reason}: ${error.message}`);
    }
    push(name, failures);
  }

  // Contract 1.3 (E74): what ListTasks lists, from the rows the gateway holds.
  for (const entry of list('list_tasks')) {
    const name = str(entry.name) ?? '(unnamed)';
    const failures: string[] = [];
    if (!Array.isArray(entry.requests) || !isObject(entry.params) || !isObject(entry.answer)) {
      push(name, ['a list_tasks entry has `requests`, `params` and `answer`']);
      continue;
    }
    try {
      expectEqual(failures, 'answer', a2aListTasks(entry.requests as unknown as A2aListRow[], entry.params), entry.answer);
    } catch (error) {
      if (!(error instanceof ConformanceError)) throw error;
      failures.push(`${error.reason}: ${error.message}`);
    }
    push(name, failures);
  }

  const refused = new Set<string>();
  for (const entry of list('refusals')) {
    const name = str(entry.name) ?? '(unnamed)';
    const failures: string[] = [];
    if (typeof entry.gateway_code !== 'string' || (entry.method_kind !== 'send' && entry.method_kind !== 'task')) {
      push(name, ['a refusal entry has `gateway_code` and `method_kind` (send or task)']);
      continue;
    }
    try {
      const got = a2aRefusal(entry.gateway_code, entry.method_kind);
      refused.add(entry.gateway_code);
      for (const key of ['http_status', 'rpc_code', 'www_authenticate', 'retry_after', 'reason', 'domain'] as const) expectEqual(failures, key, got[key], entry[key]);
    } catch (error) {
      if (!(error instanceof ConformanceError)) throw error;
      failures.push(`${error.reason}: ${error.message}`);
    }
    push(name, failures);
  }
  if (Array.isArray(data.refusals)) {
    const missing = Object.keys(ERROR_STATUS).filter((c) => !DECISION_CODES.includes(c) && !refused.has(c));
    push('refusals_cover_every_gateway_code', missing.length === 0 ? [] : [`no refusal case for ${missing.join(', ')}`]);
  }

  if (isObject(data.metadata)) {
    const failures: string[] = [];
    const meta = data.metadata;
    expectEqual(failures, 'prefix', A2A_META_PREFIX, meta.prefix);
    for (const [where, keys] of Object.entries(A2A_META_KEYS)) expectEqual(failures, `${where} keys`, keys, Array.isArray(meta[where]) ? [...meta[where]].sort() : null);
    expectEqual(failures, 'taint_default', true, meta.taint_default);
    push('metadata_keys', failures);
  }

  for (const entry of list('versions')) {
    const name = str(entry.name) ?? '(unnamed)';
    const header = entry.header === null ? null : str(entry.header);
    push(name, header === undefined || typeof entry.accepted !== 'boolean' ? ['a version entry has `header` (a string, or null for an absent header) and `accepted`'] : a2aVersionAccepted(header) === entry.accepted ? [] : [`A2A-Version ${JSON.stringify(header)} is ${a2aVersionAccepted(header) ? 'accepted' : 'refused'}, the pin says ${String(entry.accepted)}`]);
  }

  for (const entry of list('idempotency_keys')) {
    const name = str(entry.name) ?? '(unnamed)';
    const id = str(entry.message_id);
    if (id === undefined) {
      push(name, ['an idempotency key entry has `message_id` and `key`']);
      continue;
    }
    const problem = a2aMessageIdProblem(id);
    if (typeof entry.reason === 'string') {
      push(name, problem === entry.reason && entry.key === undefined ? [] : [problem === null ? `was accepted but must be refused with ${entry.reason}` : `refused with ${problem}, the pin is ${entry.reason} (and a refused messageId has no key)`]);
      continue;
    }
    if (problem !== null) {
      push(name, [`${problem}: a messageId of ${id.length} UTF-16 code units is refused, so it makes no key`]);
      continue;
    }
    const key = a2aIdempotencyKey(id);
    push(name, key === entry.key ? [] : [`computed key ${key}, the pin is ${String(entry.key)}`]);
  }

  for (const entry of list('error_data')) {
    const name = str(entry.name) ?? '(unnamed)';
    const failures: string[] = [];
    const source = entry.source;
    try {
      if (!isObject(source)) throw new ConformanceError('invalid_source', 'an error_data entry has a `source`: { error } or { gateway_code, method_kind }');
      let code: number;
      let expected: Json;
      if (typeof source.error === 'string') {
        const known = A2A_CODES[source.error];
        if (known === undefined) throw new ConformanceError('invalid_source', `${source.error} is not an error of standard 12.2.9`);
        code = known;
        expected = a2aErrorData(a2aReason(source.error), 'a2a-protocol.org');
      } else if (typeof source.gateway_code === 'string' && (source.method_kind === 'send' || source.method_kind === 'task')) {
        const refusal = a2aRefusal(source.gateway_code, source.method_kind);
        code = refusal.rpc_code;
        expected = a2aErrorData(refusal.reason, refusal.domain);
      } else {
        throw new ConformanceError('invalid_source', 'an error_data entry has a `source`: { error } or { gateway_code, method_kind }');
      }
      expectEqual(failures, 'rpc_code', code, entry.rpc_code);
      expectEqual(failures, 'data', expected, entry.data ?? null);
    } catch (error) {
      if (!(error instanceof ConformanceError)) throw error;
      failures.push(`${error.reason}: ${error.message}`);
    }
    push(`error_data_${name}`, failures);
  }

  push('silent_complete_seconds', data.silent_complete_seconds === A2A_SILENT_COMPLETE_SECONDS ? [] : [`the grace is ${A2A_SILENT_COMPLETE_SECONDS} seconds (12.2.6, E67), the pin is ${String(data.silent_complete_seconds)}`]);

  if (isObject(data.blocking)) {
    const blocking = data.blocking;
    const failures: string[] = [];
    expectEqual(failures, 'default_seconds', A2A_BLOCK_DEFAULT, blocking.default_seconds);
    expectEqual(failures, 'max_seconds', A2A_BLOCK_MAX, blocking.max_seconds);
    push('blocking_bound', failures);
    for (const entry of Array.isArray(blocking.cases) ? blocking.cases.filter(isObject) : []) {
      const name = str(entry.name) ?? '(unnamed)';
      const configured = entry.configured === null ? null : typeof entry.configured === 'number' ? entry.configured : undefined;
      push(name, configured === undefined ? ['a blocking case has `configured` (seconds, or null for unset) and `seconds`'] : a2aBlockSeconds(configured) === entry.seconds ? [] : [`computed ${a2aBlockSeconds(configured)} seconds, the pin is ${String(entry.seconds)}`]);
    }
  }
  return results;
}

// ---------------------------------------------------------------------------------------------
// Command line
// ---------------------------------------------------------------------------------------------

const KIT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'conformance');
export const DEFAULT_FIXTURE = join(KIT_DIR, 'messages.json');
/** The whole kit: the message IDs, the Agent Card profile, the HTTP binding and the A2A task mapping. */
export const DEFAULT_FIXTURES = ['messages.json', 'card.json', 'http-binding.json', 'a2a-task.json'].map((f) => join(KIT_DIR, f));

export function run(argv: string[], out: (line: string) => void = console.log): number {
  const verbose = argv.includes('--verbose');
  const args = argv.filter((a) => a !== '--verbose');
  if (args.includes('--help') || args.includes('-h')) {
    out('usage: conformance-check [--verbose] [fixtures.json ...]   (default: every file of fixtures/conformance)');
    out('       conformance-check --id envelope.json              print the message ID of one envelope file');
    return 0;
  }
  if (args[0] === '--id') {
    if (args.length !== 2) {
      out('usage: conformance-check --id envelope.json');
      return 2;
    }
    try {
      const envelope = parseStrict(readFileSync(args[1] as string, 'utf8'));
      const problems = checkEnvelope(envelope).filter((p) => p.reason !== 'id_mismatch' && p.reason !== 'id_shape');
      out(computeMessageId(envelope));
      for (const p of problems) out(`warning ${p.reason}: ${p.message}`);
      return problems.length === 0 ? 0 : 1;
    } catch (error) {
      out(`error: ${error instanceof ConformanceError ? `${error.reason}: ${error.message}` : (error as Error).message}`);
      return 2;
    }
  }
  const files = (args.length > 0 ? args : DEFAULT_FIXTURES).map((f) => resolve(f));
  let total = 0;
  let failed = 0;
  let valid = 0;
  let rejects = 0;
  let cards = 0;
  let http = 0;
  let a2a = 0;
  for (const file of files) {
    for (const result of checkFile(file)) {
      total++;
      if (result.kind === 'valid') valid++;
      else if (result.kind === 'reject') rejects++;
      else if (result.kind === 'card') cards++;
      else if (result.kind === 'a2a') a2a++;
      else http++;
      if (!result.ok) failed++;
      if (!result.ok) {
        out(`FAIL ${result.name}  (${file})`);
        for (const f of result.failures) out(`     ${f}`);
      } else if (verbose) {
        out(`ok   ${result.name}${result.id ? `  ${result.id}` : ''}`);
      }
    }
  }
  out(`${failed === 0 ? 'PASS' : 'FAIL'}: ${total - failed} of ${total} cases conform (${valid} IDs recomputed, ${rejects} reject cases, ${cards} card cases, ${http} HTTP-binding cases, ${a2a} A2A task cases) in ${files.length} file${files.length === 1 ? '' : 's'}`);
  return failed === 0 ? 0 : 1;
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = run(process.argv.slice(2));
}
