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

- The edition identifies the text. The contract version identifies the wire rules. The Standard 1.0 candidate
  describes Contract 1.5. A new edition alone never changes the version in a message or an HTTP header.
- Section 13 governs contract versions. Additive changes are minors, including new administrative operations.
  A change to an existing message ID, canonical form, hashed field or state meaning requires a major.
  Released contracts never change in place.
- Each revision has a dated changelog entry. The maintainer records the decision to leave draft there.
  Publishing a contract does not declare the edition final.

## Outstanding items

[ERRATA.md](docs/standard/ERRATA.md) records the disposition of each remaining item. Section 10.3 makes typed
intake optional. A2A push delivery is outside the first edition.

## Changing this file

A change to governance is proposed and accepted like any other change, and recorded in the changelog.
