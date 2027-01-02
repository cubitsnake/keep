import { z } from 'zod';

export const REPORT_REASONS = [
  { value: 'SPAM', label: 'Spam or advertising' },
  { value: 'INAPPROPRIATE', label: 'Inappropriate content' },
  { value: 'MALICIOUS', label: 'Scam, phishing or malware' },
  { value: 'COPYRIGHT', label: 'Copyright violation' },
  { value: 'OTHER', label: 'Something else' },
] as const;

// Shared by the API and the report form, so the form rejects what the API would.
export const reportSchema = z.object({
  reason: z.enum(REPORT_REASONS.map(({ value }) => value), 'Choose a reason.'),
  detail: z.string().trim().max(1000, 'Keep it to 1000 characters or fewer.'),
}).strict().refine(({ reason, detail }) => reason !== 'OTHER' || detail !== '', {
  path: ['detail'],
  message: 'Tell us what\'s wrong.',
});

export type ReportValues = z.infer<typeof reportSchema>;
