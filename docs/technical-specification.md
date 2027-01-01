# Technical specification: Care Handoff

Version 1.2.2. A prototype on made-up data. Not for clinical use.

## 1. Purpose and scope

Show how an AI assistant can hand a health plan member to a care coordinator without making the member explain anything twice.

**In scope:** the member’s chat, the member’s review of the summary, the coordinator’s desk, the urgent stop, and closing the case.

**Out of scope:** a live AI model, sign-in, real records, phone calls, storage, and routing between several coordinators.

## 2. Requirements

| ID | The app must | Checked by |
|---|---|---|
| H1 | Send nothing to a coordinator until the member agrees | Unit test, and a type that only consent can create |
| H2 | Leave out every fact the member removed, from the summary and from everything the coordinator can send, and keep it out if the member goes back | Unit tests across every situation |
| H3 | Stop on urgent words, by rule, wherever the member can type: in the chat, in text added to the summary whether it’s shared or not, and with a person in the chat | Unit tests |
| H4 | Offer a person whenever the member asks for one | Unit test |
| H5 | Say so when it doesn’t understand, and not guess | Unit test |
| H6 | Keep a case open while any question is unchecked | Unit test |
| H7 | Show corrections as corrections, in the coordinator’s name | Unit and browser tests |
| H8 | Tell a phone user when the hidden side changes, and always in an emergency | Unit and browser tests |
| H9 | Never put a loader in front of urgent words | Browser test |
| H10 | Meet WCAG 2.2 AA in automated checks, in light and dark | Browser tests with axe |
| H11 | Fit 320 to 1440 px with no sideways scroll | Browser tests |
| H12 | Offer only the next steps that agree with what the coordinator found | Unit test |
| H13 | Move focus somewhere useful after a decision, and leave nothing behind after Start over | Browser tests |
| H14 | Bring in a nurse for every emergency, and never ask the member to wait for a call before calling 911 | Unit and browser tests |
| H15 | Offer 988 as well as 911 when someone mentions self-harm | Unit and browser tests |
| H16 | Show the same helper in the opening drawing as on the desk, also in an emergency | Browser test |
| H17 | Keep the keyboard’s place in the message field while the assistant works | Browser test |
| H18 | Keep the case when someone chooses the situation that is already open | Browser test |
| H19 | Put the keyboard on the emergency instruction when a case turns urgent, one Tab before the call button | Browser tests |
| H20 | Say in words, once, that the nurse should call, also when the nurse’s side is hidden | Browser test |
| H21 | Keep the newest message, such as the emergency instruction, in view when the window gets shorter or fonts come late, and leave somebody who is reading | Browser tests |
| H22 | When a case turns urgent, show the call buttons and the start of the instruction without scrolling, with no notice over them | Browser tests |

## 3. Architecture

```mermaid
flowchart LR
  M[Member view] -->|action| R[reduce: pure rules]
  D[Coordinator view] -->|action| R
  R --> S[(State)]
  S --> M
  S --> D
  C[Scenarios: made-up data] --> R
```

| Module | Job | Depends on |
|---|---|---|
| `src/domain.ts` | Types and rules. No React | Nothing |
| `src/scenarios.ts` | The three situations | Types only |
| `src/Member.tsx`, `src/Desk.tsx` | The two screens | Rules, system |
| `src/App.tsx` | Layout, phone tabs, notifications | All of the above |
| `src/system/` | J2Pro components, copied from `healthcare-ai-components` | React |

Both screens read one state and send actions to one reducer. That is why they can’t disagree about what was shared.

## 4. State

```mermaid
stateDiagram-v2
  [*] --> assisting
  assisting --> offered: asks for a person, or the assistant can’t confirm
  offered --> assisting: keeps asking
  offered --> reviewing: Bring in
  reviewing --> assisting: Not now
  reviewing --> waiting: Share
  waiting --> connected: coordinator joins
  connected --> resolved: every question checked, matching next step chosen
  assisting --> urgent: urgent words
  offered --> urgent: urgent words
  reviewing --> urgent: urgent words added, shared or not
  connected --> urgent: urgent words
```

An action that doesn’t fit the current phase changes nothing.

`Draft` and `Handoff` are different types. `Handoff` carries a private mark that only `giveConsent` adds, so code that tries to pass an unapproved draft to the coordinator doesn’t compile.

## 5. Data

All records are constants in `scenarios.ts`. Nothing is stored except the theme choice, in `localStorage`. Nothing is sent over a network.

## 6. Accessibility

- The conversation is a `log` region, so new messages should be read out.
- When a case turns urgent, the keyboard goes to the instruction in the chat, and the page moves so that it and the call buttons are on the screen.
- The chat keeps to its end when its size changes, unless somebody has scrolled up to read or has opened a source.
- A status line outside both screens tells the nurse’s side once. It is polite, so it should not interrupt the member’s instruction. The order hasn’t been checked by ear.
- Dialogs use the native `dialog` element: focus stays in, Escape closes, focus returns.
- Each status has a word and a drawing as well as a color.
- Dashed outline means “only the AI stands behind this”. A person’s words have a solid outline.
- People who ask for less motion get the same content, with no movement and no staged wait.

Not done: a pass with a real screen reader, and a test with people who use assistive technology.

## 7. Interaction

| Moment | What happens |
|---|---|
| The assistant is working | It names what it’s reading, such as “Opening: Claim summary, November 20” |
| Urgent words | No loader. The stop appears at once and takes the keyboard |
| The summary is shared, or a person joins | A notification bounces in at the bottom and leaves after six seconds |
| The case closes | A check draws itself, then a recap gives the next step |
| Another situation or screen | It glides in, in about a quarter of a second |

## 8. Tests

| Layer | Tool | What it covers |
|---|---|---|
| Rules | Vitest | H1 to H8, H12, H14, H15 |
| Whole flow, keyboard, phone tabs | Playwright | H7 to H9, H13 to H22, focus return, page titles |
| Eight views, two themes, two widths | Playwright with axe | H10 |
| Eight views at five widths | Playwright | H11, target sizes, clipped text, an explanation on every button |

Run everything with `npm run check`.

## 9. What a real version would need

- A language model behind the same `Turn` shape, with an evaluation set before release.
- Urgent-symptom rules written and owned by clinicians. The list here is a short sample.
- A way to report something urgent while they wait for a person. Here, the member can’t type in that gap.
- Sign-in, consent records, an audit log that can’t be edited, and a privacy review.
- A staffed queue, with a promise about how long people wait.
- Tests with members and coordinators, starting with the “did you have to repeat yourself” question.
