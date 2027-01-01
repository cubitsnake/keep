import { NextResponse } from 'next/server';
import { auth } from "@/auth";
import { prisma } from '@/prisma';

export async function DELETE() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Authentication is required.' }, { status: 401 });
  }
  try {
    await prisma.user.delete({
      where: {
        id: session.user.id,
      },
    });
    return NextResponse.json(
      { message: 'Deleted account successfully.' },
      { status: 200 }
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: 'Unable to delete the account.' },
      { status: 500 }
    );
  }
}
