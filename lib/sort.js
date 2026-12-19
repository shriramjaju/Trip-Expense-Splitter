// Newest expense first. `seq` is the database's ever-increasing counter, so it
// gives an exact creation order even for two expenses saved in the same moment.
// Falls back to the created date if `seq` is missing.
export function newestFirst(expenses) {
  return [...expenses].sort((a, b) => {
    const sa = Number(a.seq);
    const sb = Number(b.seq);
    if (Number.isFinite(sa) && Number.isFinite(sb) && sa !== sb) return sb - sa;
    const ta = new Date(a.createdAt).getTime() || 0;
    const tb = new Date(b.createdAt).getTime() || 0;
    return tb - ta;
  });
}
