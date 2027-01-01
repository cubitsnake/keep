'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

import KeepNewForm from "@/components/app/keep-new-form";
import { growFromTrigger, shrinkToTrigger } from "@/components/app/keep-new-motion";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// Lives in the @modal slot: the route opens it, and going back closes it.
export default function KeepNewDialog({ initialUrl }: { initialUrl?: string }) {
  const { back, refresh } = useRouter();
  const [open, setOpen] = useState(true);
  const mounted = useRef(false);
  const saved = useRef(false);
  const popup = useRef<HTMLDivElement>(null);

  const attachPopup = useCallback((element: HTMLDivElement) => {
    popup.current = element;
    const stop = growFromTrigger(element);
    return () => {
      popup.current = null;
      stop?.();
    };
  }, []);

  useLayoutEffect(() => {
    if (!open && popup.current) shrinkToTrigger(popup.current);
  }, [open]);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  function leave() {
    // A refresh issued before the history entry changes is dropped by the router.
    if (saved.current) window.addEventListener('popstate', () => refresh(), { once: true });
    back();
  }

  function onSaved() {
    saved.current = true;
    // Already dismissed while the request was in flight: only the list is stale.
    if (mounted.current) setOpen(false);
    else refresh();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      onOpenChangeComplete={(isOpen) => { if (!isOpen) leave(); }}
    >
      <DialogContent ref={attachPopup}>
        <DialogHeader>
          <DialogTitle>Keep your bookmark!</DialogTitle>
          <DialogDescription>Paste the website address into the URL field.</DialogDescription>
        </DialogHeader>
        <KeepNewForm
          initialUrl={initialUrl}
          cancel={<DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>}
          onSaved={onSaved}
        />
      </DialogContent>
    </Dialog>
  );
}
