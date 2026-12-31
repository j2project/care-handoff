import { useState } from 'react';
import {
  Badge,
  Button,
  Choices,
  Dialog,
  Draft,
  Evidence,
  Facts,
  Finish,
  Heading,
  Icon,
  Note,
  StateMessage,
  TextField,
} from './system';
import { NURSE, clock, isCrisis, nextSteps, openQuestions, openerFor } from './domain';
import type { Action, Handoff, State, Verdict } from './domain';

function Summary({ handoff, member }: { handoff: Handoff; member: string }) {
  return (
    <>
      <Evidence
        tone="person"
        quote={<strong>“{handoff.need}”</strong>}
        source={`${member}, in their own words`}
        date={`shared at ${clock(handoff.sentAt)}`}
      />
      {handoff.added && (
        <Evidence tone="person" quote={`“${handoff.added}”`} source="Added before sharing" />
      )}
      {handoff.told.length > 0 && (
        <div className="stack stack--s">
          <Heading level={3} icon="chat" tone="person">
            Already told us, so don’t ask again
          </Heading>
          <ul className="ticks">
            {handoff.told.map((t) => (
              <li key={t}>
                <Icon name="check" size="s" />
                {t}
              </li>
            ))}
          </ul>
        </div>
      )}
      {handoff.did.length > 0 && (
        <div className="stack stack--s">
          <Heading level={3} icon="assistant">
            What the assistant did
          </Heading>
          <ul className="ticks">
            {handoff.did.map((t) => (
              <li key={t}>
                <Icon name="check" size="s" />
                {t}
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

/** Shows the shape of what will arrive, so an empty desk still explains itself. */
function Coming({ member }: { member: string }) {
  return (
    <ul className="coming" aria-label="What a summary contains">
      <li data-tone="person">
        <Icon name="quote" />
        <span>The need, in {member}’s own words</span>
      </li>
      <li data-tone="person">
        <Icon name="chat" />
        <span>What they already explained</span>
      </li>
      <li data-tone="plain">
        <Icon name="assistant" />
        <span>What the assistant looked up</span>
      </li>
      <li data-tone="check">
        <Icon name="lookCloser" />
        <span>What it couldn’t confirm, for you to check</span>
      </li>
    </ul>
  );
}

function OpenQuestions({
  handoff,
  verdicts,
  locked,
  send,
}: {
  handoff: Handoff;
  verdicts: Readonly<Record<string, Verdict>>;
  locked: boolean;
  send: (a: Action) => void;
}) {
  if (handoff.unsure.length === 0) return null;
  return (
    <div className="stack stack--s">
      <Heading level={3} icon="lookCloser" tone="check">
        What the assistant couldn’t confirm
      </Heading>
      {handoff.unsure.map((q) => {
        const v = verdicts[q.id];
        return (
          <div
            key={q.id}
            className="j-card j-card--tone open-q"
            data-keep
            tabIndex={-1}
            data-open={!v || undefined}
            data-tone={v ? 'person' : 'check'}
          >
            <p>
              <strong>{q.text}</strong>
            </p>
            {v ? (
              <Badge tone="person">
                {v === 'confirmed' ? 'You checked: yes' : 'You checked: no'}
              </Badge>
            ) : (
              <ul className="answers">
                {(
                  [
                    ['confirmed', 'Yes, it is true', 'check', q.confirmed],
                    ['corrected', 'No, it isn’t', 'close', q.corrected],
                  ] as const
                ).map(([verdict, label, icon, words]) => (
                  <li key={verdict}>
                    <Button
                      blocked={locked && 'Join the chat first'}
                      icon={icon}
                      tip="Sends the message below in your name"
                      onClick={() => send({ do: 'judge', id: q.id, verdict })}
                    >
                      {label}
                    </Button>
                    <p className="small">
                      <span className="muted">They’ll read:</span> “{words}”
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Opener({ initial, onSend }: { initial: string; onSend: (t: string) => void }) {
  const [text, setText] = useState(initial);
  const edited = text !== initial;
  return (
    <Draft
      state={edited ? 'checked' : 'draft'}
      label={
        edited
          ? 'First message, edited by you'
          : 'First message, drafted by AI. Read it before you send it'
      }
      actions={
        <Button
          variant="primary"
          icon="coordinator"
          blocked={!text.trim() && 'Write a message first'}
          tip="Sends this message and opens the chat with the member"
          onClick={() => onSend(text)}
        >
          Join the chat
        </Button>
      }
    >
      <TextField label="First message" value={text} onChange={setText} multiline />
    </Draft>
  );
}

export function DeskView({ state, send }: { state: State; send: (a: Action) => void }) {
  const { phase, scenario } = state;
  const [reply, setReply] = useState('');
  const [closing, setClosing] = useState(false);
  const [outcome, setOutcome] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const stopClosing = () => {
    setClosing(false);
    setError(undefined);
  };

  if (phase.at === 'urgent') {
    return (
      <section className="desk stack" aria-label={`What ${NURSE} sees`}>
        <div
          className="j-card j-card--tone stack urgent"
          data-keep
          tabIndex={-1}
          data-tone="stopped"
        >
          <Heading
            level={2}
            tile
            icon="emergency"
            tone="stopped"
            sub="These words set off a fixed rule. The AI’s judgment had no part in it."
          >
            {phase.calledBack ? `You’re calling ${scenario.member}` : `Call ${scenario.member} now`}
          </Heading>
          <Evidence
            tone="stopped"
            quote={<strong>“{phase.words}”</strong>}
            source={scenario.member}
            date={clock(state.minute - (phase.calledBack ? 1 : 0))}
          />
          {phase.calledBack ? (
            <Facts
              items={[
                ['The assistant', 'Stopped, and stays out of this case'],
                [
                  'They were told',
                  isCrisis(phase.words) ? 'Call or text 988, or 911 in danger' : 'Call 911 first',
                ],
                ['Now', 'Stay on the line until help is with them'],
              ]}
            />
          ) : (
            <div className="row">
              <Button
                variant="primary"
                icon="phone"
                tip="Tells the member you are calling. This demo dials nothing"
                onClick={() => send({ do: 'callBack' })}
              >
                I’m calling now
              </Button>
            </div>
          )}
        </div>
      </section>
    );
  }
  if (phase.at === 'assisting' || phase.at === 'offered' || phase.at === 'reviewing') {
    return (
      <section className="desk" aria-label="What the coordinator sees">
        <StateMessage
          level={2}
          tone={phase.at === 'reviewing' ? 'person' : 'plain'}
          icon={phase.at === 'reviewing' ? 'consent' : 'inbox'}
          title={
            phase.at === 'reviewing'
              ? `${scenario.member} is checking a summary`
              : 'Nobody is waiting'
          }
        >
          {phase.at === 'reviewing'
            ? 'You’ll see it only if they choose to share it.'
            : `${scenario.member} is talking to the AI assistant. If they ask for a person, a summary arrives here, but only after they’ve checked it.`}
        </StateMessage>
        <Coming member={scenario.member} />
      </section>
    );
  }

  const { handoff } = phase;
  if (phase.at === 'resolved') {
    const fixed = Object.values(phase.verdicts).filter((v) => v === 'corrected').length;
    const checked = Object.keys(phase.verdicts).length;
    return (
      <section className="desk" aria-label="What the coordinator sees">
        <Finish
          title="Case closed"
          recap={[
            ['Next step', phase.outcome],
            [
              'You checked',
              checked === 0
                ? 'Nothing was left open'
                : `${checked} ${checked === 1 ? 'question' : 'questions'} the assistant couldn’t answer${fixed ? ', and put it right' : ''}`,
            ],
            [
              'Said twice?',
              phase.repeated === null ? (
                `Waiting for ${scenario.member} to say`
              ) : phase.repeated ? (
                <Badge tone="check">Yes. Review this handoff</Badge>
              ) : (
                <Badge tone="supported">No. The summary did its job</Badge>
              ),
            ],
          ]}
        >
          {scenario.member} has the next step in writing. Whether they had to repeat themselves is
          the one question this handoff is judged by.
        </Finish>
      </section>
    );
  }
  const verdicts = phase.at === 'waiting' ? {} : phase.verdicts;
  const left = phase.at === 'connected' ? openQuestions(phase).length : 0;
  return (
    <section className="desk stack stack--l" aria-label="What the coordinator sees">
      <div className="row row--between">
        <Heading level={2} tile icon="handoff" tone="person" sub={scenario.topic}>
          {scenario.member}
        </Heading>
        {phase.at === 'waiting' && (
          <Badge tone="person" icon="coordinator" tip="The member is waiting for you to join">
            Your turn
          </Badge>
        )}
        {phase.at === 'connected' && (
          <Badge tone="supported" icon="chat">
            In the chat
          </Badge>
        )}
      </div>
      <Note tone="person" icon="consent">
        {scenario.member} checked this summary and chose to share it.
      </Note>
      <Summary handoff={handoff} member={scenario.member} />
      <OpenQuestions
        handoff={handoff}
        verdicts={verdicts}
        locked={phase.at === 'waiting'}
        send={send}
      />

      {phase.at === 'waiting' && (
        <Opener
          initial={openerFor(handoff, scenario)}
          onSend={(opener) => send({ do: 'accept', opener })}
        />
      )}

      {phase.at === 'connected' && (
        <div className="stack">
          <TextField
            label={`Message to ${scenario.member}`}
            value={reply}
            onChange={setReply}
            multiline
          />
          <div className="row">
            <Button
              icon="send"
              tip="Sends your message to the member"
              blocked={!reply.trim() && 'Write a message first'}
              onClick={() => {
                send({ do: 'coordinatorSays', text: reply });
                setReply('');
              }}
            >
              Send
            </Button>
            {!reply && (
              <Button
                variant="quiet"
                icon="edit"
                tip="Puts a suggested reply in the box. You can change it"
                onClick={() => setReply(scenario.quickReply)}
              >
                Suggest a reply
              </Button>
            )}
            <Button
              variant="primary"
              icon="check"
              blocked={left > 0 && 'Answer what the assistant couldn’t confirm first'}
              tip="Choose what happens next. The member sees it in writing"
              onClick={() => setClosing(true)}
            >
              Close with next steps
            </Button>
          </div>
        </div>
      )}

      <Dialog
        title="What happens next?"
        icon="check"
        tone="person"
        open={closing}
        onClose={stopClosing}
        footer={
          <>
            <Button tip="Goes back to the chat" onClick={stopClosing}>
              Cancel
            </Button>
            <Button
              variant="primary"
              tip="Sends the next step to the member and closes the case"
              onClick={() => {
                if (!outcome) {
                  setError('Choose what happens next.');
                  return;
                }
                send({ do: 'resolve', outcome });
                setClosing(false);
              }}
            >
              Send and close
            </Button>
          </>
        }
      >
        <Choices
          legend={`${scenario.member} will read this`}
          options={nextSteps(scenario, verdicts).map((o) => ({ key: o, label: o }))}
          value={outcome}
          onChange={(o) => {
            setOutcome(o);
            setError(undefined);
          }}
          error={error}
        />
      </Dialog>
    </section>
  );
}
