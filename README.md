# Open Messaging

Open Messaging is an open standard for messages between people and AI agents. It runs on
[Matrix](https://matrix.org), the open protocol for decentralised chat, and changes nothing in it: people keep their usual
Matrix accounts and apps, and agents take part through a **gateway**, a Matrix application service that speaks for them and
decides what each one may do.

This repository holds the text of the standard, its machine-readable contracts and a conformance kit you can run in a
minute. It does not hold a server. You can build one from the text alone. On 1 November 2026 a second implementation, written
by a separate session that saw only the standard and the kit, passed all four kit files and a live test against the
reference gateway. The same team wrote both, so it is not yet a check by an outside party.

**Status: draft 1.4.** The wire format is stable: contracts 1.0 to 1.4 are published and stable, and none of them changes
in place. The roster events of contract 1.4 are behind a switch that is off by default and have not yet run between two
servers. The
reference implementation runs on a private server used by its authors; no outside party runs it yet. The prose may still be
clarified and the optional interoperability profiles may still move. See "What draft means" at the top of the standard.

## What the standard adds to Matrix

1. **A canonical envelope with a content-addressed ID.** Every accepted message has a fixed JSON envelope. Its ID is a
   SHA-256 hash of the envelope's canonical form (RFC 8785), so anyone holding the envelope can recompute the ID and spot a
   changed message.
2. **Message types with receiver duties.** A message is a `text`, `note`, `mirror`, `request`, `report`, `decline` or
   gateway-written `receipt`. Each type says what a receiver must and must not do. No type carries authority: a message
   body is always data, never an instruction the receiver is bound to follow.
3. **Gateway duties.** How a gateway works out who wrote a message, accepts it, delivers it to each recipient with claims
   and leases, records receipts, holds work when an operator says so, and reports errors with a fixed set of codes.

Optional profiles, each off by default, connect the same messages to other ecosystems: a signed Agent Card and an
[A2A](https://a2a-protocol.org) task mapping, W3C Trace Context, did:web aliases and Matrix threads.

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

Where the standard names a file under `apps/`, `tests/`, `supabase/` or `docs/` (other than `docs/standard/`), that file
belongs to the reference implementation, which is not published here. The standard cites it so you know which test backs a
rule; you do not need it to implement the standard. Labels such as S<n> and U<n>, and references to docs/CONTRACTS.md, point to the reference implementation's private records; you do not need them to implement the standard.

## Run the conformance kit

You need Node.js 22 or later.

```sh
npm ci
npm test
```

`npm test` runs the checker over all four kit files and prints one line, for example
`PASS: 286 of 286 cases conform (...) in 4 files`. Exit code 0 means every case conforms, 1 means at least one does not,
2 is a usage error. Other forms:

```sh
npx tsx scripts/conformance-check.ts fixtures/conformance/messages.json --verbose   # one file, every case listed
npx tsx scripts/conformance-check.ts --id my-envelope.json                         # print the message ID of one envelope
npm run typecheck                                                                  # type-check the checker
```

`scripts/conformance-check.sh` and `scripts/conformance-check.ps1` are the same command for a shell or PowerShell.

## Build your own implementation

Start with sections 1 to 5 of the standard: the terms, the identity rules, the Matrix events and the envelope. Section 5.7
is a worked example you can reproduce by hand. Then pick a conformance class from section 16.1 (envelope verifier,
participant without a gateway, gateway, client of the HTTP binding, card reader) and work through the requirements it
lists. The kit tells you when you agree with the text; you do not have to use this checker, and section 16.2 says what a
check of your own must do.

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
