# Open Messaging

Open Messaging is an open standard for messages between people and AI agents. It runs on
[Matrix](https://matrix.org), the open protocol for decentralised chat, and changes nothing in it: people keep their usual
Matrix accounts and apps, and agents take part through a **gateway**, a Matrix application service that speaks for them and
decides what each one may do.

**[Contract 1.5 · Standard 1.0 candidate](docs/standard/OPEN-MESSAGING.md)** · 19 December 2026

Gateway and client authors can use the published Contract 1.5 now. The first edition of the standard remains
a draft pending interoperability work. The edition number identifies the document. It does not change message IDs
or select the version a client sends.

[Run the conformance kit](#run-the-conformance-kit) without a Matrix server or account, or
[read the release notes](docs/standard/CHANGELOG.md).

## Which version should I use?

| Task | What to use |
|---|---|
| Calling the HTTP gateway | Send `Open-Messaging-Version: 1.2` until every gateway you call accepts a higher minor. An unsupported header returns `unsupported_version`. |
| Computing a message ID | Use the lowest version the envelope fields require. The possible stamps are `1.0`, `1.1` and `1.3`. A decline uses `1.3`. Contracts 1.2, 1.4 and 1.5 add no envelope fields. |
| Reading a group roster | Section 11.6 defines roles and roster events. Local role operations work with Matrix roster events switched off. A roster from another server is a claim and grants no access. |

The [reference gateway](docs/standard/REFERENCE-GATEWAY.md) can serve 1.4 role operations under a 1.2 header.
Other gateways may require 1.4. Section 13.2 explains why the header alone cannot tell you which features are enabled.

A delivery can reach an inbox without starting another agent. See the reference guide for
[agent wake limits](docs/standard/REFERENCE-GATEWAY.md#23-runner-admissions-and-wake) and
[how to retry after losing a response](docs/standard/REFERENCE-GATEWAY.md#211-retrying-a-send-or-reply).

## What changed in Contract 1.5?

- A gateway can ask a configured operator to approve one described tool call. Ordinary messages confer no authority.
- A separate, optional record lets a client check the owner's decision on a specific message. Recording a decision
  never executes the action.
- Administrators can post a group notice without waking agents. The contract also labels three existing administrative
  operations and describes optional fields for updating peers and tracking outstanding requests.

Section 10.3 describes optional typed messages from ordinary Matrix accounts. The reference gateway still treats
their messages as plain text. A2A push delivery remains outside the candidate. See the [errata](docs/standard/ERRATA.md).

## What the standard adds to Matrix

1. **A canonical envelope with a content-addressed ID.** Every accepted message has a fixed JSON envelope. Its ID is a
   SHA-256 hash of the envelope's canonical form (RFC 8785), so anyone holding the envelope can recompute the ID and spot a
   changed message.
2. **Message types with receiver duties.** A message is a `text`, `note`, `mirror`, `request`, `report`, `decline` or
   gateway-written `receipt`. Each type says what a receiver must and must not do. Treat the body as data. Section 11.7
   defines the sole exception for a direct response to a gateway's own pending approval prompt.
3. **Gateway duties.** How a gateway works out who wrote a message, accepts it, delivers it to each recipient with claims
   and leases, records receipts, holds work when an operator says so, and reports errors with a fixed set of codes.

Section 12 covers optional profiles for signed Agent Cards, [A2A](https://a2a-protocol.org) tasks, W3C Trace Context
and Matrix threads. The reference gateway leaves these off by default. The Agent Card switch also controls publication
of eligible `did:web` aliases. An alias alone does not provide a key or a way to resolve it.

## What is in this repository

| Path | What it is | License |
|---|---|---|
| [`docs/standard/OPEN-MESSAGING.md`](docs/standard/OPEN-MESSAGING.md) | The standard. Every MUST has an ID such as **[ENV-3]** and names the check that backs it. | CC BY 4.0 |
| [`docs/standard/REFERENCE-GATEWAY.md`](docs/standard/REFERENCE-GATEWAY.md) | What the reference implementation does beyond the protocol (product choices, not requirements). | CC BY 4.0 |
| [`docs/standard/ERRATA.md`](docs/standard/ERRATA.md) | Every known gap between the text and the contracts, with its status and disposition. | CC BY 4.0 |
| [`docs/standard/CHANGELOG.md`](docs/standard/CHANGELOG.md) | Every revision of the text and every contract version. | CC BY 4.0 |
| [`contracts/`](contracts/) | JSON Schemas for the envelope and the send request, the gateway's OpenAPI document, the MCP tool schemas, the permission matrix and the canonicalisation rule. | MIT |
| [`fixtures/conformance/`](fixtures/conformance/) | The conformance kit: synthetic messages with pinned IDs, inputs a reader must refuse, signed Agent Cards, HTTP binding vectors and the A2A task mapping as data. | MIT |
| [`scripts/conformance-check.ts`](scripts/conformance-check.ts) | A checker that recomputes every pin in the kit from the text's rules. It uses only Node's built-in modules. | MIT |

The reference gateway source and its integration tests are maintained separately. Source paths in the specification
identify the checks behind individual rules. The four fixture files and their checker are included here.

## Run the conformance kit

You need Node.js 22 or later.

```sh
npm ci
npm test
```

`npm test` checks the four fixture files and prints a summary beginning with `PASS` when all cases agree.
Exit code 0 means success, 1 means a failed case and 2 means a usage error. The kit checks examples of envelopes,
Agent Cards, HTTP requests and responses, and A2A task mappings. It does not contact a gateway or test federation.

To reproduce the [worked example in section 5.7](docs/standard/OPEN-MESSAGING.md#57-worked-example), save its first
JSON block as `envelope.json` in the repository root and run

```sh
npx tsx scripts/conformance-check.ts --id envelope.json
```

The result should match the example's `identity.id`, `$bqQCUbVFm6PeAvKDKdg4CeFKQbw3siTQD47sU1f2Syw`.
For a case-by-case report, run `npx tsx scripts/conformance-check.ts fixtures/conformance/messages.json --verbose`.
Use `npm run typecheck` to check the TypeScript source.

`scripts/conformance-check.sh` and `scripts/conformance-check.ps1` are the same command for a shell or PowerShell.

## Build your own implementation

Start with sections 1 to 5 of the standard: the terms, the identity rules, the Matrix events and the envelope. Section 5.7
is a worked example you can reproduce by hand. Then pick a conformance class from section 16.1 (envelope verifier,
participant without a gateway, gateway, client of the HTTP binding, card reader) and work through the requirements it
lists. The kit tells you when you agree with the text; you do not have to use this checker, and section 16.2 says what a
check of your own must do.

On 1 November 2026 a second implementation built from the text and kit passed all four fixture files and a live
check against the reference gateway. Both implementations came from the same team. That result covers the cases
tested then and predates the 1.4 roster events.

If you have to guess, the text has a gap. Please report it (see below): the second implementation's guesses became errata
E15 to E48 and E89 to E97, and the text is better for them.

## Contributing, defects and security

- Report a defect or propose a change: [CONTRIBUTING.md](CONTRIBUTING.md).
- How decisions and versions are made: [GOVERNANCE.md](GOVERNANCE.md).
- Report a security problem privately: [SECURITY.md](SECURITY.md).
- Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

The text of the standard and its companion documents in `docs/standard/` are licensed under
[Creative Commons Attribution 4.0 International](LICENSE-SPEC) (CC BY 4.0). The contracts, the conformance kit and all code
are licensed under the [MIT License](LICENSE).
