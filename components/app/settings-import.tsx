'use client';

import { useMemo, useState } from 'react';
import { LucideCircleCheck, LucideImport, LucideLoader2 } from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { readBookmarkFile, toImportedKeeps, type FileBookmark } from "@/lib/bookmark-import";
import { IMPORT_BATCH, MAX_IMPORT, urlKey } from "@/lib/import-schema";

const MAX_FILE_BYTES = 100 * 1024 * 1024;

const number = new Intl.NumberFormat('en-US');
const bookmarks = (count: number) => `${number.format(count)} ${count === 1 ? 'bookmark' : 'bookmarks'}`;

type Folder = { key: string; path: string[]; count: number };
type Loaded = { bookmarks: FileBookmark[]; skipped: number; folders: Folder[]; known: Set<string> };
type Result = { added: number; merged: number };

const folderKey = (path: string[]) => JSON.stringify(path);
const isInside = (path: string[], parent: string[]) => parent.every((name, index) => path[index] === name);

function listFolders(items: FileBookmark[]) {
  const folders = new Map<string, Folder>();
  for (const { folder: path } of items) {
    const key = folderKey(path);
    const folder = folders.get(key);
    if (folder) folder.count += 1;
    else folders.set(key, { key, path, count: 1 });
  }
  return [...folders.values()];
}

export default function SettingsImport() {
  // The file itself stays in the browser. Only the chosen bookmarks are sent.
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [foldersAsTags, setFoldersAsTags] = useState(true);
  const [isPublic, setIsPublic] = useState(false);
  const [done, setDone] = useState<number | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  // Changing the key empties the file field.
  const [fieldKey, setFieldKey] = useState(0);

  const keeps = useMemo(() => loaded ? toImportedKeeps(
    loaded.bookmarks.filter(({ folder }) => !excluded.has(folderKey(folder))),
    { foldersAsTags, isPublic },
  ) : [], [loaded, excluded, foldersAsTags, isPublic]);
  const known = loaded ? keeps.filter(({ url }) => loaded.known.has(urlKey(url))).length : 0;
  const isImporting = done !== null;
  const isTooMany = keeps.length > MAX_IMPORT;

  async function onFile(file?: File) {
    setLoaded(null);
    setResult(null);
    setExcluded(new Set());
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      toast.error('That file is too large.');
      return;
    }
    setIsReading(true);
    try {
      const read = readBookmarkFile(await file.text());
      if (!read.bookmarks.length) {
        toast.error("There are no bookmarks in that file.", {
          description: 'Choose an HTML file that a browser or KEEP exported.',
        });
      } else {
        const res = await fetch('/api/keep/import');
        if (!res.ok) throw new Error(`Checking bookmarks failed: ${res.status}`);
        const { urls } = await res.json() as { urls: string[] };
        setLoaded({
          ...read,
          folders: listFolders(read.bookmarks),
          known: new Set(urls.filter((url) => URL.canParse(url)).map(urlKey)),
        });
      }
    } catch (error) {
      console.error(error);
      toast.error("Couldn't read that file.", { description: 'Please try again.' });
    }
    setIsReading(false);
  }

  // A folder takes the folders inside it along.
  function toggle(folder: Folder, include: boolean) {
    const next = new Set(excluded);
    for (const { key, path } of loaded!.folders) {
      // The bookmarks outside any folder only stand for themselves.
      if (key !== folder.key && (!folder.path.length || !isInside(path, folder.path))) continue;
      if (include) next.delete(key);
      else next.add(key);
    }
    setExcluded(next);
  }

  async function onImport() {
    const total: Result = { added: 0, merged: 0 };
    setDone(0);
    try {
      for (let start = 0; start < keeps.length; start += IMPORT_BATCH) {
        const items = keeps.slice(start, start + IMPORT_BATCH);
        const res = await fetch('/api/keep/import', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ items }),
        });
        const saved = await res.json();
        if (!res.ok) throw new Error(saved.error);
        total.added += saved.added;
        total.merged += saved.merged;
        setDone(start + items.length);
      }
      setResult(total);
      setLoaded(null);
      setFieldKey((key) => key + 1);
    } catch (error) {
      console.error(error);
      toast.error("Couldn't import all of your bookmarks.", {
        description: `${bookmarks(total.added + total.merged)} done. Import again to continue: nothing is added twice.`,
      });
    }
    setDone(null);
  }

  return (
    <div className="sm:w-2/3 space-y-6">
      <div className="space-y-2 text-sm text-muted-foreground">
        <p>
          Choose a bookmark file that you exported from Chrome, another browser or KEEP.
          In Chrome, open the bookmark manager and choose Export bookmarks.
        </p>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="bookmark-file">Bookmark file</Label>
        <Input
          key={fieldKey}
          id="bookmark-file"
          type="file"
          accept=".html,.htm,text/html"
          disabled={isReading || isImporting}
          onChange={(event) => onFile(event.target.files?.[0])}
        />
      </div>

      {isReading && <LucideLoader2 aria-label="Reading the file" className="animate-spin text-muted-foreground" />}

      {result && (
        <Alert>
          <LucideCircleCheck />
          <AlertTitle>Import finished</AlertTitle>
          <AlertDescription>
            {bookmarks(result.added)} added. {number.format(result.merged)} already in KEEP.
          </AlertDescription>
        </Alert>
      )}

      {loaded && (
        <fieldset disabled={isImporting} className="min-w-0 space-y-6">
          <div className="grid gap-2">
            <div className="text-sm font-medium" id="import-folders">Folders</div>
            <ul aria-labelledby="import-folders" className="max-h-72 overflow-y-auto rounded-md border p-3 space-y-2">
              {loaded.folders.map((folder) => (
                <li key={folder.key}>
                  <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <Checkbox
                      disabled={isImporting}
                      checked={!excluded.has(folder.key)}
                      onCheckedChange={(checked) => toggle(folder, checked)}
                    />
                    <span className="min-w-0 break-words">{folder.path.join(' / ') || 'Not in a folder'}</span>
                    <span className="ml-auto text-muted-foreground tabular-nums">{number.format(folder.count)}</span>
                  </label>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="grid gap-1">
              <Label htmlFor="import-tags">Turn folders into hashtags</Label>
              <p className="text-sm text-muted-foreground">
                A bookmark gets a hashtag for each folder it is in.
              </p>
            </div>
            <Switch id="import-tags" disabled={isImporting} checked={foldersAsTags} onCheckedChange={setFoldersAsTags} />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="grid gap-1">
              <Label htmlFor="import-public">Public</Label>
              <p className="text-sm text-muted-foreground">
                {isPublic
                  ? 'Everyone can see the new bookmarks and hashtags, except those marked private in the file.'
                  : 'Only you can see the new bookmarks and hashtags.'}
              </p>
            </div>
            <Switch id="import-public" disabled={isImporting} checked={isPublic} onCheckedChange={setIsPublic} />
          </div>

          <ul className="text-sm text-muted-foreground space-y-1">
            {known > 0 && (
              <li>{number.format(known)} already in KEEP: only missing hashtags are added.</li>
            )}
            {loaded.skipped > 0 && (
              <li>{number.format(loaded.skipped)} left out: not a web address.</li>
            )}
            {isTooMany && (
              <li className="text-destructive">
                You can import up to {number.format(MAX_IMPORT)} at a time. Leave out some folders.
              </li>
            )}
          </ul>

          {isImporting && <Progress aria-label="Import progress" value={done} max={keeps.length} />}

          <Button onClick={onImport} disabled={isImporting || isTooMany || !keeps.length}>
            {isImporting ? <LucideLoader2 className="animate-spin" /> : <LucideImport />}
            {isImporting
              ? `${number.format(done)} of ${number.format(keeps.length)}`
              : `Import ${bookmarks(keeps.length)}`}
          </Button>
        </fieldset>
      )}
    </div>
  );
}
