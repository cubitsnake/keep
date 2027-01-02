import { z } from 'zod';

export const handleReportSchema = z.object({
  status: z.enum(['RESOLVED', 'DISMISSED']),
}).strict();

export const hideKeepSchema = z.object({
  hidden: z.boolean(),
}).strict();
