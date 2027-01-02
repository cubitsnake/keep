'use client';

import { useState } from 'react';
import { LucideDownload, LucideLoader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

const number = new Intl.NumberFormat('en-US');
const bookmarks = (count: number) => `${number.format(count)} ${count === 1 ? 'bookmark' : 'bookmarks'}`;

export default function SettingsExport({ own, tagged }: { own: number; tagged: number }) {
  const [withTagged, setWithTagged] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const total = own + (withTagged ? tagged : 0);

  async function onExport() {
    setIsExporting(true);
    try {
      const res = await fetch(`/api/keep/export?tagged=${withTagged ? 1 : 0}`);
      if (!res.ok) throw new Error((await res.json()).error);

      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement('a');
      link.href = url;
      // The local date, as YYYY-MM-DD.
      link.download = `keep-bookmarks-${new Intl.DateTimeFormat('en-CA').format(new Date())}.html`;
      link.click();
      // Revoking at once can cancel the download in some browsers.
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      console.error(error);
      toast.error("Couldn't export your bookmarks.", { description: 'Please try again.' });
    }
    setIsExporting(false);
  }

  return (
    <div className="sm:w-2/3 space-y-6">
      <div className="space-y-2 text-sm text-muted-foreground">
        <p>
          Download a file that you can import into Chrome and most other browsers. Each hashtag
          becomes a folder, and a bookmark with several hashtags appears in each of them.
        </p>
        <p>
          The file includes your private bookmarks and hashtags, so be careful who you share it with.
        </p>
      </div>
      {tagged > 0 && (
        <label className="flex cursor-pointer items-start gap-2 text-sm">
          <Checkbox className="mt-0.5" checked={withTagged} onCheckedChange={setWithTagged} />
          Include other people&apos;s bookmarks that I added hashtags to ({number.format(tagged)})
        </label>
      )}
      <Button onClick={onExport} disabled={isExporting || total === 0}>
        {isExporting ? <LucideLoader2 className="animate-spin" /> : <LucideDownload />}
        {total ? `Export ${bookmarks(total)}` : 'Nothing to export yet'}
      </Button>
    </div>
  );
}
