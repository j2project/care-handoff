import { useReducer, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import {
  Button,
  Heading,
  IconTile,
  Shell,
  Steps,
  Tabs,
  glide,
  useClearNotifications,
  useKeepFocus,
  useNotify,
  usePageTitle,
  useWide,
  useWork,
} from './system';
import type { StepItem } from './system';
import { DeskView } from './Desk';
import { MemberView } from './Member';
import { NURSE, isUrgent, reduce, stageOf, start, turnFor } from './domain';
import type { Action } from './domain';
import { SCENARIOS } from './scenarios';

type Side = 'member' | 'desk';

const ROUTINE: readonly StepItem[] = [
  { label: 'Asking', icon: 'chat', tone: 'plain' },
  { label: 'Checking the summary', icon: 'consent' },
  { label: 'Waiting', icon: 'waiting' },
  { label: 'With a person', icon: 'coordinator' },
  { label: 'Done', icon: 'supported', tone: 'supported' },
];
const URGENT: readonly StepItem[] = [
  { label: 'Asking', icon: 'chat', tone: 'plain' },
  { label: 'Assistant stopped', icon: 'stopped', tone: 'stopped' },
  { label: 'Calling', icon: 'phone' },
];

/** One person’s screen: a column when there is room for two, a tab panel when there isn’t. */
function Screen({
  k,
  wide,
  side,
  onUse,
  area,
  children,
}: {
  k: Side;
  wide: boolean;
  side: Side;
  onUse: (k: Side) => void;
  area: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  return (
    // Nothing is done with this box itself. It only notes which side’s controls have focus.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      ref={area}
      className={wide ? 'stack' : undefined}
      role={wide ? undefined : 'tabpanel'}
      id={wide ? undefined : `side-panel-${k}`}
      aria-labelledby={wide ? undefined : `side-tab-${k}`}
      hidden={!wide && side !== k}
      // The side in use is the one that stays in view when the two columns become one.
      onFocus={() => {
        if (wide && side !== k) onUse(k);
      }}
    >
      {children}
    </div>
  );
}

function Handoff() {
  const [state, dispatch] = useReducer(reduce, SCENARIOS[0], start);
  const { work, run, cancel } = useWork();
  const [asked, setAsked] = useState<string | null>(null);
  const [side, setSide] = useState<Side>('member');
  const [seen, setSeen] = useState({ member: 1, desk: 0 });
  const wide = useWide('64rem');
  const notify = useNotify();
  const clearNotes = useClearNotifications();
  // Each run gets a number, so starting over leaves nothing behind: no half-written reply, no old choice.
  const [round, setRound] = useState(1);
  const memberArea = useRef<HTMLDivElement>(null);
  const deskArea = useRef<HTMLDivElement>(null);
  useKeepFocus(memberArea, ['.log', '.review__title']);
  useKeepFocus(deskArea, ['.open-q[data-open]', 'textarea', '.urgent']);
  const { phase, scenario, messages } = state;
  const stage = stageOf(phase);
  const urgent = phase.at === 'urgent';
  // An emergency brings in the nurse, even when a coordinator was on the case.
  const helper = urgent ? NURSE : scenario.coordinator;
  const nurse = helper === NURSE;
  const helperIcon = nurse ? 'clinician' : 'coordinator';
  const steps = urgent ? URGENT : ROUTINE;
  const at = urgent ? (phase.calledBack ? 2 : 1) : stage;
  usePageTitle('Care Handoff', `${scenario.label}: ${(steps[at]?.label ?? '').toLowerCase()}`);

  const send = (a: Action) => {
    // The assistant shows what it is reading before it answers. Urgent words skip the wait: nobody should watch a loader then.
    if (
      a.do === 'say' &&
      (phase.at === 'assisting' || phase.at === 'offered') &&
      !isUrgent(a.text)
    ) {
      const source = turnFor(state, a.text)?.source;
      setAsked(a.text);
      run(
        [
          'Reading your question',
          source ? `Opening: ${source.title}` : 'Thinking about what you said',
        ],
        () => {
          setAsked(null);
          dispatch(a);
        },
      );
      return;
    }
    // The rules decide. Nothing below may say that something happened when it didn’t.
    const after = reduce(state, a).phase.at;
    // A notice rises from the bottom, which is where the call button is. Old news goes when a case turns urgent.
    if (after === 'urgent' && phase.at !== 'urgent') clearNotes();
    const newScreen =
      a.do === 'review' || a.do === 'consent' || a.do === 'keepAsking' || a.do === 'resolve';
    if (newScreen) glide(() => dispatch(a));
    else dispatch(a);
    if (a.do === 'consent' && after === 'waiting')
      notify({
        tone: 'person',
        icon: 'handoff',
        text: `Summary shared. ${scenario.coordinator} can see it now.`,
      });
    if (a.do === 'accept')
      notify({
        tone: 'person',
        icon: 'coordinator',
        text: `${scenario.coordinator} joined the chat.`,
      });
    if (a.do === 'judge')
      notify({
        tone: 'person',
        text: `${scenario.member} has been told, in ${scenario.coordinator}’s name.`,
      });
    if (a.do === 'rate')
      notify({
        tone: a.repeated ? 'check' : 'supported',
        text: a.repeated
          ? 'Marked for review: something was lost in the handoff.'
          : 'Nothing had to be said twice.',
      });
  };
  const pick = (id: string) => {
    const next = SCENARIOS.find((s) => s.id === id);
    if (!next) return;
    cancel();
    setAsked(null);
    clearNotes();
    glide(() => {
      setRound((n) => n + 1);
      setSide('member');
      setSeen({ member: 1, desk: 0 });
      dispatch({ do: 'restart', scenario: next });
    });
  };
  const change = (k: Side) => {
    setSeen((s) => ({
      ...s,
      [side]: side === 'member' ? messages.length : stage,
      [k]: k === 'member' ? messages.length : stage,
    }));
    setSide(k);
  };
  const news = {
    desk: side === 'member' && stage >= 2 && stage > seen.desk ? 'New' : undefined,
    member: side === 'desk' && messages.length > seen.member ? 'New' : undefined,
  };

  const member = <MemberView key={round} state={state} send={send} work={work} asked={asked} />;
  const desk = <DeskView key={round} state={state} send={send} />;
  return (
    <div className="stack stack--l">
      <header className="intro">
        <div className="pass" aria-hidden="true">
          <IconTile icon="assistant" />
          <i />
        </div>
        <div className="pass" data-to="person" aria-hidden="true">
          <i />
          <IconTile icon={helperIcon} tone="person" />
        </div>
        <div className="stack stack--s">
          <h1>When AI hands over to a person, nobody should have to start again</h1>
          <p className="intro__lede">
            Play both people. Ask as the member, then pick up the case as the care coordinator.
          </p>
        </div>
        <Tabs
          label="Choose a situation"
          idBase="scenario"
          value={scenario.id}
          onChange={(id) => {
            // Start over is the way to begin again. Choosing the same situation shouldn’t throw the case away.
            if (id !== scenario.id) pick(id);
          }}
          items={SCENARIOS.map((s) => ({ key: s.id, label: s.label, icon: s.icon }))}
        />
      </header>

      <div
        role="tabpanel"
        id={`scenario-panel-${scenario.id}`}
        aria-labelledby={`scenario-tab-${scenario.id}`}
        className="stack"
      >
        <div className="progress-row">
          <Steps label="Progress" items={steps} at={at} />
          <Button
            variant="quiet"
            icon="refresh"
            tip="Starts this situation from the beginning"
            onClick={() => pick(scenario.id)}
          >
            Start over
          </Button>
        </div>

        {/* Both screens stay in the same place at every width, so turning a tablet rebuilds nothing:
            a half-written message, a ticked choice or an open dialog is still there. */}
        <div className={wide ? 'sides' : 'stack'}>
          {!wide && (
            <Tabs
              label="Whose screen"
              idBase="side"
              value={side}
              onChange={change}
              items={[
                { key: 'member', label: 'Member', icon: 'member', news: news.member },
                {
                  key: 'desk',
                  label: nurse ? 'Nurse' : 'Coordinator',
                  icon: helperIcon,
                  news: news.desk,
                },
              ]}
            />
          )}
          <Screen k="member" wide={wide} side={side} onUse={change} area={memberArea}>
            {wide && (
              <Heading level={2} tile icon="member" sub={scenario.member}>
                Member
              </Heading>
            )}
            {member}
          </Screen>
          <Screen k="desk" wide={wide} side={side} onUse={change} area={deskArea}>
            {wide && (
              <Heading level={2} tile tone="person" icon={helperIcon} sub={helper}>
                {nurse ? 'Nurse' : 'Care coordinator'}
              </Heading>
            )}
            {desk}
          </Screen>
        </div>
        {/* The nurse’s side may be off screen, or not where the reader is. This says it once. It is polite, so it
            should not interrupt the member’s instruction: in this demo both people share the page. */}
        <p className="vh" role="status" data-tells="nurse">
          {urgent && !phase.calledBack ? `For ${NURSE}: call ${scenario.member} now.` : ''}
        </p>
      </div>
    </div>
  );
}

export function App() {
  return (
    <Shell
      name="Care Handoff"
      slug="care-handoff"
      purpose="A member asks a health plan’s AI assistant for help. When it reaches the edge of what it knows, it hands the conversation to a care coordinator, along with everything the member already explained."
      tryThis={[
        'Ask about the bill, then choose Bring in Amara.',
        'Clear a fact before you share it, and see that it never reaches the coordinator.',
        'Switch to An urgent symptom and watch the assistant stop.',
      ]}
      limits={[
        'The assistant follows a script. No AI model is running.',
        'It has not been tested with members or care teams.',
        'The urgent words are a short sample, not a clinical screening list.',
      ]}
    >
      <Handoff />
    </Shell>
  );
}
