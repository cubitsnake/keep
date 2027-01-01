import { expect, it, vi } from 'vitest';

const sendMail = vi.hoisted(() => vi.fn());
vi.mock('nodemailer', () => ({ createTransport: () => ({ sendMail }) }));

import { sendAccountConnectedNotice, sendEmailChangedNotice } from './email-notice';

it('tells the previous address about an email change', async () => {
  await sendEmailChangedNotice({ from: 'old@example.com', to: 'new@example.com' });

  expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({
    to: 'old@example.com',
    text: expect.stringContaining('from old@example.com to new@example.com'),
  }));
});

it('tells the owner which provider was connected', async () => {
  await sendAccountConnectedNotice({ to: 'me@example.com', provider: 'GitHub' });

  expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({
    to: 'me@example.com',
    subject: 'GitHub was connected to your KEEP account',
  }));
});
