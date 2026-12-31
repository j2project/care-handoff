import { describe, expect, it } from 'vitest';
import { clock, giveConsent, openerFor, reduce, stageOf, start } from '../src/domain';
import type { Action, Draft, Handoff, Scenario, State } from '../src/domain';
import { SCENARIOS } from '../src/scenarios';

const run = (s: State, ...actions: Action[]) => actions.reduce(reduce, s);
const asked = (s: Scenario) =>
  s.turns.filter((t) => t.reply).reduce((x, t) => reduce(x, { do: 'say', text: t.ask }), start(s));
const [bill, surgery] = SCENARIOS as unknown as [Scenario, Scenario];
const review: Action = { do: 'review' };
const reviewing = (s: State) => {
  if (s.phase.at !== 'reviewing') throw new Error(`expected a review, not ${s.phase.at}`);
  return s.phase.draft;
};
/** Clears every fact, then goes on. */
const clearAll = (s: State) =>
  reviewing(s).told.reduce((x, f) => reduce(x, { do: 'toggleFact', text: f.text }), s);

describe('a fact the member removed', () => {
  it('can’t be guessed from anything the coordinator reads', () => {
    for (const s of SCENARIOS) {
      const open = run(asked(s), { do: 'askForPerson' }, review);
      const sent = run(clearAll(open), { do: 'consent', added: '' });
      if (sent.phase.at !== 'waiting') throw new Error(s.id);
      const { handoff } = sent.phase;
      const read = [
        ...handoff.told,
        ...handoff.unsure.flatMap((q) => [q.text, q.opener, q.confirmed, q.corrected]),
        openerFor(handoff, s),
        s.quickReply,
        ...s.outcomes.map((o) => o.text),
      ].join(' ');
      expect(read, s.id).not.toMatch(
        /you (checked|looked|relied|saw|were right)|alone|third floor|elevator|stairs/i,
      );
    }
  });
  it('stays removed when they go back and open the summary again', () => {
    const back = run(
      clearAll(run(asked(surgery), review)),
      { do: 'keepAsking', added: '' },
      { do: 'askForPerson' },
      review,
    );
    expect(reviewing(back).told.map((f) => f.share)).toEqual([false]);
  });
});

describe('Not now', () => {
  it('stops on urgent words that were typed into the summary', () =>
    expect(
      run(asked(bill), review, { do: 'keepAsking', added: 'I also have chest pain' }).phase,
    ).toMatchObject({ at: 'urgent', words: 'I also have chest pain' }));
  it('goes back to the assistant otherwise', () =>
    expect(run(asked(bill), review, { do: 'keepAsking', added: 'Thanks' }).phase.at).toBe(
      'assisting',
    ));
});

describe('the need', () => {
  const need = (s: State) => reviewing(run(s, review)).need;
  it('is what they said, not the words on the button', () =>
    expect(
      need(
        run(
          start(bill),
          { do: 'askForPerson' },
          review,
          { do: 'keepAsking', added: '' },
          { do: 'say', text: 'My bill is wrong' },
          { do: 'askForPerson' },
        ),
      ),
    ).toBe('My bill is wrong'));
  it('is the button’s words when they said nothing else', () =>
    expect(need(run(start(bill), { do: 'askForPerson' }))).toBe('I’d like to talk to a person.'));
});

it('an emergency counts as newer than anything that came before', () => {
  const joined = run(
    asked(bill),
    review,
    { do: 'consent', added: '' },
    { do: 'accept', opener: 'Hi' },
  );
  const stopped = run(joined, { do: 'say', text: 'I have chest pain' });
  expect(stageOf(stopped.phase)).toBeGreaterThan(stageOf(joined.phase));
  expect(stageOf(run(stopped, { do: 'callBack' }).phase)).toBeGreaterThan(stageOf(stopped.phase));
});

it('the clock goes past the hour', () =>
  expect([2, 59, 60, 125].map(clock)).toEqual(['10:02', '10:59', '11:00', '12:05']));

it('the compiler refuses a summary nobody agreed to', () => {
  const draft: Draft = { need: 'Help', did: [], told: [], unsure: [] };
  const desk = (h: Handoff) => h.need;
  // @ts-expect-error A Draft isn’t a Handoff. If this line ever compiles, the type check fails.
  desk(draft);
  expect(desk(giveConsent(draft, '', 3))).toBe('Help');
});
