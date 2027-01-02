'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { zodResolver } from "@hookform/resolvers/zod";
import { LucideBookmark, LucideLoader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import KeepFields from "@/components/app/keep-fields";
import TagFields from "@/components/app/tag-fields";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { keepSchema, type KeepValues } from "@/lib/keep-schema";
import { addTypedTags, tagDraft } from "@/lib/tag-draft";

const isHttp = (url: string) => /^https?:\/\//i.test(url);

export default function KeepNewForm({
  initialUrl = '',
  autoFocus,
  cancel,
  onSaved,
}: {
  initialUrl?: string;
  autoFocus?: boolean;
  cancel: ReactNode;
  onSaved: () => void;
}) {
  const form = useForm<KeepValues>({
    resolver: zodResolver(keepSchema),
    defaultValues: {
      url: initialUrl,
      title: '',
      description: '',
      image: '',
      isPublic: true,
    },
  });
  const { setValue } = form;
  const [draft, setDraft] = useState(tagDraft());
  const [tagsPublic, setTagsPublic] = useState(true);
  const [isFetching, setIsFetching] = useState(isHttp(initialUrl));
  const isPending = isFetching || form.formState.isSubmitting;

  const fetchMetadata = useCallback(async (url: string, signal?: AbortSignal) => {
    try {
      const res = await fetch(`/api/draw?q=${encodeURIComponent(url)}`, { signal });
      if (!res.ok) throw new Error(`Metadata request failed: ${res.status}`);
      const metadata = await res.json();
      setValue('title', metadata.title ?? '');
      setValue('description', metadata.description ?? '');
      setValue('image', metadata.image ?? '');
    } catch (error) {
      if (signal?.aborted) return;
      console.error(error);
      toast.error("Couldn't read that page.", {
        description: 'Please fill in the details yourself.',
      });
    }
    setIsFetching(false);
  }, [setValue]);

  useEffect(() => {
    if (!isHttp(initialUrl)) return;
    const controller = new AbortController();
    fetchMetadata(initialUrl, controller.signal);
    return () => controller.abort();
  }, [initialUrl, fetchMetadata]);

  function onUrlPaste(value: string) {
    const url = value.trim();
    if (!isHttp(url)) return;
    setIsFetching(true);
    fetchMetadata(url);
  }

  async function onSubmit(data: KeepValues) {
    const finished = addTypedTags(draft);
    setDraft(finished);
    if (finished.error) return;
    const { tags } = finished;
    try {
      const res = await fetch('/api/keep', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ...data, tags, tagsPublic }),
      });
      const result = await res.json();
      if (res.ok) {
        toast.success(result.message);
        onSaved();
      } else {
        toast.error("Failed to create Keep.", {
          description: `[${res.status}][${res.statusText}] ${result.error}`,
        });
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to create Keep.");
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex min-w-0 flex-col gap-4">
        <KeepFields
          control={form.control}
          autoFocus={autoFocus}
          urlReadOnly={isFetching}
          onUrlPaste={onUrlPaste}
        />
        <TagFields
          draft={draft}
          onDraftChange={setDraft}
          isPublic={tagsPublic}
          onPublicChange={setTagsPublic}
        />
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {cancel}
          <Button type="submit" accessKey="s" disabled={isPending}>
            {isPending
              ? <LucideLoader2 data-icon="inline-start" className="animate-spin" />
              : <LucideBookmark data-icon="inline-start" />
            }
            Submit <Badge className="bg-muted-foreground/25 text-muted/75"><kbd>Alt</kbd> + <kbd>S</kbd></Badge>
          </Button>
        </div>
      </form>
    </Form>
  );
}
