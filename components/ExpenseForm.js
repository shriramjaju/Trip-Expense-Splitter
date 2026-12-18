'use client';
import { CATEGORIES } from '@/lib/categories';
import CategoryIcon from '@/components/CategoryIcon';
import { useState } from 'react';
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
  const [items, setItems] = useState([emptyItem()]);            // for "itemized"
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // add the id if it is missing, remove it if it is there
  const toggle = (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const updateItem = (index, patch) =>
    setItems(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));

  // Live preview of the bill total including GST (same function the server uses).
  const previewTotal = items.reduce((sum, item) => {
    const price = parseRupees(item.price);
    const gst = Number(item.gstPercent || 0);
    if (!price || !Number.isFinite(gst)) return sum;
    return sum + itemTotal({ pricePaise: price, gstBps: Math.round(gst * 100) }).totalPaise;
  }, 0);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);


  
    const payload = { title, paidBy, splitType, category };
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
    setParticipantIds(allIds);
    setItems([emptyItem()]);
    onAdded();
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>Add expense</h2>
      {error && <div className="error">{error}</div>}

      <div className="field">
        <label htmlFor="title">What was it for?</label>
        <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Sumo cab to Tawang" />
      </div>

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

      <div className="field">
        <label htmlFor="paidBy">Who paid?</label>
        <select id="paidBy" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
          {members.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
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
          <input id="amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="900" />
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
                <input placeholder="Item name" value={item.name} onChange={(e) => updateItem(index, { name: e.target.value })} aria-label="Item name" />
                <input placeholder="Price (₹, before GST)" inputMode="decimal" value={item.price} onChange={(e) => updateItem(index, { price: e.target.value })} aria-label="Item price" />
                <input placeholder="GST %" inputMode="decimal" value={item.gstPercent} onChange={(e) => updateItem(index, { gstPercent: e.target.value })} aria-label="GST percent" />
              </div>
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
            <button type="button" className="btn btn-secondary btn-small" onClick={() => setItems([...items, emptyItem()])}>
              + Add item
            </button>
            <strong>Bill total with GST: {formatRupees(previewTotal)}</strong>
          </div>
        </div>
      )}

      <button type="submit" className="btn" disabled={busy}>
        {busy ? 'Saving...' : 'Add expense'}
      </button>
    </form>
  );
}