import { useEffect, useRef, useState } from 'react';
import {
  Button,
  Heading,
  Icon,
  IconButton,
  More,
  Note,
  TextField,
  WorkSteps,
  calm,
} from './system';
import type { Work } from './system';
import { clock, isCrisis } from './domain';
import type { Action, Draft, Message, State } from './domain';

const NAMES = { member: 'You', assistant: 'AI assistant', coordinator: '' } as const;

const toEnd = (chat: HTMLElement) =>
  chat.scrollTo({ top: chat.scrollHeight, behavior: calm() ? 'instant' : 'smooth' });

/**
 * Moves the page as little as it takes to have the start of the instruction below the header and the call buttons
 * above the bottom edge. In a window too small for both, the buttons win.
 */
function showEmergency(chat: HTMLElement, instruction: HTMLElement, buttons: HTMLElement) {
  // In a very short window the header isn't stuck to the top. Then there's nothing to stay below.
  const header = Math.max(
    0,
    document.querySelector('.shell-head')?.getBoundingClientRect().bottom ?? 0,
  );
  // The chat may still be gliding to its end, so this is where the instruction will be, not where it is now.
  const left = chat.scrollHeight - chat.clientHeight - chat.scrollTop,
    top = instruction.getBoundingClientRect().top - left;
  const needed = buttons.getBoundingClientRect().bottom - document.documentElement.clientHeight,
    move = Math.max(needed, Math.min(0, top - header));
  // Not scrollIntoView: it adds the page's own spacing, which on a small screen is too much.
  if (move) window.scrollBy({ top: move, behavior: 'instant' });
}

function Bubble({ m, coordinator }: { m: Message; coordinator: string }) {
  const who = m.from === 'coordinator' ? (m.by ?? coordinator) : NAMES[m.from];
  return (
    <li
      className="bubble j-enter"
      data-from={m.from}
      data-kind={m.kind}
      data-tone={m.kind === 'stop' ? 'stopped' : m.from === 'coordinator' ? 'person' : undefined}
      // The instruction in an emergency can take the keyboard. Nothing else in the chat does.
      tabIndex={m.kind === 'stop' ? -1 : undefined}
    >
      <p className="bubble__who">
        {m.from !== 'member' && (
          <Icon
            name={
              m.kind === 'stop' ? 'stopped' : m.from === 'assistant' ? 'assistant' : 'coordinator'
            }
            size="s"
          />
        )}
        {m.kind === 'correction' ? `${who}, correcting the assistant` : who}
        <span className="num">{clock(m.minute)}</span>
      </p>
      <p>{m.text}</p>
      {m.source && (
        <More icon="supported" title={<span className="small">{m.source.title}</span>}>
          <p className="small muted">{m.source.detail}</p>
        </More>
      )}
    </li>
  );
}

function ReviewSummary({
  draft,
  coordinator,
  send,
}: {
  draft: Draft;
  coordinator: string;
  send: (a: Action) => void;
}) {
  const [added, setAdded] = useState('');
  const title = useRef<HTMLDivElement>(null);
  useEffect(() => title.current?.focus(), []);
  return (
    <div className="review">
      <div ref={title} tabIndex={-1} className="review__title">
        <Heading
          level={2}
          tile
          icon="consent"
          tone="person"
          sub="Nothing is sent until you choose Share."
        >
          Check what {coordinator} will see
        </Heading>
      </div>
      <div className="stack stack--s">
        <p className="small muted">What you asked, in your words</p>
        <p>“{draft.need}”</p>
      </div>
      {draft.told.length > 0 && (
        <fieldset className="j-field">
          <legend className="j-legend">What you told the assistant</legend>
          {draft.told.map((f) => (
            <label key={f.text} className="j-choice">
              <input
                type="checkbox"
                checked={f.share}
                onChange={() => send({ do: 'toggleFact', text: f.text })}
              />
              <span>{f.text}</span>
            </label>
          ))}
          <p className="small muted">Clear anything you’d rather keep private.</p>
        </fieldset>
      )}
      {draft.unsure.length > 0 && (
        <div className="stack stack--s">
          <p className="small muted">What {coordinator} will check for you</p>
          <ul className="stack stack--s">
            {draft.unsure.map((q) => (
              <li key={q.id} className="row row--top">
                <Icon name="lookCloser" size="s" />
                <span>{q.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {draft.did.length > 0 && (
        <More open icon="assistant" title="What the assistant did">
          <ul className="about-list">
            {draft.did.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </More>
      )}
      <TextField label="Anything to add? (optional)" value={added} onChange={setAdded} multiline />
      <div className="row">
        <Button
          variant="primary"
          icon="handoff"
          tip={`Sends this summary to ${coordinator} and nobody else`}
          onClick={() => send({ do: 'consent', added })}
        >
          Share with {coordinator}
        </Button>
        <Button
          tip="Goes back to the assistant without sharing"
          onClick={() => send({ do: 'keepAsking', added })}
        >
          Not now
        </Button>
      </div>
    </div>
  );
}

export function MemberView({
  state,
  send,
  work,
  asked,
}: {
  state: State;
  send: (a: Action) => void;
  work: Work | null;
  asked: string | null;
}) {
  const { phase, scenario, messages, turn } = state;
  const [text, setText] = useState('');
  const [called, setCalled] = useState(false);
  const crisis = phase.at === 'urgent' && isCrisis(phase.words);
  const log = useRef<HTMLDivElement>(null);
  const compose = useRef<HTMLDivElement>(null);
  const reviewing = phase.at === 'reviewing';
  useEffect(() => {
    if (log.current) toEnd(log.current);
  }, [messages.length, work, phase.at]);
  // The chat also keeps to its end when its size changes and no message arrives: a shorter window, a turned
  // phone, fonts that come late. Somebody who has scrolled up to read is left there.
  useEffect(() => {
    const chat = log.current,
      list = chat?.querySelector('ol');
    if (!chat || !list) return;
    const measure = () => `${chat.scrollHeight} ${chat.clientHeight}`;
    let following = true,
      last = chat.scrollTop,
      size = measure();
    const scrolled = () => {
      const now = measure();
      // Near enough to the end counts. A move up means that somebody went to read only when no change of size
      // explains it: the browser itself moves the chat a little when text reflows.
      if (chat.scrollHeight - chat.scrollTop - chat.clientHeight < 8) following = true;
      else if (chat.scrollTop < last && now === size) following = false;
      last = chat.scrollTop;
      size = now;
    };
    // Somebody who opens a source is reading, so the chat doesn't run off with it.
    const pressed = (e: Event) => {
      if (e.target instanceof Element && e.target.closest('summary')) following = false;
    };
    const sizes = new ResizeObserver(() => {
      size = measure();
      if (following) toEnd(chat);
      last = chat.scrollTop;
    });
    chat.addEventListener('scroll', scrolled, { passive: true });
    chat.addEventListener('click', pressed);
    sizes.observe(chat);
    sizes.observe(list);
    return () => {
      chat.removeEventListener('scroll', scrolled);
      chat.removeEventListener('click', pressed);
      sizes.disconnect();
    };
  }, [reviewing]);
  // An emergency takes the keyboard to the instruction, so a screen reader should read it now and not as one more
  // line in the chat. One Tab further is the call button. The page then moves so that both are on the screen.
  useEffect(() => {
    if (phase.at !== 'urgent') return;
    const chat = log.current,
      instruction = chat?.querySelector<HTMLElement>('[data-kind="stop"]');
    if (!chat || !instruction || !compose.current) return;
    instruction.focus({ preventScroll: true });
    showEmergency(chat, instruction, compose.current);
  }, [phase.at]);

  const next = scenario.turns[turn];
  const canType = phase.at === 'assisting' || phase.at === 'offered' || phase.at === 'connected';
  const submit = () => {
    if (text.trim() && !work) {
      send({ do: 'say', text });
      setText('');
    }
  };

  return (
    <section className="phone" aria-label={`What ${scenario.member} sees`}>
      {phase.at === 'reviewing' ? (
        <ReviewSummary draft={phase.draft} coordinator={scenario.coordinator} send={send} />
      ) : (
        <>
          {/* Focusable so the keyboard can scroll the conversation */}
          {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
          <div className="log" ref={log} role="log" aria-label="Conversation" tabIndex={0}>
            <ol>
              {messages.map((m) => (
                <Bubble key={m.id} m={m} coordinator={scenario.coordinator} />
              ))}
              {asked && (
                <li className="bubble j-enter" data-from="member">
                  <p className="bubble__who">You</p>
                  <p>{asked}</p>
                </li>
              )}
            </ol>
            {work && <WorkSteps work={work} title="The AI assistant is working" />}
          </div>

          <div className="compose" ref={compose}>
            {phase.at === 'urgent' && (
              <div className="stack stack--s">
                {crisis && (
                  <Button
                    wide
                    variant="danger-solid"
                    icon="phone"
                    tip="The 988 crisis line, by call or text. This demo dials nothing"
                    onClick={() => setCalled(true)}
                  >
                    Call or text 988
                  </Button>
                )}
                <Button
                  wide
                  variant={crisis ? 'danger' : 'danger-solid'}
                  icon="phone"
                  tip="On a real phone this would start the call. This demo dials nothing"
                  onClick={() => setCalled(true)}
                >
                  Call 911
                </Button>
                {called && (
                  <p className="small" role="status">
                    Demo only: nothing was dialed.
                  </p>
                )}
              </div>
            )}
            {(phase.at === 'assisting' || phase.at === 'offered') && !work && (
              <div className="suggest">
                {phase.at === 'offered' && (
                  <Button
                    variant="primary"
                    icon="handoff"
                    tip="Shows the summary first. You choose what to share"
                    onClick={() => send({ do: 'review' })}
                  >
                    Bring in {scenario.coordinator}
                  </Button>
                )}
                {next && (
                  <Button
                    className="suggest__ask"
                    tip="Sends this message"
                    onClick={() => send({ do: 'say', text: next.ask })}
                  >
                    {next.ask}
                  </Button>
                )}
                {phase.at === 'assisting' && (
                  <Button
                    variant="quiet"
                    icon="coordinator"
                    tip="You can ask for a person at any time"
                    onClick={() => send({ do: 'askForPerson' })}
                  >
                    Talk to a person
                  </Button>
                )}
              </div>
            )}
            {work && (
              <p className="small muted compose__wait">
                You can write again when the assistant has answered.
              </p>
            )}
            {phase.at === 'waiting' && (
              <Note tone="person" icon="coordinator">
                {scenario.coordinator} has your summary. You won’t need to explain it again. In an
                emergency, call 911. Don’t wait here.
              </Note>
            )}
            {phase.at === 'resolved' &&
              (phase.repeated === null ? (
                <div className="stack stack--s">
                  <p>
                    <strong>Did you have to explain anything twice?</strong>
                  </p>
                  <div className="row">
                    <Button
                      tip={`Tells ${scenario.coordinator} the summary did its job`}
                      onClick={() => send({ do: 'rate', repeated: false })}
                    >
                      No
                    </Button>
                    <Button
                      tip={`Tells ${scenario.coordinator} that something was lost`}
                      onClick={() => send({ do: 'rate', repeated: true })}
                    >
                      Yes, I repeated myself
                    </Button>
                  </div>
                </div>
              ) : (
                <Note tone="person" icon="check">
                  Thank you. {scenario.coordinator} can see your answer.
                </Note>
              ))}
            {canType && (
              <form
                className="type"
                onSubmit={(e) => {
                  e.preventDefault();
                  submit();
                }}
              >
                <label className="vh" htmlFor="say">
                  Your message
                </label>
                <input
                  id="say"
                  type="text"
                  // It stays on the page while the assistant works, so the keyboard doesn’t lose its place.
                  readOnly={Boolean(work)}
                  className="j-input"
                  value={text}
                  autoComplete="off"
                  placeholder="Or type your own message"
                  onChange={(e) => setText(e.target.value)}
                />
                <IconButton
                  type="submit"
                  variant="primary"
                  icon="send"
                  label="Send message"
                  blocked={work !== null && 'Wait until the assistant has answered'}
                  tip="Sends what you typed"
                />
              </form>
            )}
          </div>
        </>
      )}
    </section>
  );
}
