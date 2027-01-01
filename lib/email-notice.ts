import { createTransport } from 'nodemailer';

// Tells the previous address, in case its owner did not make the change.
export async function sendEmailChangedNotice({ from, to }: { from: string; to: string }) {
  await createTransport(process.env.EMAIL_SERVER).sendMail({
    to: from,
    from: process.env.EMAIL_FROM,
    subject: 'Your KEEP email address was changed',
    text: `The email address of your KEEP account was changed from ${from} to ${to}.\n\nSign-in codes now go to the new address.\nIf you did not make this change, check the security of your Google account.\n`,
  });
}
