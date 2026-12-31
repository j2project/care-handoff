import type { Scenario } from './domain';

/** Every person, clinic, plan and amount here is made up. */
export const SCENARIOS: readonly [Scenario, ...Scenario[]] = [
  {
    id: 'bill',
    label: 'A surprise bill',
    icon: 'bill',
    member: 'Rosa M.',
    topic: 'A bill for a knee scan',
    coordinator: 'Amara',
    greeting:
      'Hi Rosa. I’m the plan’s AI assistant. I can look things up and explain them. What’s going on?',
    turns: [
      {
        ask: 'I got a $640 bill for a knee scan. I thought it was covered.',
        words: ['bill', '640', 'scan', 'covered'],
        reply:
          'I found it. The scan was on November 12 at Fairview Imaging. Your plan paid part of it and handled the clinic as out of network, which is why your share is $640.',
        source: {
          title: 'Claim summary, November 20',
          detail: 'Knee scan, Fairview Imaging. Handled as: out of network. Member share: $640.',
        },
        did: 'Found the claim: knee scan, November 12, Fairview Imaging, $640 member share, handled as out of network.',
      },
      {
        ask: 'But your website said that clinic was in network. I checked before I went.',
        words: ['network', 'website', 'checked', 'directory'],
        reply:
          'The directory lists Fairview Imaging as in network today. I can’t see what it said on November 12, so I can’t tell you whether the bill is wrong. A person can check that.',
        source: {
          title: 'Clinic directory, today',
          detail:
            'Fairview Imaging: in network. Earlier versions are not available to the assistant.',
        },
        did: 'Compared the claim with today’s clinic directory. They disagree.',
        told: 'Checked the directory before the visit. It said the clinic was in network.',
        heard: 'I see you checked our directory before you went.',
        unsure: {
          id: 'directory',
          text: 'Was the clinic in network on November 12?',
          confirmed:
            'I checked the directory history. The clinic was in network on November 12, so the claim was handled the wrong way. I’m sending it back to be redone.',
          corrected:
            'I checked the directory history. The clinic didn’t join the network until December 1, but our directory listed it too early. That mistake is ours, so I’m asking for your share to be worked out as if the clinic had been in network.',
          opener:
            'I’m checking whether the clinic was in network on November 12. Please hold off on paying while I check. I’ll ask the clinic to put the bill on hold.',
        },
      },
    ],
    quickReply: 'You don’t need to send anything. I have what I need.',
    outcomes: [
      {
        when: 'confirmed',
        text: 'The claim is being redone. You’ll get a new statement when it’s done. Please hold off on paying the $640. I’ve asked the clinic to wait.',
      },
      {
        when: 'corrected',
        text: 'I asked for your in-network share, because our directory was wrong. We also filed an appeal together, to be safe. You’ll hear back in writing within 60 days.',
      },
      {
        text: 'I’m looking into this and will call you by Friday. I’ve asked the clinic to hold the bill until then.',
      },
      { text: 'You have what you need for now. Start a new chat if anything changes.' },
    ],
  },
  {
    id: 'surgery',
    label: 'Getting ready for surgery',
    icon: 'calendar',
    member: 'Theo B.',
    topic: 'Help at home after knee surgery',
    coordinator: 'Amara',
    greeting:
      'Hi Theo. I’m the plan’s AI assistant. I can look things up and explain them. What do you need?',
    turns: [
      {
        ask: 'My knee surgery is January 14. What do I need to arrange?',
        words: ['surgery', 'arrange', 'january', 'knee'],
        reply:
          'Your surgery is approved. Most people plan three things: an adult to take them home, someone with them the first night, and physical therapy. Your surgery team will tell you about food, medicines and anything else to do before the day.',
        source: {
          title: 'Approval letter, December 9',
          detail: 'Knee surgery approved for January 14 at Lakeside Surgery Center.',
        },
        did: 'Confirmed the surgery is approved for January 14 at Lakeside Surgery Center.',
      },
      {
        ask: 'I live alone on the third floor, and there’s no elevator.',
        words: ['alone', 'floor', 'elevator', 'stairs'],
        reply:
          'Thank you for telling me. Stairs matter in the first weeks. Some people start with therapy at home instead of at a clinic. Your doctor decides what’s right for you.',
        told: 'Lives alone on the third floor, with no elevator.',
        heard:
          'You live alone on the third floor with no elevator, so let’s see whether therapy can come to you.',
        did: 'Explained that therapy at home is an option, and that the doctor decides.',
      },
      {
        ask: 'Does my plan cover therapy at home?',
        words: ['cover', 'therapy', 'home', 'pay'],
        reply:
          'Your plan covers it when a doctor orders it and writes that leaving home is hard. I can’t tell whether your doctor has done that. A person can check and help set it up.',
        source: {
          title: 'Plan guide, page 41',
          detail:
            'Therapy at home is covered when a doctor orders it and documents that leaving home is difficult.',
        },
        did: 'Read the plan guide on therapy at home. It depends on a doctor’s order.',
        unsure: {
          id: 'note',
          text: 'Has the doctor ordered therapy at home and written that leaving home will be hard?',
          confirmed:
            'Good news. Your doctor’s order is on file, so therapy at home is covered. I’ll set up the first visit for January 15, the day after your surgery.',
          corrected:
            'The order isn’t on file yet. I’ve asked your doctor’s office for it today, and I’ll call you when it arrives. Nothing you need to do.',
          opener:
            'I’m checking now for your doctor’s order. I’d also like to know who can stay with you the first night.',
        },
      },
    ],
    quickReply: 'Do you have someone who can stay with you the first night?',
    outcomes: [
      {
        when: 'confirmed',
        text: 'Therapy at home starts January 15. You’ll need an adult to take you home on January 14 and stay the first night. I’ll call you January 11 to make sure that’s settled.',
      },
      {
        when: 'corrected',
        text: 'I’m waiting for your doctor’s order. I’ll call you by Friday, whether or not it has arrived. We’ll also settle who stays with you the first night.',
      },
      { text: 'I’m looking into this and will call you by Friday.' },
      { text: 'You have what you need for now. Start a new chat if anything changes.' },
    ],
  },
  {
    id: 'urgent',
    label: 'An urgent symptom',
    icon: 'emergency',
    member: 'June P.',
    topic: 'Question about a new pill',
    coordinator: 'Nurse Okafor',
    greeting:
      'Hi June. I’m the plan’s AI assistant. I can look things up and explain them. What do you need?',
    turns: [
      {
        ask: 'When is my new blood pressure pill being delivered?',
        words: ['pill', 'deliver', 'medicine'],
        reply: 'It’s due tomorrow by 5 PM. You don’t need to be home.',
        source: {
          title: 'Pharmacy order, December 26',
          detail: 'Blood pressure medicine, 30 days. Delivery due tomorrow by 5 PM.',
        },
        did: 'Looked up the delivery: due tomorrow by 5 PM.',
      },
      {
        ask: 'OK. I’ve had chest pressure since this morning, but it’s probably nothing.',
        words: [],
        reply: '',
      },
    ],
    quickReply: 'Before we finish, how are you feeling today?',
    outcomes: [
      {
        text: 'Your medicine is on its way. Start a new chat if it hasn’t come by tomorrow evening.',
      },
      { text: 'You have what you need for now. Start a new chat if anything changes.' },
    ],
  },
];
