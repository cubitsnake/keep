import { NextRequest, NextResponse } from 'next/server';
import { auth } from "@/auth";
import { prisma } from '@/prisma';
import { tagIdsFor } from '@/lib/keep-tags';
import { createKeepSchema, deleteKeepSchema, updateKeepSchema } from '@/lib/keep-schema';

export async function GET() {
  try {
    return NextResponse.json(
      { message: 'Hello, World!' },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Authentication is required.' }, { status: 401 });
  }
  try {
    const parsed = createKeepSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid bookmark data.' }, { status: 400 });
    }

    const userId = session.user.id;
    const { tags, tagsPublic, ...data } = parsed.data;
    const tagIds = await tagIdsFor(tags);

    await prisma.keep.create({
      data: {
        ...data,
        userId,
        tags: { create: tagIds.map((tagId) => ({ tagId, userId, isPublic: tagsPublic })) },
      },
    });

    return NextResponse.json(
      { message: 'Keep created successfully.' },
      { status: 201 }
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: 'Unable to create the bookmark.' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Authentication is required.' }, { status: 401 });
  }
  try {
    const parsed = updateKeepSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid bookmark data.' }, { status: 400 });
    }
    const { id, ...data } = parsed.data;

    await prisma.keep.update({ where: { id, userId: session.user.id }, data });

    return NextResponse.json(
      { message: 'Keep updated successfully.' },
      { status: 200 }
    );
  } catch (error) {
    // P2025 is Prisma's "record not found": deleted, or owned by someone else.
    if ((error as { code?: string }).code === 'P2025') {
      return NextResponse.json({ error: 'Bookmark not found.' }, { status: 404 });
    }
    console.error(error);
    return NextResponse.json(
      { error: 'Unable to update the bookmark.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Authentication is required.' }, { status: 401 });
  }
  try {
    const parsed = deleteKeepSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid bookmark identifier.' }, { status: 400 });
    }
    const { id } = parsed.data;

    if (session?.user?.role === 'admin') {
      await prisma.keep.delete({
        where: {
          id,
        },
      });
    } else {
      await prisma.keep.delete({
        where: {
          id,
          userId: session.user.id,
        },
      });
    }

    return NextResponse.json(
      { message: 'Keep deleted successfully.' },
      { status: 200 }
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: 'Unable to delete the bookmark.' },
      { status: 500 }
    );
  }
}
