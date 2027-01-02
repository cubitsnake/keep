import { z } from 'zod';

// The state to end up in, so repeating a request changes nothing. Null removes it.
export const reactionSchema = z.object({
  type: z.enum(['LIKE', 'DISLIKE']).nullable(),
}).strict();

export type ReactionType = NonNullable<z.infer<typeof reactionSchema>['type']>;
