'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from "next-auth/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { LucideLoader2, LucideSquareUser } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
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
import { usernameSchema, type UsernameValues } from "@/lib/settings-schema";

export default function SettingsUsernameForm({ username }: { username: string }) {
  const router = useRouter();
  const { update } = useSession();
  const form = useForm<UsernameValues>({
    resolver: zodResolver(usernameSchema),
    defaultValues: { username },
  });
  const { isSubmitting } = form.formState;
  const typed = useWatch({ control: form.control, name: 'username' });

  const [host, setHost] = useState('');
  useEffect(() => {
    setHost(window.location.host);
  }, []);

  const onSubmit = async (data: UsernameValues) => {
    try {
      const res = await fetch('/api/user/me/username', {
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
      } else if (res.status === 409) {
        form.setError('username', { message: result.error });
      } else {
        toast.error("Failed to update username.", {
          description: `[${res.status}][${res.statusText}] ${result.error}`,
        });
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to update username.");
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="sm:w-2/3 space-y-6">
        <FormField
          control={form.control}
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Username</FormLabel>
              <FormControl>
                <Input placeholder="" {...field} />
              </FormControl>
              <FormDescription>
                This is the address of your public profile.
                Use <b>3</b> to <b>20</b> letters, numbers or hyphens,
                and do not start with a hyphen.
                Leave it empty to remove your public profile address. <br />
                {typed &&
                  <>
                    Your public profile address will look like this: {" "}
                    <span className="text-green-600 dark:text-green-400">
                      {host || 'domain'}/user/{typed.trim()}
                    </span>
                  </>
                }
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={isSubmitting}>
          {!isSubmitting
            ? <><LucideSquareUser /> Update username</>
            : <><LucideLoader2 className="animate-spin" /> Processing...</>
          }
        </Button>
      </form>
    </Form>
  );
}
