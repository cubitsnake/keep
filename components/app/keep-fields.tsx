'use client';

import { useRef } from 'react';
import type { Control } from "react-hook-form";

import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { KeepValues } from "@/lib/keep-schema";

export default function KeepFields({
  control,
  autoFocus,
  urlReadOnly,
  onUrlPaste,
}: {
  control: Control<KeepValues>;
  autoFocus?: boolean;
  urlReadOnly?: boolean;
  onUrlPaste?: (url: string) => void;
}) {
  // The paste event fires before the value changes, so act on the change after it.
  const pasting = useRef(false);

  return (
    <>
      <FormField
        control={control}
        name="url"
        render={({ field }) => (
          <FormItem>
            <FormLabel>URL</FormLabel>
            <FormControl>
              <Input
                placeholder="URL (Start with http:// or https://)"
                {...field}
                autoFocus={autoFocus}
                readOnly={urlReadOnly}
                onPaste={() => { pasting.current = true; }}
                onChange={(event) => {
                  field.onChange(event);
                  if (pasting.current) onUrlPaste?.(event.target.value);
                  pasting.current = false;
                }}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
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
        control={control}
        name="description"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Description</FormLabel>
            <FormControl>
              <Textarea placeholder="Description" className="min-h-32 max-h-60" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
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
      <FormField
        control={control}
        name="isPublic"
        render={({ field: { value, onChange, ...field } }) => (
          <FormItem className="flex items-center justify-between gap-4">
            <div className="grid gap-1">
              <FormLabel>Public</FormLabel>
              <FormDescription>
                {value ? 'Everyone can see this bookmark.' : 'Only you can see this bookmark.'}
              </FormDescription>
            </div>
            <FormControl>
              <Switch checked={value} onCheckedChange={onChange} {...field} />
            </FormControl>
          </FormItem>
        )}
      />
    </>
  );
}
