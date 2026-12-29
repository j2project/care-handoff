# Changelog

Notable changes to Care Handoff. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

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
