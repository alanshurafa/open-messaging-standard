# Governance

Open Messaging is a small project with one maintainer today. This file says who decides what, so that a contributor knows
how a proposal becomes part of the standard. It will change as the project grows, through the same process it describes.

## Roles

- **Maintainer.** Decides what the standard says, which contract versions are released, and when the text leaves draft.
  Moves errata between open, stated and closed (standard section 13.1), assigns each entry not closed a disposition
  (accepted, deferred or declined), merges pull requests and answers security reports.
- **Contributors.** Anyone who opens an issue, reports a defect, proposes a kit vector or sends a pull request.
- **Implementers.** Anyone building a gateway, client, verifier or card reader. An implementer's guesses are the most useful
  defect reports the project gets: the second implementation's guesses became about forty errata.

## How a change is accepted

1. It starts as an issue (see [CONTRIBUTING.md](CONTRIBUTING.md)). Discussion settles what the change is and which kind it
   is: wording, erratum, minor or major.
2. The maintainer records the decision in the issue. A defect becomes an entry in
   [ERRATA.md](docs/standard/ERRATA.md); a declined proposal says why.
3. The change lands as one pull request that updates the text, the contract files and the kit together, and adds a
   [CHANGELOG.md](docs/standard/CHANGELOG.md) entry naming the change and the commit.
4. The author of an erratum does not close it, and neither does the implementation whose guess it records. An erratum
   that records a guess closes only when the text decides it and the kit checks it.

## Versions

- The standard's version is the contract version it describes. Contract versions follow section 13 of the standard:
  additive changes are minors, anything that would change an existing message ID, the canonical form, a hashed field or
  the meaning of a state is a major, and a released version never changes.
- A revision of the text that adds no contract version keeps the version number and is named in the changelog by its date
  and commit.
- "Draft" ends when the maintainer says so, with a changelog entry.

## Decisions waiting on the maintainer

Deferred errata that need a decision rather than more work say "awaiting the maintainer's decision" in their disposition.
Today these are typed messages from participants without a gateway (E1, with E99) and A2A push delivery.

## Changing this file

A change to governance is proposed and accepted like any other change, and recorded in the changelog.
