import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { connect, share } from './views';

test('a bill question goes from the assistant to a person and back, once', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await connect(page);
  await page.getByRole('button', { name: 'No, it isn’t' }).click();
  await expect(page.locator('.open-q')).toBeFocused();
  await expect(page.getByRole('log')).toContainText('correcting the assistant');
  await page.getByRole('button', { name: 'Close with next steps' }).click();
  await page.getByRole('button', { name: 'Send and close' }).click();
  await expect(page.getByText('Choose what happens next.', { exact: true })).toBeVisible();
  await page.getByRole('radio', { name: /appeal together/ }).check();
  await page.getByRole('button', { name: 'Send and close' }).click();
  await page.getByRole('button', { name: 'No', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Case closed' })).toBeVisible();
  await expect(page.getByText('No. The summary did its job')).toBeVisible();
});

test('works from the keyboard, and Escape returns focus to the button', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main')).toBeFocused();
  const about = page.getByRole('button', { name: 'About this prototype' });
  await about.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(about).toBeFocused();
});

test('on a phone, the hidden side says that something changed', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: /640 bill/ }).click();
  await page.getByRole('button', { name: /in network/ }).click();
  await page.getByRole('button', { name: 'Bring in Amara' }).click();
  await page.getByRole('button', { name: 'Share with Amara' }).click();
  await expect(page.getByRole('tab', { name: /Coordinator New/ })).toBeVisible();
});

test('on a phone, an emergency marks the nurse’s side as new', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await connect(page);
  await page.getByRole('tab', { name: /Member/ }).click();
  await page.getByRole('textbox', { name: 'Your message' }).fill('I have chest pain');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByRole('tab', { name: /Nurse New/ })).toBeVisible();
});

test('choosing the situation that is already open keeps the case', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /640 bill/ }).click();
  await expect(page.getByRole('log')).toContainText('I found it.');
  await page.getByRole('tab', { name: 'A surprise bill' }).click();
  await expect(page.getByRole('log')).toContainText('I found it.');
});

test('Cancel takes the error away with the dialog', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await connect(page);
  await page.getByRole('button', { name: 'No, it isn’t' }).click();
  await page.getByRole('button', { name: 'Close with next steps' }).click();
  await page.getByRole('button', { name: 'Send and close' }).click();
  await expect(page.getByText('Choose what happens next.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Close with next steps' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByText('Choose what happens next.', { exact: true })).toBeHidden();
});

test.describe('with motion on', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('the keyboard keeps its place while the assistant works', async ({ page }) => {
    await page.goto('/');
    const box = page.getByRole('textbox', { name: 'Your message' });
    await box.fill('My bill is wrong');
    await box.press('Enter');
    await expect(page.getByText('The AI assistant is working')).toBeVisible();
    await expect(box).toBeFocused();
    await expect(page.getByText('I found it.')).toBeVisible();
    await expect(box).toBeFocused();
    await box.pressSequentially('And another thing');
    await expect(box).toHaveValue('And another thing');
  });

  test('the assistant names what it is reading, then answers', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /640 bill/ }).click();
    await expect(page.getByText('The AI assistant is working')).toBeVisible();
    await expect(page.getByText('Opening: Claim summary, November 20')).toBeVisible();
    await expect(page.getByText(/handled the clinic as out of network/)).toBeVisible();
    await expect(page.getByText('The AI assistant is working')).toBeHidden();
  });

  test('H19 the instruction takes the keyboard also when the screen glides', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /640 bill/ }).click();
    await page.getByRole('button', { name: /in network/ }).click();
    await page.getByRole('button', { name: 'Bring in Amara' }).click();
    await page.getByRole('textbox', { name: /Anything to add/ }).fill('I have chest pain');
    await page.getByRole('button', { name: 'Not now' }).click();
    await expect(page.locator('.bubble[data-kind="stop"]')).toBeFocused();
  });

  test('urgent words never wait behind a loader', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('textbox', { name: 'Your message' }).fill('I have chest pain');
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.getByRole('button', { name: 'Call 911' })).toBeVisible({ timeout: 400 });
  });
});

test('an emergency during a billing chat goes to the nurse', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await connect(page);
  // The drawing beside the headline shows the same person as the desk below it.
  const drawn = page.locator('.pass[data-to] svg'),
    desk = page.locator('.sides > :last-child > .j-head svg');
  const coordinator = await drawn.innerHTML();
  expect(await desk.innerHTML()).toBe(coordinator);
  await page.getByRole('textbox', { name: 'Your message' }).fill('My chest hurts');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByRole('heading', { name: 'Nurse', exact: true })).toBeVisible();
  expect(await drawn.innerHTML()).not.toBe(coordinator);
  expect(await drawn.innerHTML()).toBe(await desk.innerHTML());
  await expect(page.getByRole('log')).toContainText('Don’t wait for a call from us');
});

test('thoughts of self-harm bring up 988 first, and 911', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Your message' }).fill('I want to die');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByRole('button', { name: 'Call or text 988' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Call 911' })).toBeVisible();
});

// A screen reader should read what takes the keyboard. Without this, the instruction is one more line in the chat.
const typed = (words: string) => async (page: Page) => {
  const box = page.getByRole('textbox', { name: 'Your message' });
  await box.fill(words);
  await box.press('Enter');
};
const suggested = async (page: Page) => {
  await page.getByRole('tab', { name: /urgent symptom/ }).click();
  await page.getByRole('button', { name: /blood pressure pill/ }).click();
  await page.getByRole('button', { name: /chest pressure/ }).click();
};
const added = (button: string) => async (page: Page) => {
  await page.getByRole('button', { name: /640 bill/ }).click();
  await page.getByRole('button', { name: /in network/ }).click();
  await page.getByRole('button', { name: 'Bring in Amara' }).click();
  await page.getByRole('textbox', { name: /Anything to add/ }).fill('I have chest pain');
  await page.getByRole('button', { name: button }).click();
};
for (const [how, send, words, call] of [
  ['typed', typed('I have chest pain'), 'Call 911 now', 'Call 911'],
  ['pressed as a suggestion', suggested, 'Call 911 now', 'Call 911'],

  ['added to a summary that isn’t shared', added('Not now'), 'Call 911 now', 'Call 911'],
  ['added to a summary that is shared', added('Share with Amara'), 'Call 911 now', 'Call 911'],
  [
    'typed with a person in the chat',
    async (page: Page) => {
      await connect(page);
      await typed('My chest hurts')(page);
    },
    'Call 911 now',
    'Call 911',
  ],
  ['about self-harm', typed('I want to die'), 'Call or text 988 now', 'Call or text 988'],
] as const) {
  test(`H19 urgent words ${how} put the keyboard on the instruction, with ${call} next`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await send(page);
    const instruction = page.locator('.bubble[data-kind="stop"]');
    await expect(instruction).toContainText(words);
    await expect(instruction).toBeFocused();
    await expect(instruction).toBeInViewport({ ratio: 1 });
    const button = page.getByRole('button', { name: call });
    await expect(button).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Tab');
    await expect(button).toBeFocused();
  });
}

test('H19 starting the call leaves the keyboard on the nurse’s side', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await typed('I have chest pain')(page);
  await page.getByRole('button', { name: 'I’m calling now' }).click();
  await expect(page.locator('.urgent')).toBeFocused();
});

test('H20 the nurse’s side is told once in words, also when it is off screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  // The line is there and empty before it speaks. One that arrives already filled often isn’t read.
  const line = page.locator('[data-tells="nurse"]');
  await expect(line).toBeAttached();
  await expect(line).toHaveText('');
  await typed('I have chest pain')(page);
  await expect(line).toHaveText('For Nurse Okafor: call Rosa M. now.');
  await expect(page.locator('.bubble[data-kind="stop"]')).toBeInViewport({ ratio: 1 });
  await page.getByRole('tab', { name: /Nurse/ }).click();
  await page.getByRole('button', { name: 'I’m calling now' }).click();
  await expect(line).toHaveText('');
});

/** How much of the emergency instruction shows inside the chat, in percent. */
const shownInChat = (page: Page) =>
  page.locator('.bubble[data-kind="stop"]').evaluate((bubble) => {
    const own = bubble.getBoundingClientRect(),
      chat = bubble.closest('.log')?.getBoundingClientRect();
    if (!chat) return 0;
    const seen = Math.min(own.bottom, chat.bottom) - Math.max(own.top, chat.top);
    return Math.round((100 * Math.max(0, seen)) / own.height);
  });
/** Two drawn frames, so a change of size has reached the page’s own code. */
const settled = (page: Page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );

/** A late font makes the chat longer, and the chat follows. A test reads its place after that. */
const atRest = async (page: Page) => {
  await page.evaluate(() => document.fonts.ready);
  await settled(page);
};

test('H21 the instruction stays in sight in the chat when the window gets shorter', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await suggested(page);
  await expect.poll(() => shownInChat(page)).toBe(100);
  await page.setViewportSize({ width: 1440, height: 620 });
  await expect.poll(() => shownInChat(page)).toBe(100);
});

test('H21 the instruction stays in sight in the chat when fonts arrive late', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // Held until the instruction is on the page, so the chat grows after it has scrolled.
  const held: (() => Promise<void>)[] = [];
  await page.route(/\.woff2$/, (route) => {
    held.push(() => route.continue());
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await suggested(page);
  await expect(page.locator('.bubble[data-kind="stop"]')).toBeVisible();
  expect(held.length).toBeGreaterThan(0);
  await Promise.all(held.map((go) => go()));
  await page.evaluate(() => document.fonts.ready);
  await settled(page);
  await expect.poll(() => shownInChat(page)).toBe(100);
});

test('H21 somebody who has scrolled up to read is left where they are', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await suggested(page);
  await expect.poll(() => shownInChat(page)).toBe(100);
  await atRest(page);
  const chat = page.getByRole('log');
  await chat.evaluate((el) => el.scrollTo({ top: 0, behavior: 'instant' }));
  await settled(page);
  await page.setViewportSize({ width: 1440, height: 620 });
  await settled(page);
  expect(await chat.evaluate((el) => el.scrollTop)).toBe(0);
  // Back at the end, the chat follows again.
  // The chat has its full height again first, so that shrinking it changes something.
  await page.setViewportSize({ width: 1440, height: 900 });
  await settled(page);
  await chat.evaluate((el) => el.scrollTo({ top: el.scrollHeight, behavior: 'instant' }));
  await settled(page);
  await page.setViewportSize({ width: 1440, height: 620 });
  await expect.poll(() => shownInChat(page)).toBe(100);
});

test('H21 the instruction is still in sight after a look at the nurse’s side', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await suggested(page);
  await expect.poll(() => shownInChat(page)).toBe(100);
  await page.getByRole('tab', { name: /Nurse/ }).click();
  await page.getByRole('tab', { name: /Member/ }).click();
  await settled(page);
  await expect.poll(() => shownInChat(page)).toBe(100);
});

test('H21 opening a source doesn’t make the chat run to its end', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await suggested(page);
  await expect.poll(() => shownInChat(page)).toBe(100);
  await atRest(page);
  const chat = page.getByRole('log');
  const at = () => chat.evaluate((el) => el.scrollTop);
  const before = await at();
  await chat.getByText('Pharmacy order, December 26').click();
  await settled(page);
  expect(await at()).toBe(before);
});

test('H21 the chat still follows after the summary was looked at', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  // The summary takes the chat off the page. Coming back builds it again.
  await page.getByRole('button', { name: /640 bill/ }).click();
  await page.getByRole('button', { name: /in network/ }).click();
  await page.getByRole('button', { name: 'Bring in Amara' }).click();
  await page.getByRole('button', { name: 'Not now' }).click();
  await typed('I have chest pain')(page);
  await expect.poll(() => shownInChat(page)).toBe(100);
  await page.setViewportSize({ width: 1440, height: 620 });
  await expect.poll(() => shownInChat(page)).toBe(100);
});

test('H21 the chat keeps to its end when its words take more room', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await suggested(page);
  await expect.poll(() => shownInChat(page)).toBe(100);
  // What a late font does, without depending on which fonts the computer has.
  await page.addStyleTag({ content: '.bubble p { font-size: 1.2em }' });
  await settled(page);
  await expect.poll(() => shownInChat(page)).toBe(100);
});

test('H22 both call buttons and the instruction show on a phone held sideways', async ({
  page,
}) => {
  await page.setViewportSize({ width: 740, height: 320 });
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Your message' }).fill('I want to die');
  // As far past the chat as the page goes, so the instruction would start above the window.
  await page.evaluate(() =>
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }),
  );
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Call or text 988' })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Call 911' })).toBeInViewport({ ratio: 1 });
  // The words to act on, at the start of the instruction. Nothing may lie on top of them.
  const words = page.locator('.bubble[data-kind="stop"] > p').last();
  await expect(words).toBeVisible();
  const firstLine = await words.evaluate((el) => {
    const box = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(box.x + 8, box.y + 8));
  });
  expect(firstLine).toBe(true);
});

test('H22 an old notice is cleared, so it can’t lie on the call button', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await connect(page);
  await page.getByRole('tab', { name: /Member/ }).click();
  const notices = page.getByRole('region', { name: 'Notifications' });
  await expect(notices).toContainText('joined the chat');
  await typed('My chest hurts')(page);
  // A notice leaves by itself after six seconds, so it has to be gone well before that.
  await expect(notices).toHaveCount(0, { timeout: 1500 });
});

// A laptop, a small laptop, a phone turned sideways and a small phone.
for (const [width, height] of [
  [1440, 900],
  [1280, 860],
  [1366, 650],
  [844, 390],
  [360, 640],
] as const) {
  test(`H22 the call button is in sight when a case turns urgent, at ${width} x ${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await suggested(page);
    await expect(page.getByRole('button', { name: 'Call 911' })).toBeInViewport({ ratio: 1 });
    // The instruction too, and not behind anything that stays on top of the page.
    const instruction = page.locator('.bubble[data-kind="stop"]');
    await expect(instruction).toBeInViewport({ ratio: 1 });
    const onTop = await instruction.evaluate((el) => {
      const box = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + 4));
    });
    expect(onTop).toBe(true);
  });
}

test.describe('H22 with motion on', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('the glide ends with the instruction and the call button both in sight', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await suggested(page);
    await expect.poll(() => shownInChat(page)).toBe(100);
    await expect(page.getByRole('button', { name: 'Call 911' })).toBeInViewport({ ratio: 1 });
  });
});

test('the browser tab says where the case is', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('A surprise bill: asking | Care Handoff');
  await page.getByRole('tab', { name: /urgent symptom/ }).click();
  await expect(page).toHaveTitle('An urgent symptom: asking | Care Handoff');
});

test('starting over leaves nothing behind', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await connect(page);
  await page.getByRole('textbox', { name: 'Message to Rosa M.' }).fill('Half a thought');
  await page.getByRole('button', { name: 'Start over' }).click();
  await expect(page.getByRole('region', { name: 'Notifications' })).toHaveCount(0);
  await connect(page);
  await expect(page.getByRole('textbox', { name: 'Message to Rosa M.' })).toHaveValue('');
});

/** Turning a tablet takes the page across the two-column width, in both directions. */
async function turn(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  // The layout changes in script. Wait for it, or a check can run on the old screen.
  await expect(page.getByRole('tablist', { name: 'Whose screen' })).toHaveCount(
    width < 1024 ? 1 : 0,
  );
}

test('a half-written message survives turning a tablet, both ways', async ({ page }) => {
  await page.goto('/');
  await turn(page, 1440);
  const box = page.getByRole('textbox', { name: 'Your message' });
  await box.fill('About my bill from');
  await turn(page, 800);
  await expect(box).toHaveValue('About my bill from');
  await box.fill('About my bill from March');
  await turn(page, 1440);
  await expect(box).toHaveValue('About my bill from March');
});

test('a note added to the summary survives turning a tablet', async ({ page }) => {
  await page.goto('/');
  await turn(page, 800);
  await page.getByRole('button', { name: /640 bill/ }).click();
  await page.getByRole('button', { name: /in network/ }).click();
  await page.getByRole('button', { name: 'Bring in Amara' }).click();
  const note = page.getByRole('textbox', { name: /Anything to add/ });
  await note.fill('Please call after 5.');
  await turn(page, 1440);
  await expect(note).toHaveValue('Please call after 5.');
});

test('the coordinator’s edited message stays, and stays in view, after turning', async ({
  page,
}) => {
  await page.goto('/');
  await turn(page, 1440);
  await share(page);
  const first = page.getByRole('textbox', { name: 'First message' });
  await first.fill('Hi Luis, I have read all of it.');
  await turn(page, 800);
  await expect(first).toBeVisible();
  await expect(first).toHaveValue('Hi Luis, I have read all of it.');
});

test('closing a case can be finished after turning a tablet', async ({ page }) => {
  await page.goto('/');
  await turn(page, 1440);
  await connect(page);
  await page.getByRole('button', { name: 'No, it isn’t' }).click();
  await page.getByRole('button', { name: 'Close with next steps' }).click();
  await page.getByRole('radio', { name: /appeal together/ }).check();
  await turn(page, 800);
  await expect(page.getByRole('radio', { name: /appeal together/ })).toBeChecked();
  await page.getByRole('button', { name: 'Send and close' }).click();
  await expect(page.getByRole('heading', { name: 'Case closed' })).toBeVisible();
});
