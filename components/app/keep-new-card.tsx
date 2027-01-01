'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import KeepNewForm from "@/components/app/keep-new-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function KeepNewCard({ initialUrl }: { initialUrl?: string }) {
  const { replace } = useRouter();

  return (
    <Card className="mx-auto w-full max-w-lg">
      <CardHeader>
        <CardTitle><h1>Keep your bookmark!</h1></CardTitle>
        <CardDescription>Paste the website address into the URL field.</CardDescription>
      </CardHeader>
      <CardContent>
        <KeepNewForm
          initialUrl={initialUrl}
          autoFocus
          cancel={<Button nativeButton={false} render={<Link href="/" />} variant="outline">Cancel</Button>}
          onSaved={() => replace('/')}
        />
      </CardContent>
    </Card>
  );
}
