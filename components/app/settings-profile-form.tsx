'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from "next-auth/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { LucideLoader2, LucideUserPen } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import Avatars from "@/components/app/avatars";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { profileSchema, type ProfileValues } from "@/lib/settings-schema";

export default function SettingsProfileForm({
  email,
  providerImage,
  values,
}: {
  email: string;
  providerImage: string;
  values: ProfileValues;
}) {
  const router = useRouter();
  const { update } = useSession();
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: values,
  });
  const { isSubmitting } = form.formState;
  const [openAvatar, setOpenAvatar] = useState(false);

  const onSubmit = async (data: ProfileValues) => {
    try {
      const res = await fetch('/api/user/me/profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (res.ok) {
        toast.success(result.message);
        form.reset(data);
        // Any payload makes Auth.js reload the user from the database.
        await update({});
        router.refresh();
      } else {
        toast.error("Couldn't update your profile.", {
          description: result.error,
        });
      }
    } catch (error) {
      console.error(error);
      toast.error("Couldn't update your profile.");
    }
  };

  const setPhoto = (src: string) => {
    form.setValue('photo', src, { shouldDirty: true, shouldValidate: true });
    setOpenAvatar(false);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="sm:w-2/3 space-y-6">
        <FormField
          control={form.control}
          name="nick"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input placeholder="John Doe" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid gap-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" value={email} disabled />
          <p className="text-muted-foreground text-sm">
            Your email address can&apos;t be changed.
          </p>
        </div>
        <FormField
          control={form.control}
          name="bio"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Bio</FormLabel>
              <FormControl>
                <Textarea placeholder="Tell us a little about yourself" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="url"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Website</FormLabel>
              <FormControl>
                <Input placeholder="https://example.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="photo"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Avatar URL</FormLabel>
              <FormControl>
                <Input placeholder="https://example.com" {...field} />
              </FormControl>
              <FormDescription>
                Enter the URL of a square image, or {" "}
                <Dialog open={openAvatar} onOpenChange={setOpenAvatar}>
                  <DialogTrigger
                    className="uppercase text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    choose
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Choose an avatar</DialogTitle>
                    </DialogHeader>
                    <ScrollArea className="min-h-75 max-h-[75vh] p-4 border bg-card dark:border-none rounded-lg">
                      <Avatars onClick={(event) => setPhoto(event.currentTarget.src)} />
                    </ScrollArea>
                  </DialogContent>
                </Dialog>
                {" "} one of ours.
                You can also {" "}
                <button
                  type="button"
                  className="uppercase text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
                  onClick={() => setPhoto(providerImage)}
                >
                  revert
                </button>
                {" "} to the image from your sign-in provider, or {" "}
                <button
                  type="button"
                  className="uppercase text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                  onClick={() => setPhoto('')}
                >
                  remove
                </button>
                {" "} the current one.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" disabled={isSubmitting}>
          {!isSubmitting
            ? <><LucideUserPen /> Update profile</>
            : <><LucideLoader2 className="animate-spin" /> Saving...</>
          }
        </Button>
      </form>
    </Form>
  );
}
