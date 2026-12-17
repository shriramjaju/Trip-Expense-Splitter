import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { parseRupees } from '@/lib/money';

const fail = (message, status = 400) => NextResponse.json({ error: message }, { status });

// POST /api/trips/<id>/settlements   body: { from, to, amount }
// Records that `from` really paid `to` this amount ("Mark ₹88 as paid").
export async function POST(request, { params }) {
  const { id: tripId } = await params;
  const body = await request.json().catch(() => null);
  if (!body) return fail('Request body must be valid JSON');

  const { data: members, error } = await db.from('members').select('id').eq('trip_id', tripId);
  if (error || !members?.length) return fail('Trip not found', 404);
  const ids = members.map((m) => m.id);

  if (!ids.includes(body.from) || !ids.includes(body.to)) return fail('Choose who paid whom');
  if (body.from === body.to) return fail('Payer and receiver must be different people');

  const amountPaise = parseRupees(body.amount);
  if (!amountPaise) return fail('Amount must be a valid number above zero');

  const { data, error: insertError } = await db
    .from('settlements')
    .insert({ trip_id: tripId, from_member: body.from, to_member: body.to, amount_paise: amountPaise })
    .select()
    .single();

  if (insertError) return fail('Could not save repayment', 500);
  return NextResponse.json(data, { status: 201 });
}