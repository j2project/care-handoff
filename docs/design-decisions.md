# Design decisions: Care Handoff

Each row gives the choice, what was turned down, and what the choice gives up.

| # | Decision | Turned down | Why | What it gives up |
|---|---|---|---|---|
| 1 | The member checks the summary before anyone sees it | Sending it automatically | It is their story. They may want to keep part of it private | One more step for the member |
| 2 | The coordinator isn’t told that a fact was removed | Showing “1 item removed” | That would reveal the choice the member just made | The coordinator may ask about it |
| 3 | The member’s first words are kept as they were | An AI rewrite of the need | A rewrite can lose what matters most, and nobody would notice | Longer, less tidy text |
| 4 | “Already told us, so don’t ask again” is its own section | One long summary | It is the reason the handoff exists | A longer card |
| 5 | What the assistant couldn’t confirm must be answered before closing | A note at the bottom | Open questions get lost when closing is easy | Closing takes longer |
| 6 | Urgent words are caught by a fixed rule | The AI’s own judgment or a confidence score | A rule can be read, tested and owned by a clinician | It will miss unusual wording and sometimes stop too soon |
| 7 | On a phone the two sides become tabs, and the hidden one says “New” | Two squeezed columns, or one long page | One person’s view at a time is how it is used | You can’t see both sides at once |
| 8 | Main buttons are ink, not teal | The site’s teal buttons | In this system teal means “evidence is there”. A color with two meanings has none | A small difference from the main site |
| 9 | One number judges the handoff: did you have to repeat yourself? | A satisfaction score | It is the problem the design exists to solve | It says nothing about whether the answer was right |
| 10 | The assistant follows a script | A live model | Anyone can run it, and it behaves the same way each time | It shows the design, not how well a model would do |
| 11 | Urgent words skip the loader | The same short wait as other answers | Nobody should watch an animation while they have chest pain | The app behaves differently in one place |
| 12 | The assistant names what it is reading | Three moving dots | The wait becomes a chance to see where the answer comes from | The steps have to be true, and kept up to date |
| 13 | The coordinator reads the exact message before choosing yes or no | A plain yes and no, with the message sent unseen | The words go out in their name | A taller card |
| 14 | The drafted first message is built only from what the member shared | A draft written from everything the assistant knows | A private fact could slip back in through a friendly sentence. An early version did that, and a review caught it | The draft can sound less personal |
| 15 | Next steps depend on the answer to the open question | One fixed list | A coordinator in a hurry could otherwise promise something they had just ruled out | More to write for each situation |
| 16 | An emergency always goes to a nurse | Alerting whoever is on the case | Chest pain needs clinical training. An early version alerted the care coordinator, and a clinical safety review caught it | A new voice at a stressful moment |
| 17 | Self-harm gets its own words, with 988 first | The same 911 message for everything urgent | People need to hear that someone trained is ready to talk | Two word lists to write, test and own |
| 18 | The opening drawing shows whoever is helping now | A fixed picture of the coordinator | In an emergency the desk changes to a nurse. A drawing that still shows the coordinator contradicts it, and the first version of this screen did | The drawing changes at a stressful moment |
| 19 | The coordinator’s ready-made answers never mention what the member told the assistant | Two versions, one for each choice | A second version would show the coordinator that something was removed. An early version said “you were right”, which gave it away | The answers are a little less personal |
| 20 | In an emergency the keyboard goes to the instruction | An interrupting alert, or one more line in the chat | What takes the keyboard should be read out, and someone using keys lands beside the call button. An alert would leave them where they were | The page moves the keyboard without being asked, and a screen reader may read the instruction twice |
| 21 | The line for the nurse waits its turn | An interrupting alert | Both people share this page, and the member’s instruction should come first | A real nurse screen should interrupt, and this one doesn’t |
| 22 | The chat keeps to its end when its size changes, unless somebody has scrolled up or opened a source | Scrolling only when a message arrives | A shorter window or a late font moved the emergency instruction out of view | More code than one line that scrolls |
| 23 | In an emergency the page moves to show the instruction and the call button | Leaving the page where it is, or the browser’s scroll-into-view | A button could start below the window, or the instruction above it. The browser’s own way adds the page’s spacing, which is too much on a small screen | The page moves without being asked, and the app has to know where the header is |
