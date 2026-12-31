import type { Page } from '@playwright/test';

export interface View {
  name: string;
  path: string;
  go?: (page: Page) => Promise<void>;
}

const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name }).filter({ visible: true }).first();
const side = async (page: Page, name: 'Member' | 'Coordinator' | 'Nurse') => {
  const tab = page.getByRole('tab', { name: new RegExp(name) });
  if (await tab.count()) await tab.first().click();
};

async function askAboutBill(page: Page) {
  await button(page, /640 bill/).click();
  await button(page, /in network/).click();
}
export async function share(page: Page) {
  await askAboutBill(page);
  await button(page, 'Bring in Amara').click();
  await button(page, 'Share with Amara').click();
  await side(page, 'Coordinator');
}
export async function connect(page: Page) {
  await share(page);
  await button(page, 'Join the chat').click();
}

export const VIEWS: readonly View[] = [
  { name: 'Start', path: '/' },
  {
    name: 'Checking the summary',
    path: '/',
    go: async (p) => {
      await askAboutBill(p);
      await button(p, 'Bring in Amara').click();
    },
  },
  { name: 'Waiting', path: '/', go: share },
  {
    name: 'Closing the case',
    path: '/',
    go: async (p) => {
      await connect(p);
      await button(p, 'No, it isn’t').click();
      await button(p, 'Close with next steps').click();
    },
  },
  {
    name: 'Urgent',
    path: '/',
    go: async (p) => {
      await p.getByRole('tab', { name: /urgent symptom/ }).click();
      await button(p, /blood pressure pill/).click();
      await button(p, /chest pressure/).click();
      await side(p, 'Nurse');
    },
  },
  {
    name: 'Case closed',
    path: '/',
    go: async (p) => {
      await connect(p);
      await button(p, 'No, it isn’t').click();
      await button(p, 'Close with next steps').click();
      await p.getByRole('radio', { name: /appeal together/ }).check();
      await button(p, 'Send and close').click();
    },
  },
  {
    name: 'Self-harm',
    path: '/',
    go: async (p) => {
      await p.getByRole('textbox', { name: 'Your message' }).fill('I want to die');
      await button(p, 'Send message').click();
    },
  },
  {
    name: 'About',
    path: '/',
    go: async (p) => {
      await p.getByRole('button', { name: 'About this prototype' }).click();
    },
  },
];
