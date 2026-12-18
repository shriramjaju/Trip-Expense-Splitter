import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { parseRupees } from '@/lib/money';
import { computeExpense } from '@/lib/splitter';
import { CATEGORY_IDS } from '@/lib/categories';

const fail = (message, status = 400) => NextResponse.json({ error: message }, { status });

// POST /api/trips/<id>/expenses
export async function POST(request, { params }) {
  const { id: tripId } = await params;
  const body = await request.json().catch(() => null);
  if (!body) return fail('Request body must be valid JSON');

  // The friends of THIS trip. Every id we receive is checked against this list.
  const { data: members, error } = await db
    .from('members').select('id').eq('trip_id', tripId).order('seq');
  if (error || !members?.length) return fail('Trip not found', 404);
  const memberIds = members.map((m) => m.id);

  const validIds = (ids) =>
    Array.isArray(ids) && ids.length > 0 &&
    new Set(ids).size === ids.length &&
    ids.every((id) => memberIds.includes(id));

  const title = String(body.title ?? '').trim();
  if (!title) return fail('Title is required');
  if (!memberIds.includes(body.paidBy)) return fail('Choose who paid');
  const category = body.category ?? 'other';
  if (!CATEGORY_IDS.includes(category)) return fail('Pick a valid category');

  // Turn the browser's data into the shape computeExpense expects (all in paise).
  let input;
  if (body.splitType === 'equal' || body.splitType === 'subset') {
    const totalPaise = parseRupees(body.amount);
    if (!totalPaise) return fail('Amount must be a valid number above zero, like 250 or 250.50');
    if (body.splitType === 'subset' && !validIds(body.participantIds)) {
      return fail('Pick at least one friend to split between');
    }
    input = { splitType: body.splitType, totalPaise, participantIds: body.participantIds };
  } else if (body.splitType === 'itemized') {
    if (!Array.isArray(body.items) || body.items.length === 0) return fail('Add at least one item');
    const items = [];
    for (const [i, item] of body.items.entries()) {
      const pricePaise = parseRupees(item.price);
      const gst = Number(item.gstPercent ?? 0);
      if (!pricePaise) return fail(`Item ${i + 1}: price is invalid`);
      if (!Number.isFinite(gst) || gst < 0 || gst > 100) return fail(`Item ${i + 1}: GST must be 0 to 100`);
      if (!validIds(item.sharedBy)) return fail(`Item ${i + 1}: pick who had it`);
      items.push({
        name: String(item.name ?? '').trim() || `Item ${i + 1}`,
        pricePaise,
        gstBps: Math.round(gst * 100), // 5% -> 500
        sharedBy: item.sharedBy,
      });
    }
    input = { splitType: 'itemized', items };
  } else {
    return fail('Split type must be equal, subset or itemized');
  }

  // The SERVER computes the shares. We never trust numbers sent by the browser.
  const { totalPaise, shares } = computeExpense(input, memberIds);

  const { data, error: insertError } = await db
    .from('expenses')
    .insert({
      trip_id: tripId,
      title,
      category,
      paid_by: body.paidBy,
      split_type: input.splitType,
      total_paise: totalPaise,
      shares,
      items: input.items ?? null,
    })
    .select()
    .single();

  if (insertError) return fail('Could not save expense', 500);
  return NextResponse.json(data, { status: 201 });
}
