export function reportDateFilter(from, to, field = 'createdAt') {
  if (!from && !to) return {};
  return { [field]: { ...(from ? { gte: new Date(from) } : {}), ...(to ? { lte: new Date(to) } : {}) } };
}

export function utcIsoDay(value) {
  return new Date(value).toISOString().slice(0, 10);
}
