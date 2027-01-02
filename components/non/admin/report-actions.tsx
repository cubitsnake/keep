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

export default function ReportActions({
  reportId,
  isOpen,
  keep,
}: {
  reportId: number;
  isOpen: boolean;
  // Null once the bookmark is deleted.
  keep: { id: number; isHidden: boolean } | null;
}) {
  const { refresh } = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);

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

  const close = (status: 'RESOLVED' | 'DISMISSED') => send('PUT', `report/${reportId}`, { status });

  return (
    <div className="flex flex-wrap justify-end gap-2">
      {isOpen && (
        <Button size="sm" variant="outline" disabled={isSaving} onClick={() => close('DISMISSED')}>
          Dismiss
        </Button>
      )}
      {isOpen && (!keep || keep.isHidden) && (
        <Button size="sm" variant="outline" disabled={isSaving} onClick={() => close('RESOLVED')}>
          Mark as resolved
        </Button>
      )}
      {keep && (isOpen || keep.isHidden) && (
        <Button
          size="sm"
          variant="outline"
          disabled={isSaving}
          onClick={() => send('PUT', `keep/${keep.id}`, { hidden: !keep.isHidden })}
        >
          {keep.isHidden ? 'Show again' : 'Hide'}
        </Button>
      )}
      {keep && (isOpen || keep.isHidden) && (
        <Button size="sm" variant="destructive" disabled={isSaving} onClick={() => setOpenDelete(true)}>
          Delete
        </Button>
      )}
      {keep && (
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
      )}
    </div>
  );
}
