'use client';

import { useState } from 'react';
import CategoryIcon from '@/components/CategoryIcon';
import { CATEGORIES } from '@/lib/categories';
import { itemErrors, hasErrors } from '@/lib/itemRules';
import { formatRupees, parseRupees } from '@/lib/money';
import { itemTotal } from '@/lib/splitter';

const emptyItem = () => ({ name: '', price: '', gstPercent: '5', sharedBy: [] });

export default function ExpenseForm({ tripId, members, onAdded }) {
  const allIds = members.map((m) => m.id);

  const [title, setTitle] = useState('');
  const [paidBy, setPaidBy] = useState(members[0]?.id ?? '');
  const [category, setCategory] = useState('other');
  const [splitType, setSplitType] = useState('equal');
  const [amount, setAmount] = useState('');
  const [participantIds, setParticipantIds] = useState(allIds); // for "subset"
  const [items, setItems] = useState([emptyItem()]); // for "itemized"
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [triedSubmit, setTriedSubmit] = useState(false);

  // add the id if it is missing, remove it if it is there
  const toggle = (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const updateItem = (index, patch) =>
    setItems(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));

  // Errors for the plain amount (equal / selected friends).
  const amountText = amount.trim();
  let amountError = '';
  if (amountText !== '') {
    const paise = parseRupees(amountText);
    if (paise === null) amountError = 'Use a number like 250 or 250.50 (at most 2 decimal places)';
    else if (paise === 0) amountError = 'Amount must be above zero';
  } else if (triedSubmit) {
    amountError = 'Enter an amount';
  }

  // Errors for each itemized row. An empty untouched row only complains after a submit attempt.
  const rowErrors = items.map((item) => {
    const errors = itemErrors(item);
    const untouched = item.price === '' && !triedSubmit;
    if (untouched) delete errors.price;
    return errors;
  });
  const itemsInvalid = items.some((item) => hasErrors(itemErrors(item)));

  // Live preview of the bill total including GST (same function the server uses).
  // If any row is invalid we do not show a total at all, rather than a wrong one.
  const previewTotal = itemsInvalid
    ? null
    : items.reduce((sum, item) => {
        const price = parseRupees(item.price);
        const gst = item.gstPercent === '' ? 0 : Number(item.gstPercent);
        return sum + itemTotal({ pricePaise: price, gstBps: Math.round(gst * 100) }).totalPaise;
      }, 0);

  // "Other" asks what it was for; every other category uses its own name as the title.
  const titleNeeded = category === 'other';
  const titleError = triedSubmit && titleNeeded && !title.trim() ? 'Say what it was for' : '';

  async function submit(event) {
    event.preventDefault();
    setError('');
    setTriedSubmit(true);

    const categoryLabel = CATEGORIES.find((c) => c.id === category)?.label ?? 'Expense';
    const finalTitle = titleNeeded ? title.trim() : categoryLabel;

    if (!finalTitle) {
      setError('Say what the expense was for');
      return;
    }
    if (splitType === 'itemized' && itemsInvalid) {
      setError('Fix the highlighted items before saving');
      return;
    }
    if (splitType !== 'itemized' && !parseRupees(amount)) {
      setError('Enter a valid amount before saving');
      return;
    }

    setBusy(true);
    const payload = { title: finalTitle, paidBy, splitType, category };
    if (splitType !== 'itemized') payload.amount = amount;
    if (splitType === 'subset') payload.participantIds = participantIds;
    if (splitType === 'itemized') {
      payload.items = items.map((item) => ({
        name: item.name,
        price: item.price,
        gstPercent: item.gstPercent === '' ? 0 : Number(item.gstPercent),
        sharedBy: item.sharedBy,
      }));
    }

    const response = await fetch(`/api/trips/${tripId}/expenses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await response.json();
    setBusy(false);

    if (!response.ok) {
      setError(json.error ?? 'Could not save the expense');
      return;
    }
    // success: clear the form and refresh the page data
    setTitle('');
    setAmount('');
    setCategory('other');
    setParticipantIds(allIds);
    setItems([emptyItem()]);
    setTriedSubmit(false);
    onAdded();
  }

  return (
    <form className="card" onSubmit={submit} noValidate>
      <h2>Add expense</h2>
      {error && <div className="error">{error}</div>}

      <div className="field">
        <label>Category</label>
        <div className="chips">
          {CATEGORIES.map((c) => (
            <label className="chip" key={c.id}>
              <input
                type="radio"
                name="category"
                value={c.id}
                checked={category === c.id}
                onChange={() => setCategory(c.id)}
              />
              <CategoryIcon id={c.id} size={16} /> {c.label}
            </label>
          ))}
        </div>
      </div>

      {titleNeeded && (
        <div className="field">
          <label htmlFor="title">What was it for?</label>
          <input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Sumo cab to Tawang"
            aria-invalid={titleError ? 'true' : undefined}
          />
          {titleError && <div className="field-error">{titleError}</div>}
        </div>
      )}

      <div className="field">
        <label htmlFor="paidBy">Who paid?</label>
        <select id="paidBy" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>

      <label>How to split?</label>
      <div className="row">
        {[
          ['equal', 'Equal (everyone)'],
          ['subset', 'Selected friends'],
          ['itemized', 'Itemized bill'],
        ].map(([value, text]) => (
          <button
            type="button"
            key={value}
            className={`btn btn-small ${splitType === value ? '' : 'btn-secondary'}`}
            onClick={() => setSplitType(value)}
          >
            {text}
          </button>
        ))}
      </div>

      {splitType !== 'itemized' && (
        <div className="field">
          <label htmlFor="amount">Amount (₹)</label>
          <input
            id="amount"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="900"
            aria-invalid={amountError ? 'true' : undefined}
          />
          {amountError && <div className="field-error">{amountError}</div>}
        </div>
      )}

      {splitType === 'subset' && (
        <div className="field">
          <label>Split between</label>
          <div className="chips">
            {members.map((m) => (
              <label className="chip" key={m.id}>
                <input
                  type="checkbox"
                  checked={participantIds.includes(m.id)}
                  onChange={() => setParticipantIds(toggle(participantIds, m.id))}
                />
                {m.name}
              </label>
            ))}
          </div>
        </div>
      )}

      {splitType === 'itemized' && (
        <div className="field">
          {items.map((item, index) => (
            <div className="card" key={index} style={{ background: '#f8f9fd' }}>
              <div className="between">
                <strong>Item {index + 1}</strong>
                {items.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-danger btn-small"
                    onClick={() => setItems(items.filter((_, i) => i !== index))}
                  >
                    Remove
                  </button>
                )}
              </div>
              <div className="grid" style={{ margin: '8px 0' }}>
                <input
                  placeholder="Item name"
                  value={item.name}
                  onChange={(e) => updateItem(index, { name: e.target.value })}
                  aria-label="Item name"
                />
                <input
                  placeholder="Price (₹, before GST)"
                  inputMode="decimal"
                  value={item.price}
                  onChange={(e) => updateItem(index, { price: e.target.value })}
                  aria-label="Item price"
                  aria-invalid={rowErrors[index].price ? 'true' : undefined}
                />
                <input
                  placeholder="GST %"
                  inputMode="decimal"
                  value={item.gstPercent}
                  onChange={(e) => updateItem(index, { gstPercent: e.target.value })}
                  aria-label="GST percent"
                  aria-invalid={rowErrors[index].gst ? 'true' : undefined}
                />
              </div>
              {rowErrors[index].price && <div className="field-error">Price: {rowErrors[index].price}</div>}
              {rowErrors[index].gst && <div className="field-error">GST: {rowErrors[index].gst}</div>}
              <div className="muted">Who had this?</div>
              <div className="chips">
                {members.map((m) => (
                  <label className="chip" key={m.id}>
                    <input
                      type="checkbox"
                      checked={item.sharedBy.includes(m.id)}
                      onChange={() => updateItem(index, { sharedBy: toggle(item.sharedBy, m.id) })}
                    />
                    {m.name}
                  </label>
                ))}
              </div>
            </div>
          ))}
          <div className="between">
            <button
              type="button"
              className="btn btn-secondary btn-small"
              onClick={() => setItems([...items, emptyItem()])}
            >
              + Add item
            </button>
            <strong>
              {previewTotal === null
                ? 'Fix the items above to see the total'
                : `Bill total with GST: ${formatRupees(previewTotal)}`}
            </strong>
          </div>
        </div>
      )}

      <button type="submit" className="btn" disabled={busy}>
        {busy ? 'Saving...' : 'Add expense'}
      </button>
    </form>
  );
}