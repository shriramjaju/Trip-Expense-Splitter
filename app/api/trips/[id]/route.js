import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/trips/<id>  ->  trip + friends + expenses + repayments
export async function GET(request, { params }) {
  const { id } = await params;

  const { data: trip, error } = await db.from('trips').select('*').eq('id', id).maybeSingle();
  if (error || !trip) return NextResponse.json({ error: 'Trip not found' }, { status: 404 });

  const [members, expenses, settlements] = await Promise.all([
    db.from('members').select('*').eq('trip_id', id).order('seq'),
    db.from('expenses').select('*').eq('trip_id', id).order('seq', { ascending: false }),
    db.from('settlements').select('*').eq('trip_id', id).order('seq', { ascending: false }),
  ]);

  return NextResponse.json({
    trip,
    members: members.data ?? [],
    expenses: expenses.data ?? [],
    settlements: settlements.data ?? [],
  });
}