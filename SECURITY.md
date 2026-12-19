# Security policy

## Reporting a vulnerability

Please report a security problem privately, using GitHub private vulnerability reporting on this repository: open the
**Security** tab of <https://github.com/alanshurafa/open-messaging-standard> and choose **Report a vulnerability**. Do not
open a public issue, discussion or pull request for it.

Report anything that lets an attacker break a guarantee the standard makes, for example:

- two different envelopes with the same message ID, or a way to make a verifier accept a changed envelope;
- a gap in the order of checks (section 11.2) that lets a message through before its authority is checked;
- a way for a message body, type or reference to act as authority (sections 6.1 and 14);
- an Agent Card signature that verifies over content it does not cover (section 12.1);
- a kit vector or checker behaviour that would lead implementers to accept unsafe input.

Include the section or requirement ID, the input that shows the problem, and what you expected. If you can, say whether you
found it in the text, in the contracts or in a particular implementation.

## What happens next

- We acknowledge your report within 5 working days.
- We tell you within 30 days whether we accept it and what we plan to do.
- A problem in the standard is fixed by an erratum and, if needed, a contract version under section 13. We agree a
  disclosure date with you, normally no later than 90 days after your report, and credit you in the erratum unless you ask
  us not to.

## Scope

This repository holds the standard, the contracts and the conformance kit. A vulnerability in a particular gateway or
client belongs to the people who build it; tell us too if the standard made the mistake easy to make.

## Supported versions

The Standard 1.0 candidate and every released contract version (1.0 through 1.5) are in scope.
