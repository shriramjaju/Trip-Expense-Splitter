import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// DELETE /api/trips/<id>/expenses/<expenseId>
export async function DELETE(request, { params }) {
  const { id: tripId, expenseId } = await params;

  const { data, error } = await db
    .from('expenses')
    .delete()
    .eq('id', expenseId)
    .eq('trip_id', tripId) // can only delete an expense that belongs to THIS trip
    .select('id');

  if (error) return NextResponse.json({ error: 'Could not delete expense' }, { status: 500 });
  if (!data.length) return NextResponse.json({ error: 'Expense not found' }, { status: 404 });
  return NextResponse.json({ ok: true });
}