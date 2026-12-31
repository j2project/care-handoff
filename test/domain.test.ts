import { describe, expect, it } from 'vitest';
import {
  NURSE,
  buildDraft,
  isUrgent,
  nextSteps,
  openQuestions,
  openerFor,
  reduce,
  start,
  turnFor,
} from '../src/domain';
import type { Action, State } from '../src/domain';
import { SCENARIOS } from '../src/scenarios';

const scenario = (id: string) => {
  const s = SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(id);
  return s;
};
const run = (s: State, ...actions: Action[]) => actions.reduce(reduce, s);
const askAll = (id: string) =>
  scenario(id).turns.reduce((s, t) => reduce(s, { do: 'say', text: t.ask }), start(scenario(id)));

describe('the handoff', () => {
  it('sends nothing until the member agrees', () => {
    const s = run(askAll('bill'), { do: 'review' });
    expect(s.phase.at).toBe('reviewing');
    expect(run(s, { do: 'accept', opener: 'Hi' }).phase.at).toBe('reviewing');
  });

  it('never passes on a fact the member removed', () => {
    const s = run(askAll('surgery'), { do: 'review' });
    if (s.phase.at !== 'reviewing') throw new Error('expected a review');
    const fact = s.phase.draft.told[0]?.text ?? '';
    const sent = run(s, { do: 'toggleFact', text: fact }, { do: 'consent', added: '' });
    expect(sent.phase.at).toBe('waiting');
    expect(JSON.stringify(sent.phase)).not.toContain(fact);
  });

  it('keeps a removed fact out of the coordinator’s drafted message too', () => {
    const s = run(askAll('surgery'), { do: 'review' });
    if (s.phase.at !== 'reviewing') throw new Error('expected a review');
    const open = (state: State) =>
      state.phase.at === 'waiting' ? openerFor(state.phase.handoff, state.scenario) : '';
    expect(open(run(s, { do: 'consent', added: '' }))).toContain('third floor');
    const trimmed = open(
      run(
        s,
        { do: 'toggleFact', text: s.phase.draft.told[0]?.text ?? '' },
        { do: 'consent', added: '' },
      ),
    );
    expect(trimmed).not.toMatch(/alone|floor|elevator/);
  });

  it('drafts a plain greeting when nothing was explained yet', () => {
    const s = run(
      start(scenario('bill')),
      { do: 'askForPerson' },
      { do: 'review' },
      { do: 'consent', added: '' },
    );
    if (s.phase.at !== 'waiting') throw new Error('expected waiting');
    expect(openerFor(s.phase.handoff, s.scenario)).toBe(
      'Hi Rosa, I’m Amara, a care coordinator. What can I help you with?',
    );
  });

  it('offers only next steps that agree with what the coordinator found', () => {
    const redone = scenario('bill').outcomes.find((o) => o.when === 'confirmed')?.text ?? '';
    expect(nextSteps(scenario('bill'), { directory: 'confirmed' })).toContain(redone);
    expect(nextSteps(scenario('bill'), { directory: 'corrected' })).not.toContain(redone);
    const no = run(
      askAll('bill'),
      { do: 'review' },
      { do: 'consent', added: '' },
      { do: 'accept', opener: 'Hi' },
      { do: 'judge', id: 'directory', verdict: 'corrected' },
    );
    expect(run(no, { do: 'resolve', outcome: redone })).toBe(no);
  });

  it('uses the member’s own first words as the need', () => {
    expect(buildDraft(askAll('bill')).need).toBe(scenario('bill').turns[0]?.ask);
  });

  it('won’t close while a question is unchecked', () => {
    const joined = run(
      askAll('bill'),
      { do: 'review' },
      { do: 'consent', added: '' },
      { do: 'accept', opener: 'Hi Rosa' },
    );
    expect(run(joined, { do: 'resolve', outcome: 'Done' }).phase.at).toBe('connected');
    const appeal = scenario('bill').outcomes.find((o) => o.when === 'corrected')?.text ?? '';
    const checked = run(joined, { do: 'judge', id: 'directory', verdict: 'corrected' });
    if (checked.phase.at !== 'connected') throw new Error('expected connected');
    expect(openQuestions(checked.phase)).toHaveLength(0);
    expect(checked.messages.at(-1)?.kind).toBe('correction');
    expect(run(checked, { do: 'resolve', outcome: appeal }).phase.at).toBe('resolved');
  });
});

describe('the stop rule', () => {
  it.each([
    'I have chest pain',
    'chest pressure since this morning',
    'my chest hurts',
    'there’s pressure in my chest',
    'I think it’s a heart attack',
    'his face is drooping',
    'I can’t breathe',
    'I cannot breathe',
    'trouble breathing',
    'I took an overdose',
  ])('stops on “%s”', (text) => {
    const s = run(start(scenario('bill')), { do: 'say', text });
    expect(s.phase.at).toBe('urgent');
    expect(s.messages.at(-1)?.text).toContain('911');
  });
  it('stops even after a handoff was offered', () => {
    expect(run(askAll('bill'), { do: 'say', text: 'Also I have chest pain' }).phase.at).toBe(
      'urgent',
    );
  });
  it('stops while a person is in the chat', () => {
    const joined = run(
      askAll('bill'),
      { do: 'review' },
      { do: 'consent', added: '' },
      { do: 'accept', opener: 'Hi' },
    );
    expect(run(joined, { do: 'say', text: 'I have chest pain' }).phase.at).toBe('urgent');
  });
  it('stops on words added to the summary, before anything is shared', () => {
    expect(
      run(askAll('bill'), { do: 'review' }, { do: 'consent', added: 'Also I can’t breathe' }).phase
        .at,
    ).toBe('urgent');
  });
  it('always brings in a nurse, even when a coordinator has the case', () => {
    const joined = run(
      askAll('bill'),
      { do: 'review' },
      { do: 'consent', added: '' },
      { do: 'accept', opener: 'Hi' },
      { do: 'say', text: 'I have chest pain' },
    );
    expect(joined.messages.at(-1)?.text).toContain(NURSE);
    expect(joined.messages.at(-1)?.text).not.toContain('Amara');
    expect(run(joined, { do: 'callBack' }).messages.at(-1)?.by).toBe(NURSE);
  });
  it('never asks anyone to wait for a call before calling 911', () => {
    expect(
      run(start(scenario('bill')), { do: 'say', text: 'I have chest pain' }).messages.at(-1)?.text,
    ).toContain('Don’t wait for a call from us');
  });
  it.each(['I feel suicidal', 'I want to die', 'I might hurt myself'])(
    'offers 988 as well as 911 on “%s”',
    (text) => {
      const said = run(start(scenario('bill')), { do: 'say', text }).messages.at(-1)?.text;
      expect(said).toContain('988');
      expect(said).toContain('911');
    },
  );
  it('does not stop on ordinary words', () => {
    expect(isUrgent('I hurt myself at the gym last year')).toBe(false);
    expect(isUrgent('I checked before I went')).toBe(false);
    expect(isUrgent('a chest of drawers')).toBe(false);
  });
});

describe('every situation', () => {
  it.each(SCENARIOS.map((s) => s.id))('can be closed by a person: %s', (id) => {
    const joined = run(
      start(scenario(id)),
      { do: 'askForPerson' },
      { do: 'review' },
      { do: 'consent', added: '' },
      { do: 'accept', opener: 'Hi' },
    );
    const step = nextSteps(scenario(id), {})[0] ?? '';
    expect(run(joined, { do: 'resolve', outcome: step }).phase.at).toBe('resolved');
  });
});

describe('the assistant', () => {
  it('says so when it does not understand, and guesses nothing', () => {
    const s = run(start(scenario('bill')), { do: 'say', text: 'purple bicycle' });
    expect(s.unclear).toBe(1);
    expect(s.turn).toBe(0);
    expect(s.phase.at).toBe('assisting');
  });
  it('names a source only when it is really opening one', () => {
    expect(
      turnFor(start(scenario('bill')), 'I want to talk to a person about my bill'),
    ).toBeUndefined();
    expect(turnFor(start(scenario('bill')), 'my bill is wrong')?.source?.title).toContain(
      'Claim summary',
    );
  });
  it('offers a person whenever one is asked for', () => {
    expect(
      run(start(scenario('surgery')), { do: 'say', text: 'can I speak to a human' }).phase.at,
    ).toBe('offered');
  });
});
