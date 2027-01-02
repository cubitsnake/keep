'use client';

import { KeepButtons, useAdminRequest } from "@/components/non/admin/keep-actions";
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
  const { isSaving, send } = useAdminRequest();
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
      {keep && (isOpen || keep.isHidden) && <KeepButtons keep={keep} isSaving={isSaving} send={send} />}
    </div>
  );
}
