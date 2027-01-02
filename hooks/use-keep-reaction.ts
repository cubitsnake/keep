import { useRef, useState } from 'react';
import { signIn } from 'next-auth/react';
import { toast } from 'sonner';

import type { ReactionType } from '@/lib/reaction-schema';

// The menu closes on a click, so say what happened.
const SAVED = { LIKE: 'Liked.', DISLIKE: 'Disliked.' };

type Reaction = { type: ReactionType | null, likes: number };

export function useKeepReaction({
  keepId,
  signedIn,
  initial,
}: {
  keepId?: number;
  signedIn: boolean;
  initial: Reaction;
}) {
  const [reaction, setReaction] = useState(initial);
  const saving = useRef(false);

  // Choosing the current reaction again removes it.
  async function toggle(chosen: ReactionType) {
    if (!signedIn) {
      signIn();
      return;
    }
    // One request at a time, so that answers can't arrive out of order.
    if (!keepId || saving.current) return;
    saving.current = true;

    const previous = reaction;
    const type = previous.type === chosen ? null : chosen;
    setReaction({
      type,
      likes: previous.likes - Number(previous.type === 'LIKE') + Number(type === 'LIKE'),
    });

    try {
      const res = await fetch(`/api/keep/${keepId}/reaction`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ type }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      setReaction({ type: result.type, likes: result.likes });
      toast.success(type ? SAVED[type] : 'Reaction removed.');
    } catch (error) {
      console.error(error);
      setReaction(previous);
      toast.error("Couldn't save your reaction.", { description: 'Please try again.' });
    } finally {
      saving.current = false;
    }
  }

  return { ...reaction, toggle };
}
