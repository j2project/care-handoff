<img src="public/favicon.svg" width="56" alt="">

# Care Handoff

[![Check and publish](https://github.com/j2project/care-handoff/actions/workflows/check.yml/badge.svg?branch=main)](https://github.com/j2project/care-handoff/actions/workflows/check.yml)

An AI assistant hands a health plan member to a care coordinator, and the member doesn’t have to explain anything twice.

**[Try it](https://j2project.github.io/care-handoff/)** · [Technical specification](docs/technical-specification.md) · [Design decisions](docs/design-decisions.md) · [Release notes](docs/releases/1.2.0.md)

![The member’s chat beside the care coordinator’s desk](docs/images/start.png)

> Demonstration with made-up data. Not for clinical use.

## The problem

You spend ten minutes explaining a bill to a chatbot. Then a person joins and asks, “How can I help you today?”

That moment is where trust in an AI assistant is usually lost. The assistant may have done good work, but the person who takes over can’t see it, and the member pays for the gap by starting again.

## What I designed

When the assistant reaches the edge of what it knows, it writes a short summary. The member reads it first, clears anything they’d rather keep private, and decides whether to share it. The coordinator sees what was asked in the member’s own words, what was already explained, and what the assistant couldn’t confirm. That last question has to be answered before the case can close.

If the member mentions something urgent, such as chest pressure, a fixed rule stops the assistant and alerts a nurse, even if a coordinator is already in the chat. The AI’s own judgment plays no part in it. Someone who mentions self-harm sees 988 as well as 911.

![The coordinator’s view, with what the member already explained and one question the AI couldn’t confirm](docs/images/waiting.png)

## See it in two minutes

1. Choose **A surprise bill** and send the two suggested messages.
2. Choose **Bring in Amara**. Clear the fact about the directory if you like, then share.
3. As the coordinator, join the chat, answer the open question, and close with a next step.
4. Start again with **An urgent symptom** and watch what the assistant does.

## What this shows

| Skill | Where to look |
|---|---|
| Finding the real problem | One question judges the design: did you have to repeat yourself? See [design decisions](docs/design-decisions.md) |
| Deciding where AI must stop | Urgent words are caught by a rule a clinician could read and own. See `src/domain.ts` |
| Making consent hard to skip | The coordinator’s screen accepts only a summary the member agreed to. The code won’t compile otherwise |
| Designing one case for two people | Two views of one state. On a phone they become tabs, and the hidden side says when something is new |

## Run it

You need Node 22 or newer. There’s no account to create and no key to add.

```console
npm ci
npm run dev
```

`npm run check` runs everything: formatting, types, lint, unit tests, the build and the browser tests. The browser tests look for WCAG 2.2 AA problems in light and dark, and they check the layout at five widths from 320 to 1440 px. They use the Chrome on your computer.

## Limits

- The assistant follows a script. This shows how a handoff should work, not how well a model would do.
- Members and care teams haven’t tested it.
- The urgent words are a short sample. A real list has to come from clinicians.
- The member can’t type while they wait for a person to join, so nothing urgent can be caught in that gap. The screen tells them to call 911 in an emergency, and a real version has to do better.
- Automated accessibility checks pass, but nobody has gone through it with a screen reader yet.

## Related work

The parts come from [Healthcare AI Components](https://github.com/j2project/healthcare-ai-components), which four prototypes share. See more at [j2pro.net/portfolio](https://j2pro.net/portfolio/).

## Credits

Designed and directed by Julian Gutierrez, built with AI coding tools, reviewed and tested. MIT license. Fonts: Inter and Space Grotesk, under the SIL Open Font License.
