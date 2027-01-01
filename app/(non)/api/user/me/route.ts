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
      { message: 'Account deleted.' },
      { status: 200 }
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: 'Something went wrong. Please try again.' },
      { status: 500 }
    );
  }
}
