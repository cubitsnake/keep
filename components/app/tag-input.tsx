'use client';

import { useEffect, useId, useState } from 'react';
import { LucideX } from "lucide-react";
import { useDebouncedCallback } from 'use-debounce';

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { normalizeTag } from "@/lib/tag";
import { addTypedTags, type TagDraft } from "@/lib/tag-draft";

export default function TagInput({
  id,
  draft,
  onChange,
}: {
  id: string;
  draft: TagDraft;
  onChange: (draft: TagDraft) => void;
}) {
  const { tags, text, error } = draft;
  const listId = useId();
  const hintId = useId();
  const [suggestions, setSuggestions] = useState<string[]>([]);

  const suggest = useDebouncedCallback(async (q: string) => {
    try {
      const res = await fetch(`/api/tag?q=${encodeURIComponent(q)}`);
      if (res.ok) setSuggestions((await res.json()).tags);
    } catch {
      // Only a convenience: typing the whole hashtag works without it.
    }
  }, 250);
  useEffect(() => () => suggest.cancel(), [suggest]);

  function add(text: string) {
    onChange(addTypedTags({ ...draft, text }));
    setSuggestions([]);
    suggest.cancel();
  }

  function onText(text: string) {
    if (text.includes(',')) {
      add(text);
      return;
    }
    onChange({ ...draft, text, error: '' });
    if (normalizeTag(text)) suggest(text);
    else setSuggestions([]);
  }

  return (
    <div className="grid gap-2">
      {tags.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {tags.map((name) => (
            <li key={name} className="flex max-w-full">
              <Badge variant="secondary" className="max-w-full">
                <span className="truncate">#{name}</span>
                <button
                  type="button"
                  aria-label={`Remove #${name}`}
                  className="cursor-pointer rounded-sm opacity-60 outline-none hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => onChange({ ...draft, tags: tags.filter((other) => other !== name) })}
                >
                  <LucideX className="size-3" />
                </button>
              </Badge>
            </li>
          ))}
        </ul>
      )}
      <Input
        id={id}
        list={listId}
        autoComplete="off"
        placeholder="Type a hashtag, then press Enter"
        value={text}
        aria-invalid={!!error}
        aria-describedby={hintId}
        onChange={(event) => onText(event.target.value)}
        onKeyDown={(event) => {
          // Enter also finishes a Korean syllable, which must not add half a word.
          if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
          if (!text) return;
          event.preventDefault();
          add(text);
        }}
      />
      <datalist id={listId}>
        {suggestions.filter((name) => !tags.includes(name)).map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      <p id={hintId} className={error ? 'text-sm text-destructive' : 'sr-only'}>
        {error || 'Separate hashtags with Enter or a comma.'}
      </p>
    </div>
  );
}
