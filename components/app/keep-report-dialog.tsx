'use client';

import { zodResolver } from "@hookform/resolvers/zod";
import { LucideLoader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { REPORT_REASONS, reportSchema, type ReportValues } from "@/lib/report-schema";

type Props = {
  keepId: number;
  onReported: () => void;
};

export default function KeepReportDialog({
  open,
  onOpenChange,
  onReported,
  keepId,
}: Props & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Report bookmark</DialogTitle>
          <DialogDescription>
            Tell us what&apos;s wrong with this bookmark. We won&apos;t tell its author who reported it.
          </DialogDescription>
        </DialogHeader>
        <KeepReportForm
          keepId={keepId}
          onReported={() => {
            onReported();
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

// Mounted only while the dialog is open, so each opening starts empty.
function KeepReportForm({ keepId, onReported }: Props) {
  const form = useForm<ReportValues>({
    resolver: zodResolver(reportSchema),
    defaultValues: { detail: '' },
  });
  const { isSubmitting } = form.formState;

  async function onSubmit(data: ReportValues) {
    try {
      const res = await fetch(`/api/keep/${keepId}/report`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (res.ok) {
        toast.success(result.message);
        onReported();
      } else {
        toast.error("Couldn't send your report.", { description: result.error });
        // Already reported, perhaps in another tab.
        if (res.status === 409) onReported();
      }
    } catch (error) {
      console.error(error);
      toast.error("Couldn't send your report.");
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex min-w-0 flex-col gap-4">
        <FormField
          control={form.control}
          name="reason"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Reason</FormLabel>
              <FormControl>
                <RadioGroup aria-label="Reason" value={field.value ?? null} onValueChange={field.onChange}>
                  {REPORT_REASONS.map(({ value, label }) => (
                    <label key={value} className="flex cursor-pointer items-center gap-2 text-sm">
                      <RadioGroupItem value={value} />
                      {label}
                    </label>
                  ))}
                </RadioGroup>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="detail"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Details</FormLabel>
              <FormControl>
                <Textarea placeholder="Anything that helps us look into it" className="max-h-60" {...field} />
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
            Send report
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}
