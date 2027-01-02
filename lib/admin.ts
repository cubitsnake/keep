import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import { auth } from "@/auth";

// The signed-in user when they are an admin, and null otherwise.
async function getAdmin() {
  const user = (await auth())?.user;
  return user?.id && user.role === 'admin' ? { ...user, id: user.id } : null;
}

// For pages. Every admin page calls this itself: a layout doesn't run again when
// someone moves between its pages, so a check there alone can be out of date.
export async function requireAdmin() {
  return (await getAdmin()) ?? redirect('/');
}

// For API routes. Runs the handler with the admin's ID, or answers 403.
export async function asAdmin(handler: (adminId: string) => Promise<Response>) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: 'Admins only.' }, { status: 403 });
  try {
    return await handler(admin.id);
  } catch (error) {
    // P2025 is Prisma's "record not found": deleted in the meantime.
    if ((error as { code?: string }).code === 'P2025') {
      return NextResponse.json({ error: 'Bookmark not found.' }, { status: 404 });
    }
    console.error(error);
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
