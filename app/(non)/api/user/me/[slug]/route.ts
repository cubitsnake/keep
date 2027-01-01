import { NextRequest, NextResponse } from 'next/server';
import { auth } from "@/auth";
import { prisma } from '@/prisma';
import { profileSchema, usernameSchema } from '@/lib/settings-schema';

type Props = {
  params: Promise<{ slug: string }>;
};

function usernameTaken() {
  return NextResponse.json({ error: 'This username is already in use.' }, { status: 409 });
}

async function updateProfile(userId: string, body: unknown) {
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid profile data.' }, { status: 400 });
  }
  const { nick, bio, url, photo } = parsed.data;
  await prisma.user.update({
    where: { id: userId },
    data: {
      nick,
      bio: bio || null,
      url: url || null,
      photo: photo || null,
    },
  });
  return NextResponse.json({ message: 'Updated profile successfully.' }, { status: 200 });
}

async function updateUsername(userId: string, body: unknown) {
  const parsed = usernameSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid username.' }, { status: 400 });
  }
  const { username } = parsed.data;
  if (username) {
    const count = await prisma.user.count({
      where: {
        username: { equals: username, mode: 'insensitive' },
        NOT: { id: userId },
      },
    });
    if (count > 0) return usernameTaken();
  }
  try {
    await prisma.user.update({
      where: { id: userId },
      data: { username: username || null },
    });
  } catch (error) {
    // P2002 is Prisma's unique violation: someone took the name since the check.
    if ((error as { code?: string }).code === 'P2002') return usernameTaken();
    throw error;
  }
  return NextResponse.json({ message: 'Updated username successfully.' }, { status: 200 });
}

export async function POST(request: NextRequest, { params }: Props) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Authentication is required.' }, { status: 401 });
  }

  try {
    const { slug } = await params;
    if (slug === 'profile') return await updateProfile(session.user.id, await request.json());
    if (slug === 'username') return await updateUsername(session.user.id, await request.json());

    return NextResponse.json({ error: 'Unknown settings resource.' }, { status: 404 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: 'Unable to update account settings.' },
      { status: 500 }
    );
  }
}
