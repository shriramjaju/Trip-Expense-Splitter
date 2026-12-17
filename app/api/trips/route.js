import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

const fail = (message, status) => NextResponse.json({ error: message }, { status });

// POST /api/trips   body: { name: "Arunachal", members: [{ name: "Aarav" }, ...] }
export async function POST(request) {
  const body = await request.json().catch(() => null);

  const name = String(body?.name ?? '').trim();
  const names = (body?.members ?? []).map((m) => String(m?.name ?? '').trim()).filter(Boolean);

  if (!name) return fail('Trip name is required', 400);
  if (names.length < 2) return fail('Add at least 2 friends', 400);
  if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) {
    return fail('Two friends have the same name', 400);
  }

  const { data: trip, error } = await db.from('trips').insert({ name }).select().single();
  if (error) return fail('Could not create trip', 500);

  const { data: members, error: memberError } = await db
    .from('members')
    .insert(names.map((n) => ({ trip_id: trip.id, name: n })))
    .select()
    .order('seq');

  if (memberError) {
    await db.from('trips').delete().eq('id', trip.id); // don't leave an empty trip behind
    return fail('Could not add friends', 500);
  }

  return NextResponse.json({ trip, members }, { status: 201 });
}