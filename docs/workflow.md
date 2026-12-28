# Workflow blueprint: hand a member to a care coordinator

**Kind of case:** prototype on made-up data
**Confirmed by someone who does this work:** not yet

| | |
|---|---|
| Person who carries the result | The care coordinator |
| Starts when | A member asks the assistant for help |
| Ends when | The member has the next step in writing |
| Worst realistic mistake, and who it hurts | An urgent symptom is treated as a routine question. The member is hurt |

## 1. Inputs

| Input | Owner | How fresh | If it is missing |
|---|---|---|---|
| What the member says | The member | Live | The assistant asks another way or offers a person |
| Claim, approval and pharmacy records | The health plan | Dated on screen | The assistant says it can’t see it |
| Plan guide and clinic directory | The health plan | Today’s version only | Listed as something it couldn’t confirm |

## 2. AI draft

It may: look up a record, explain it, and draft the summary and the coordinator’s first message.

It may not: decide whether a bill is right, promise coverage, judge a symptom, or send the summary by itself.

## 3. Evidence attached to each draft

Each answer that comes from a record names the record and its date. The summary keeps the member’s own first words.

## 4. Human decision

| Who | Choice | Reason needed? | What happens next |
|---|---|---|---|
| Member | Share the summary, change it, or not now | No | Only the shared facts reach the coordinator |
| Coordinator | Edit and send the first message | No | The chat opens with a person |
| Coordinator | Confirm or correct each open question | No | The member is told, in the coordinator’s name |
| Coordinator | Close with a next step | One must be chosen | The member gets it in writing |

## 5. Stop list

| Stop when | Checked by | Goes to |
|---|---|---|
| The message has urgent words, even with a person in the chat | Fixed rule | A nurse, always. The member sees “Call 911”, and 988 if they mention self-harm |
| The member asks for a person | Fixed rule | Coordinator, after the member checks the summary |
| The answer depends on something it can’t see | Marked in the script | Coordinator |
| It doesn’t understand | No match | It says so and offers a person |

## 6. Handoff

- Asked: the member’s first message, word for word
- Done: what the assistant looked up
- Uncertain: each question it couldn’t confirm
- Next: a first message, drafted for the coordinator to edit

## 7. Audit record

The conversation shows who said what and when, and marks corrections. This prototype keeps it in memory only.

## When the AI is off

The member reaches the coordinator directly. The coordinator asks the questions the summary would have answered.

## How we’d know it isn’t working

Members who say they had to repeat themselves, out of all who answered, each week. The prototype asks the question. No real answers have been collected.
