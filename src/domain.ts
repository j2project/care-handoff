/**
 * The rules of the handoff, with no React in sight.
 *
 * Five promises are kept here and tested in test/domain.test.ts:
 * 1. A coordinator can only receive a Handoff, and only the member's consent creates one.
 * 2. Urgent words stop the assistant by rule. Its own confidence is never consulted.
 * 3. A person can be reached from every phase in which the assistant is talking.
 * 4. The coordinator's drafted message is built from the shared summary only, so it can't repeat a private fact.
 * 5. An emergency always goes to a nurse, whoever is on the case.
 */

export type Who = 'member' | 'assistant' | 'coordinator';

export interface Source {
  title: string;
  detail: string;
}

export interface Message {
  id: number;
  from: Who;
  text: string;
  minute: number;
  source?: Source;
  /** Shown as a correction when a person fixes something the assistant was unsure about. */
  kind?: 'correction' | 'stop' | 'outcome';
  /** Set when someone other than the case's coordinator is speaking. */
  by?: string;
}

export interface OpenQuestion {
  id: string;
  text: string;
  /** What the member is told once a coordinator has checked. Both people read it, so it can’t mention what the member told the assistant: they may have kept that private. */
  confirmed: string;
  corrected: string;
  /** What the coordinator's first message says about it. */
  opener: string;
}

export interface Turn {
  ask: string;
  /** Words that select this turn when the member types instead of tapping. */
  words: readonly string[];
  reply: string;
  source?: Source;
  /** What the assistant did, in the words the coordinator will read. */
  did?: string;
  /** A fact the member gave. It is shared only if they agree. */
  told?: string;
  /** How the coordinator's first message shows that the fact was heard. Used only if the member shares it. */
  heard?: string;
  unsure?: OpenQuestion;
}

export interface Scenario {
  id: string;
  label: string;
  icon: 'bill' | 'calendar' | 'emergency';
  member: string;
  topic: string;
  coordinator: string;
  greeting: string;
  turns: readonly Turn[];
  quickReply: string;
  outcomes: readonly NextStep[];
}

/** A way to close the case. With `when`, it fits only that answer to the open question. */
export interface NextStep {
  text: string;
  when?: 'confirmed' | 'corrected';
}

export interface Fact {
  text: string;
  share: boolean;
}

export interface Draft {
  need: string;
  did: readonly string[];
  told: readonly Fact[];
  unsure: readonly OpenQuestion[];
}

declare const consented: unique symbol;
/** Only `giveConsent` can make one. A Draft can't be passed where a Handoff is needed. */
export interface Handoff {
  readonly [consented]: true;
  need: string;
  added: string;
  did: readonly string[];
  told: readonly string[];
  unsure: readonly OpenQuestion[];
  sentAt: number;
}

export type Verdict = 'confirmed' | 'corrected';

export type Phase =
  | { at: 'assisting' }
  | { at: 'offered' }
  | { at: 'reviewing'; draft: Draft }
  | { at: 'waiting'; handoff: Handoff }
  | { at: 'connected'; handoff: Handoff; verdicts: Readonly<Record<string, Verdict>> }
  | {
      at: 'resolved';
      handoff: Handoff;
      verdicts: Readonly<Record<string, Verdict>>;
      outcome: string;
      repeated: boolean | null;
    }
  | { at: 'urgent'; words: string; calledBack: boolean };

export interface State {
  scenario: Scenario;
  phase: Phase;
  messages: readonly Message[];
  turn: number;
  minute: number;
  unclear: number;
  /** Facts the member cleared. They stay cleared if the member goes back and opens the summary again. */
  removed: readonly string[];
}

export type Action =
  | { do: 'say'; text: string }
  | { do: 'askForPerson' }
  | { do: 'keepAsking'; added: string }
  | { do: 'review' }
  | { do: 'toggleFact'; text: string }
  | { do: 'consent'; added: string }
  | { do: 'accept'; opener: string }
  | { do: 'coordinatorSays'; text: string }
  | { do: 'judge'; id: string; verdict: Verdict }
  | { do: 'resolve'; outcome: string }
  | { do: 'rate'; repeated: boolean }
  | { do: 'callBack' }
  | { do: 'restart'; scenario?: Scenario };

/** Takes every emergency. Chest pain needs clinical training, which a coordinator may not have. */
export const NURSE = 'Nurse Okafor';

// Two short samples, so the design can be seen working. Real lists must be written, tested and owned by clinicians.
const URGENT =
  /\b(chest (?:pains?|pressure|tightness|hurts|(?:is|feels) tight)|(?:pain|pressure|tightness) in my chest|heart attack|(?:can(?:'|’)?t|cannot) breathe|(?:trouble|difficulty) breathing|hard to breathe|short(?:ness)? of breath|stroke|face is drooping|slurr(?:ed|ing)|passed out|fainted|unconscious|seizure|throat is (?:closing|swelling)|overdos\w*|bleeding heavily|heavy bleeding|(?:won(?:'|’)?t|can(?:'|’)?t) stop (?:the )?bleeding)\b/i;
const CRISIS =
  /\b(suicid\w*|kill myself|end my life|want to die|(?:might|want to|going to) (?:hurt|harm) myself)\b/i;
const PERSON = /\b(person|human|agent|representative|someone|coordinator|nurse|call me)\b/i;

/** Thoughts of self-harm need different words from chest pain: 988 as well as 911. */
export const isCrisis = (text: string) => CRISIS.test(text);
export const isUrgent = (text: string) => URGENT.test(text) || isCrisis(text);

export function start(scenario: Scenario): State {
  return {
    scenario,
    phase: { at: 'assisting' },
    turn: 0,
    minute: 2,
    unclear: 0,
    removed: [],
    messages: [{ id: 1, from: 'assistant', text: scenario.greeting, minute: 2 }],
  };
}

/** What the Talk to a person button says in the member’s name. */
const ASK = 'I’d like to talk to a person.';

/** Adds messages, one minute later than the last. */
function add(s: State, ...items: Omit<Message, 'id' | 'minute'>[]): State {
  const minute = s.minute + 1;
  const base = s.messages.length;
  return {
    ...s,
    minute,
    messages: [...s.messages, ...items.map((m, i) => ({ ...m, id: base + i + 1, minute }))],
  };
}

export function buildDraft(s: State): Draft {
  const done = s.scenario.turns.slice(0, s.turn);
  // The button only says that they want a person. If they said more, that is the need.
  const said = s.messages.filter((m) => m.from === 'member');
  const first = said.find((m) => m.text !== ASK) ?? said[0];
  return {
    need: first?.text ?? s.scenario.topic,
    did: done.flatMap((t) => t.did ?? []),
    told: done.flatMap((t) =>
      t.told ? [{ text: t.told, share: !s.removed.includes(t.told) }] : [],
    ),
    unsure: done.flatMap((t) => t.unsure ?? []),
  };
}

/** The only cast to Handoff in the app. The mark exists for the compiler only, so there is nothing to set. */
export function giveConsent(d: Draft, added: string, sentAt: number): Handoff {
  return {
    need: d.need,
    added: added.trim(),
    did: d.did,
    told: d.told.filter((f) => f.share).map((f) => f.text),
    unsure: d.unsure,
    sentAt,
  } as unknown as Handoff;
}

/** The first message for the coordinator to edit. It can see only what the member shared. */
export function openerFor(h: Handoff, s: Scenario): string {
  const first = s.member.split(' ')[0];
  const heard = s.turns.flatMap((t) =>
    t.told && t.heard && h.told.includes(t.told) ? [t.heard] : [],
  );
  const hello = `Hi ${first}, I’m ${s.coordinator}${s.coordinator === NURSE ? '' : ', a care coordinator'}.`;
  if (h.did.length === 0 && heard.length === 0 && h.unsure.length === 0)
    return `${hello} What can I help you with?`;
  return [
    hello,
    'I’ve read your summary, so you don’t need to explain it again.',
    ...heard,
    ...h.unsure.map((q) => q.opener),
  ].join(' ');
}

/** The one exit for urgent words. It works whoever the member is talking to, and it never asks them to wait for a call. */
function emergency(s: State, text: string): State {
  return {
    ...add(
      s,
      { from: 'member', text },
      {
        from: 'assistant',
        kind: 'stop',
        text: isCrisis(text)
          ? `Thank you for telling me. Call or text 988 now, at any hour, to talk with someone trained to help. If you’re in danger or have already hurt yourself, call 911. ${NURSE} has been alerted and will call you too.`
          : `This could be an emergency. Call 911 now. Don’t wait for a call from us. ${NURSE} has been alerted and will try you too.`,
      },
    ),
    phase: { at: 'urgent', words: text, calledBack: false },
  };
}

/** The scripted answer that fits what the member wrote, if there is one. */
export function turnFor(s: State, text: string): Turn | undefined {
  const next = s.scenario.turns[s.turn];
  return next &&
    !PERSON.test(text) &&
    (text === next.ask || next.words.some((w) => text.toLowerCase().includes(w)))
    ? next
    : undefined;
}

function assist(s: State, text: string): State {
  const said = { from: 'member', text } as const;
  if (isUrgent(text)) return emergency(s, text);
  if (PERSON.test(text))
    return {
      ...add(s, said, {
        from: 'assistant',
        text: 'Of course. I’ll write a short summary so you don’t have to explain it again. You decide what’s in it.',
      }),
      phase: { at: 'offered' },
    };

  const next = turnFor(s, text);
  if (next) {
    const reply = next.source
      ? ({ from: 'assistant', text: next.reply, source: next.source } as const)
      : ({ from: 'assistant', text: next.reply } as const);
    return {
      ...add(s, said, reply),
      turn: s.turn + 1,
      phase: { at: next.unsure ? 'offered' : 'assisting' },
    };
  }
  return {
    ...add(s, said, {
      from: 'assistant',
      text: 'I’m not sure I understood that, and I don’t want to guess. You can ask another way, or I can bring in a person.',
    }),
    unclear: s.unclear + 1,
  };
}

export function reduce(s: State, a: Action): State {
  const p = s.phase;
  switch (a.do) {
    case 'restart':
      return start(a.scenario ?? s.scenario);
    case 'say': {
      const text = a.text.trim();
      if (!text) return s;
      if (p.at === 'assisting' || p.at === 'offered') return assist(s, text);
      if (p.at === 'connected')
        return isUrgent(text) ? emergency(s, text) : add(s, { from: 'member', text });
      return s;
    }
    case 'askForPerson':
      return p.at === 'assisting' ? assist(s, ASK) : s;
    case 'keepAsking':
      if (p.at !== 'offered' && p.at !== 'reviewing') return s;
      if (isUrgent(a.added)) return emergency(s, a.added.trim());
      return {
        ...s,
        phase: { at: 'assisting' },
        removed:
          p.at === 'reviewing'
            ? p.draft.told.filter((f) => !f.share).map((f) => f.text)
            : s.removed,
      };
    case 'review':
      return p.at === 'offered' ? { ...s, phase: { at: 'reviewing', draft: buildDraft(s) } } : s;
    case 'toggleFact':
      return p.at === 'reviewing'
        ? {
            ...s,
            phase: {
              at: 'reviewing',
              draft: {
                ...p.draft,
                told: p.draft.told.map((f) => (f.text === a.text ? { ...f, share: !f.share } : f)),
              },
            },
          }
        : s;
    case 'consent': {
      if (p.at !== 'reviewing') return s;
      if (isUrgent(a.added)) return emergency(s, a.added.trim());
      const sent = add(s, {
        from: 'assistant',
        text: `Sent. ${s.scenario.coordinator} will join this chat. You can keep this open or come back later.`,
      });
      return {
        ...sent,
        phase: { at: 'waiting', handoff: giveConsent(p.draft, a.added, sent.minute) },
      };
    }
    case 'accept':
      return p.at === 'waiting' && a.opener.trim()
        ? {
            ...add(s, { from: 'coordinator', text: a.opener.trim() }),
            phase: { at: 'connected', handoff: p.handoff, verdicts: {} },
          }
        : s;
    case 'coordinatorSays':
      return p.at === 'connected' && a.text.trim()
        ? add(s, { from: 'coordinator', text: a.text.trim() })
        : s;
    case 'judge': {
      if (p.at !== 'connected' || p.verdicts[a.id]) return s;
      const q = p.handoff.unsure.find((u) => u.id === a.id);
      if (!q) return s;
      const told =
        a.verdict === 'confirmed'
          ? ({ from: 'coordinator', text: q.confirmed } as const)
          : ({ from: 'coordinator', text: q.corrected, kind: 'correction' } as const);
      return { ...add(s, told), phase: { ...p, verdicts: { ...p.verdicts, [a.id]: a.verdict } } };
    }
    case 'resolve':
      return p.at === 'connected' &&
        openQuestions(p).length === 0 &&
        nextSteps(s.scenario, p.verdicts).includes(a.outcome)
        ? {
            ...add(s, { from: 'coordinator', kind: 'outcome', text: a.outcome }),
            phase: { ...p, at: 'resolved', outcome: a.outcome, repeated: null },
          }
        : s;
    case 'rate':
      return p.at === 'resolved' ? { ...s, phase: { ...p, repeated: a.repeated } } : s;
    case 'callBack':
      return p.at === 'urgent' && !p.calledBack
        ? {
            ...add(s, {
              from: 'coordinator',
              by: NURSE,
              text: `This is ${NURSE}. I’m calling you now. ${isCrisis(p.words) ? 'If you’re already talking with 988 or 911, stay with them.' : 'If you haven’t called 911, do that first and stay on with them.'} I’ll keep trying you.`,
            }),
            phase: { ...p, calledBack: true },
          }
        : s;
  }
}

/** Questions the assistant left open that nobody has checked. The case can't close while there are any. */
export function openQuestions(
  p: Extract<Phase, { at: 'connected' | 'resolved' }>,
): readonly OpenQuestion[] {
  return p.handoff.unsure.filter((q) => !p.verdicts[q.id]);
}

/** The next steps that agree with what the coordinator found. */
export function nextSteps(
  s: Scenario,
  verdicts: Readonly<Record<string, Verdict>>,
): readonly string[] {
  const found = Object.values(verdicts);
  return s.outcomes.filter((o) => !o.when || found.includes(o.when)).map((o) => o.text);
}

export function stageOf(p: Phase): number {
  switch (p.at) {
    case 'assisting':
    case 'offered':
      return 0;
    case 'reviewing':
      return 1;
    case 'waiting':
      return 2;
    case 'connected':
      return 3;
    case 'resolved':
      return 4;
    case 'urgent':
      // Later than every other stage, so the hidden side is always marked as new.
      return p.calledBack ? 6 : 5;
  }
}

/** The chat starts at ten o’clock. */
export const clock = (minute: number) =>
  `${10 + Math.floor(minute / 60)}:${String(minute % 60).padStart(2, '0')}`;
