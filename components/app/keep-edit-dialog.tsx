'use client';

import { useRouter } from 'next/navigation';
import { zodResolver } from "@hookform/resolvers/zod";
import { LucideLoader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import KeepFields from "@/components/app/keep-fields";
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
import { Form } from "@/components/ui/form";
import { keepSchema, type KeepValues } from "@/lib/keep-schema";

type EditableKeep = {
  id?: number,
  title?: string | null,
  description?: string | null,
  url?: string | null,
  image?: string | null,
  isPublic?: boolean,
};

export default function KeepEditDialog({
  keep,
  open,
  onOpenChange,
}: {
  keep: EditableKeep;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit bookmark</DialogTitle>
          <DialogDescription>Update the details of your bookmark.</DialogDescription>
        </DialogHeader>
        <KeepEditForm keep={keep} onSaved={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

// Mounted only while the dialog is open, so each opening starts from the saved values.
function KeepEditForm({ keep, onSaved }: { keep: EditableKeep; onSaved: () => void }) {
  const { refresh } = useRouter();
  const form = useForm<KeepValues>({
    resolver: zodResolver(keepSchema),
    defaultValues: {
      url: keep.url ?? '',
      title: keep.title ?? '',
      description: keep.description ?? '',
      image: keep.image ?? '',
      isPublic: keep.isPublic ?? true,
    },
  });
  const { isSubmitting } = form.formState;

  async function onSubmit(data: KeepValues) {
    try {
      const res = await fetch('/api/keep', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id: keep.id, ...data }),
      });
      const result = await res.json();
      if (res.ok) {
        toast.success(result.message);
        onSaved();
        refresh();
      } else {
        toast.error("Failed to update Keep.", {
          description: `[${res.status}][${res.statusText}] ${result.error}`,
        });
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to update Keep.");
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex min-w-0 flex-col gap-4">
        <KeepFields control={form.control} />
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />} disabled={isSubmitting}>
            Cancel
          </DialogClose>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <LucideLoader2 data-icon="inline-start" className="animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
