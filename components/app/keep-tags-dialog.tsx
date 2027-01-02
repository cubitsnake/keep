'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LucideLoader2 } from "lucide-react";
import { toast } from "sonner";

import TagFields from "@/components/app/tag-fields";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { addTypedTags, tagDraft } from "@/lib/tag-draft";

type Props = {
  keepId: number;
  isAuthor: boolean;
  // What the signed-in user put on the bookmark, without the author's.
  tags: { name: string, isPublic: boolean }[];
};

export default function KeepTagsDialog({
  open,
  onOpenChange,
  ...props
}: Props & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Hashtags</DialogTitle>
          <DialogDescription>
            {props.isAuthor
              ? 'Add hashtags to your bookmark.'
              : 'Add your own hashtags to this bookmark. Only you can see them.'}
          </DialogDescription>
        </DialogHeader>
        <KeepTagsForm {...props} onSaved={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

// Mounted only while the dialog is open, so each opening starts from the saved values.
function KeepTagsForm({ keepId, isAuthor, tags: saved, onSaved }: Props & { onSaved: () => void }) {
  const { refresh } = useRouter();
  const [draft, setDraft] = useState(tagDraft(saved.map(({ name }) => name)));
  const [isPublic, setIsPublic] = useState(saved.every((tag) => tag.isPublic));
  const [isSaving, setIsSaving] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const finished = addTypedTags(draft);
    setDraft(finished);
    if (finished.error) return;
    const { tags } = finished;
    setIsSaving(true);
    try {
      const res = await fetch(`/api/keep/${keepId}/tags`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(isAuthor ? { tags, isPublic } : { tags }),
      });
      const result = await res.json();
      if (res.ok) {
        toast.success(result.message);
        onSaved();
        refresh();
        return;
      }
      toast.error("Couldn't save the hashtags.", { description: result.error });
    } catch (error) {
      console.error(error);
      toast.error("Couldn't save the hashtags.");
    }
    setIsSaving(false);
  }

  return (
    <form onSubmit={onSubmit} className="flex min-w-0 flex-col gap-4">
      <TagFields
        draft={draft}
        onDraftChange={setDraft}
        isPublic={isPublic}
        onPublicChange={isAuthor ? setIsPublic : undefined}
      />
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />} disabled={isSaving}>
          Cancel
        </DialogClose>
        <Button type="submit" disabled={isSaving}>
          {isSaving && <LucideLoader2 data-icon="inline-start" className="animate-spin" />}
          Save
        </Button>
      </DialogFooter>
    </form>
  );
}
