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
const added = (button: string) => async (page: Page) => {
  await page.getByRole('button', { name: /640 bill/ }).click();
  await page.getByRole('button', { name: /in network/ }).click();
  await page.getByRole('button', { name: 'Bring in Amara' }).click();
  await page.getByRole('textbox', { name: /Anything to add/ }).fill('I have chest pain');
  await page.getByRole('button', { name: button }).click();
};
for (const [how, send, words, call] of [
  ['typed', typed('I have chest pain'), 'Call 911 now', 'Call 911'],
  [
    'pressed as a suggestion',
    async (page: Page) => {
      await page.getByRole('tab', { name: /urgent symptom/ }).click();
      await page.getByRole('button', { name: /blood pressure pill/ }).click();
      await page.getByRole('button', { name: /chest pressure/ }).click();
    },
    'Call 911 now',
    'Call 911',
  ],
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
    // The test is quicker than a person. Fonts that arrive late move the chat after it has scrolled.
    await page.evaluate(() => document.fonts.ready);
    await send(page);
    const instruction = page.locator('.bubble[data-kind="stop"]');
    await expect(instruction).toContainText(words);
    await expect(instruction).toBeFocused();
    await expect(instruction).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Tab');
    const button = page.getByRole('button', { name: call });
    await expect(button).toBeFocused();
    await expect(button).toBeInViewport({ ratio: 1 });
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
  await page.evaluate(() => document.fonts.ready);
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
