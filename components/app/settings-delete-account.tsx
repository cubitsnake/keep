'use client';

import { useState } from 'react';
import { signOut } from "next-auth/react";
import { LucideLoader2, LucideWalletMinimal } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function SettingsDeleteAccount() {
  const [isDeleting, setIsDeleting] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [checkAgain, setCheckAgain] = useState('');

  const onOpenChange = (open: boolean) => {
    setOpenDialog(open);
    setCheckAgain('');
  };

  const onDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch('/api/user/me', { method: 'DELETE' });
      const result = await res.json();
      if (res.ok) {
        toast.success(result.message);
        onOpenChange(false);
        signOut({ redirectTo: '/' });
      } else {
        toast.error("Couldn't delete your account.", {
          description: result.error,
        });
      }
    } catch (error) {
      console.error(error);
      toast.error("Couldn't delete your account.");
    }
    setIsDeleting(false);
  };

  return (
    <div className="w-2/3 space-y-6">
      <p className="text-muted-foreground text-sm">
        All of your bookmarks will be deleted along with your account.
      </p>

      <Dialog open={openDialog} onOpenChange={onOpenChange}>
        <DialogTrigger
          disabled={isDeleting}
          render={
            <Button
              type="button"
              className="bg-red-500 text-white hover:bg-red-500/75 hover:text-white/75"
            />
          }
        >
          {!isDeleting
            ? <><LucideWalletMinimal /> Delete account</>
            : <><LucideLoader2 className="animate-spin" /> Deleting...</>
          }
        </DialogTrigger>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle>Delete account</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete your account?<br />
              This can&apos;t be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="checkAgain">Type <b className="text-red-500">DELETE</b> to confirm.</Label>
              <Input
                id="checkAgain"
                value={checkAgain}
                onChange={(event) => setCheckAgain(event.target.value)}
              />
            </div>
          </div>
          <DialogFooter className="justify-center">
            <Button
              type="button"
              className="w-full"
              disabled={isDeleting || checkAgain !== 'DELETE'}
              onClick={onDelete}
            >
              {!isDeleting
                ? <><LucideWalletMinimal /> Delete my account</>
                : <><LucideLoader2 className="animate-spin" /> Deleting...</>
              }
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
