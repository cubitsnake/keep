'use client';

import { useId } from 'react';

import TagInput from "@/components/app/tag-input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { TagDraft } from "@/lib/tag-draft";

// The switch only makes sense on your own bookmark, so leave out
// `onPublicChange` for someone else's.
export default function TagFields({
  draft,
  onDraftChange,
  isPublic,
  onPublicChange,
}: {
  draft: TagDraft;
  onDraftChange: (draft: TagDraft) => void;
  isPublic?: boolean;
  onPublicChange?: (isPublic: boolean) => void;
}) {
  const id = useId();

  return (
    <>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-tags`}>Hashtags</Label>
        <TagInput id={`${id}-tags`} draft={draft} onChange={onDraftChange} />
      </div>
      {onPublicChange && (draft.tags.length > 0 || draft.text) && (
        <div className="flex items-center justify-between gap-4">
          <div className="grid gap-1">
            <Label htmlFor={`${id}-public`}>Public hashtags</Label>
            <p className="text-sm text-muted-foreground">
              {isPublic ? 'Anyone who sees this bookmark sees its hashtags.' : 'Only you can see these hashtags.'}
            </p>
          </div>
          <Switch id={`${id}-public`} checked={isPublic} onCheckedChange={onPublicChange} />
        </div>
      )}
    </>
  );
}
