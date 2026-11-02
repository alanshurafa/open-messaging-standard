# Contributing to Open Messaging

Thank you for reading the standard closely enough to find something. Most contributions are one of four kinds. Each starts
as an issue, so the question is settled before anyone writes a pull request.

Taking part means following the [Code of Conduct](CODE_OF_CONDUCT.md). Security problems never go in a public issue: see
[SECURITY.md](SECURITY.md).

## 1. Report a defect in the text

A defect is a disagreement between the standard and a contract file, a rule the text leaves unsaid, or a place where you
had to guess to build an implementation. Open an issue with:

- the section or requirement ID (for example **[ENV-5]** or 12.2.7);
- what the text says, quoted;
- what you expected, and why;
- what you chose meanwhile, if you are building something;
- where you can, the input that shows it: an envelope, a card, a request, or a proposed kit vector.

The maintainer answers by adding an entry to [ERRATA.md](docs/standard/ERRATA.md) or by explaining why the text already
decides it. Errata are numbered once and never renumbered. Section 13.1 of the standard describes how an entry moves from
**open** to **stated** to **closed**, and the end of `ERRATA.md` gives each entry that is not closed a disposition
(accepted, deferred or declined).

## 2. Propose a kit vector

The conformance kit (`fixtures/conformance/`) pins exact bytes: canonical forms, hashes, IDs, signatures and refusal
reasons. A vector you propose should come with the value you computed and how. Run the checker on your proposed file
before you open the issue:

```sh
npx tsx scripts/conformance-check.ts path/to/your-vectors.json --verbose
```

Every file is synthetic. Never put a real credential, person, host or conversation in a vector.

## 3. Propose a contract change

The contracts in `contracts/` are versioned by the rule of section 13 of the standard:

- A fix to the words of a contract document (a description, a permission case, a paragraph of `CANONICALIZATION.md`)
  changes no version.
- Adding an optional field, an operation, an enum value or a message type is a **minor** version (1.4 next). It lands in
  the contract files, the standard's text and requirement tables, and the kit, together.
- Changing an existing message ID, the canonical form, a hashed field or the meaning of a state is a **major** version. It
  is recorded as an erratum and never made in place.

Describe the change, which of the three it is, and what an existing implementation would see. A released contract version
never changes.

## 4. Fix wording

Typos, unclear sentences and broken links can go straight to a pull request. A wording fix that changes no rule still adds
a line to the latest entry of [CHANGELOG.md](docs/standard/CHANGELOG.md).

## Pull requests

- One change per pull request, linked to the issue that agreed it.
- Change the text, the contract files and the kit in the same pull request when a change touches all three.
- Run `npm test` and `npm run typecheck`; both must pass.
- Add the CHANGELOG line.

## Licensing of contributions

By contributing you agree that your contribution is licensed under the license of the files it changes: CC BY 4.0
([LICENSE-SPEC](LICENSE-SPEC)) for the text under `docs/`, MIT ([LICENSE](LICENSE)) for the contracts, the kit and code.
