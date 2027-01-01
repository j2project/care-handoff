# Changelog

Notable changes to Care Handoff. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [1.2.2] - 2027-01-01

### Changed

- A case that turns urgent clears any notice still on the screen, so none lies over the call button.

### Fixed

- Making the window shorter, or a font that came late, could leave part or all of the emergency instruction out of view in the chat. When its size changes, the chat now keeps to its end, unless you’ve scrolled up to read or have opened a source.
- On some laptop screens the Call 911 button started partly below the window, and on a phone held sideways the instruction could start above it. When a case turns urgent, the page now moves as little as it takes to show both.

## [1.2.1] - 2027-01-01

### Changed

- When a case turns urgent, the keyboard goes to the instruction in the chat, and one Tab further is the call button. A screen reader should read what takes the keyboard. Nobody has listened to it yet.
- The shared parts are version 1.3.0 of the library. Closing a message with the keyboard puts focus back on the control you came from, a tooltip keeps clear of the control in use where there’s room, tabs wrap on a phone, and the ring of the open tab is darker.

### Fixed

- Nothing set the emergency instruction apart for a screen reader. It was one more line in the chat.
- A screen reader wasn’t told that the nurse had an urgent case. A line that says so is now on the page, also when the nurse’s side is off screen.
- Turning a tablet, or otherwise crossing the two-column width, no longer erases what was typed or chosen and not yet sent. The side you last worked in stays in view.

## [1.2.0] - 2026-12-30

### Added

- A contributing guide, a security policy and a pull request template.

### Changed

- The shared parts are version 1.2.0 of the library. A double-click on Undo takes back one change, a message that needs an answer stays, and the second half of a double-click presses nothing new.
- Prettier formats every file, the lint rules use type information, and GitHub measures how much of the rules the unit tests run.

### Fixed

- Two messages told the coordinator that the member had checked the directory, even when the member had removed that fact. They no longer mention it.
- A fact that was removed came back after Not now. It stays removed.
- Not now ignored urgent words typed under “Anything to add?”. They now stop the assistant.
- On a phone, an emergency with a coordinator in the chat didn’t mark the nurse’s side as new.
- The summary could give “I’d like to talk to a person” as the need, although the member had said more. It uses what they said.
- Choosing the situation that was already open threw the case away.
- The message field disappeared while the assistant worked, and the keyboard lost its place.
- Cancel left the error in the closing dialog.
- A closed case said “Reply here”, but it has no reply box. It now says to start a new chat.
- After an hour of messages the clock showed 10:60.
- If a screen breaks, a message and a button appear instead of an empty page.

## [1.1.0] - 2026-12-28

### Added

- An opening band in lavender, with a drawing of the handoff on wide screens. The assistant’s side is dashed and the person’s side is solid.
- Colors for the band in light, dark and high contrast mode.

### Changed

- The headline and the three situations are centered.
- In an emergency, the drawing shows the nurse, the same as the desk below it.

## [1.0.0] - 2026-12-27

The first release.

### Added

- A member’s chat with an AI assistant, with the care coordinator’s desk beside it. On a phone they become two tabs.
- A summary the member checks, trims and agrees to before anyone else sees it.
- Open questions that the coordinator has to answer before closing a case.
- A fixed rule for urgent words. It stops the assistant and alerts a nurse, even when a coordinator has already joined the chat.
- Three made-up situations: a surprise bill, getting ready for surgery, and an urgent symptom.
- Named steps while the assistant works, notifications, and a recap when a case closes.
- Light and dark themes. Light is the default.

### Known limits

- The assistant follows a script. This shows how a handoff should work, not how well a model would do.
- Members and care teams haven’t tested it.
- The urgent words are a short sample. A real list has to come from clinicians.
- The member can’t type while they wait for a person to join, so nothing urgent can be caught in that gap. The screen tells them to call 911 in an emergency, and a real version has to do better.
- Automated accessibility checks pass, but nobody has gone through it with a screen reader yet.
