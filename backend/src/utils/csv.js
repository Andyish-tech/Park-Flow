function safeCell(value) {
  const text = String(value ?? '');
  const protectedValue = /^[\s]*[=+@-]/.test(text) ? `'${text}` : text;
  return `"${protectedValue.replaceAll('"', '""')}"`;
}

export function toCsv(headers, rows) {
  return [headers.map(safeCell).join(','), ...rows.map((row) => row.map(safeCell).join(','))].join('\r\n');
}
