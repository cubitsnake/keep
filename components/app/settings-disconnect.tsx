'use client';

import { useState, useTransition } from 'react';
import { LucideLoader2, LucideUnlink } from 'lucide-react';
import { toast } from 'sonner';

import { disconnectProvider } from '@/app/(app)/settings/sign-in/actions';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

export default function SettingsDisconnect({ provider, name, email }: {
  provider: string;
  name: string;
  email: string;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const onDisconnect = () => startTransition(async () => {
    try {
      const { ok } = await disconnectProvider(provider);
      if (!ok) throw new Error(`Could not disconnect ${provider}`);
      toast.success(`${name} disconnected.`);
      setOpen(false);
    } catch (error) {
      console.error(error);
      toast.error(`Couldn't disconnect ${name}.`);
    }
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button type="button" variant="outline" size="sm" />}>
        <LucideUnlink /> Disconnect
      </DialogTrigger>
      <DialogContent className="sm:max-w-[450px]">
        <DialogHeader>
          <DialogTitle>Disconnect {name}?</DialogTitle>
          <DialogDescription>
            You won&apos;t be able to sign in with {name} anymore. You can still sign in with
            a code sent to {email}, so make sure you can read email there.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="destructive" disabled={isPending} onClick={onDisconnect}>
            {!isPending
              ? <><LucideUnlink /> Disconnect</>
              : <><LucideLoader2 className="animate-spin" /> Disconnecting...</>
            }
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
