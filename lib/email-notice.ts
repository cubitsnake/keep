import { createTransport } from 'nodemailer';

function send(to: string, subject: string, text: string) {
  return createTransport(process.env.EMAIL_SERVER).sendMail({
    to,
    from: process.env.EMAIL_FROM,
    subject,
    text,
  });
}

// Tells the previous address, in case its owner did not make the change.
export async function sendEmailChangedNotice({ from, to }: { from: string; to: string }) {
  await send(
    from,
    'Your KEEP email address was changed',
    `The email address of your KEEP account was changed from ${from} to ${to}.\n\nSign-in codes now go to the new address.\nIf you did not make this change, check the security of your Google account.\n`,
  );
}

// A connected account can sign in, so the owner should hear about a new one.
export async function sendAccountConnectedNotice({ to, provider }: { to: string; provider: string }) {
  await send(
    to,
    `${provider} was connected to your KEEP account`,
    `A ${provider} account was connected to your KEEP account and can now be used to sign in.\n\nIf you did not do this, sign in to KEEP and disconnect ${provider} under Settings > Sign-in methods.\n`,
  );
}
