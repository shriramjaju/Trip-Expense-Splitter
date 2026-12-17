import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

const UPI_PATTERN = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z0-9]{2,64}$/;

// PATCH /api/trips/<id>/members/<memberId>   body: { upiId: "name@okhdfc" }
export async function PATCH(request, { params }) {
  const { id: tripId, memberId } = await params;
  const body = await request.json().catch(() => null);
  const upiId = String(body?.upiId ?? '').trim();

  if (upiId && !UPI_PATTERN.test(upiId)) {
    return NextResponse.json({ error: 'UPI ID looks invalid (example: name@okhdfc)' }, { status: 400 });
  }

  const { data, error } = await db
    .from('members')
    .update({ upi_id: upiId || null }) // empty text clears it
    .eq('id', memberId)
    .eq('trip_id', tripId)
    .select()
    .maybeSingle();

  if (error) return NextResponse.json({ error: 'Could not save UPI ID' }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Friend not found' }, { status: 404 });
  return NextResponse.json(data);
}