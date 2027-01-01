'use client';

import { useRouter } from 'next/navigation';
import { zodResolver } from "@hookform/resolvers/zod";
import { LucideLoader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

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
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { keepSchema } from "@/lib/keep-schema";

type EditableKeep = {
  id?: number,
  title?: string | null,
  description?: string | null,
  url?: string | null,
  image?: string | null,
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
  const form = useForm<z.infer<typeof keepSchema>>({
    resolver: zodResolver(keepSchema),
    defaultValues: {
      url: keep.url ?? '',
      title: keep.title ?? '',
      description: keep.description ?? '',
      image: keep.image ?? '',
    },
  });
  const { isSubmitting } = form.formState;

  async function onSubmit(data: z.infer<typeof keepSchema>) {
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
        <FormField
          control={form.control}
          name="url"
          render={({ field }) => (
            <FormItem>
              <FormLabel>URL</FormLabel>
              <FormControl>
                <Input placeholder="URL (Start with http:// or https://)" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input placeholder="Title" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea placeholder="Description" className="max-h-40" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="image"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Image</FormLabel>
              <FormControl>
                <Input placeholder="Image" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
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
