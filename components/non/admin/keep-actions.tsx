'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

type Keep = { id: number; isHidden: boolean };

export function useAdminRequest() {
  const { refresh } = useRouter();
  const [isSaving, setIsSaving] = useState(false);

  async function send(method: 'PUT' | 'DELETE', path: string, body?: object) {
    setIsSaving(true);
    try {
      const res = await fetch(`/api/admin/${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: body && JSON.stringify(body),
      });
      const result = await res.json();
      if (res.ok) toast.success(result.message);
      else toast.error(result.error);
      // Also after an error: another admin may have been faster.
      refresh();
    } catch (error) {
      console.error(error);
      toast.error('Something went wrong. Please try again.');
    }
    setIsSaving(false);
  }

  return { isSaving, send };
}

export function KeepButtons({ keep, isSaving, send }: { keep: Keep } & ReturnType<typeof useAdminRequest>) {
  const [openDelete, setOpenDelete] = useState(false);

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        disabled={isSaving}
        onClick={() => send('PUT', `keep/${keep.id}`, { hidden: !keep.isHidden })}
      >
        {keep.isHidden ? 'Show again' : 'Hide'}
      </Button>
      <Button size="sm" variant="destructive" disabled={isSaving} onClick={() => setOpenDelete(true)}>
        Delete
      </Button>
      <AlertDialog open={openDelete} onOpenChange={setOpenDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this bookmark?</AlertDialogTitle>
            <AlertDialogDescription>
              This can&apos;t be undone. The author loses the bookmark, and its open reports are resolved.
              To only take it off the site, hide it instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => {
              setOpenDelete(false);
              send('DELETE', `keep/${keep.id}`);
            }}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default function KeepActions({ keep }: { keep: Keep }) {
  const request = useAdminRequest();

  return (
    <div className="flex justify-end gap-2">
      <KeepButtons keep={keep} {...request} />
    </div>
  );
}
