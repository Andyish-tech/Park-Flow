export function calculateParkingCharge({ entryTime, exitTime, hourlyRate, minimumCharge = 0, minimumBillableDuration = 60, graceMinutes = 0 }) {
  const durationMinutes = Math.max(0, Math.ceil((new Date(exitTime).getTime() - new Date(entryTime).getTime()) / 60_000));
  if (!Number.isFinite(durationMinutes)) throw new TypeError('Entry and exit times must be valid dates.');
  if (durationMinutes <= graceMinutes) {
    return { durationMinutes, billableMinutes: 0, amount: '0.00' };
  }
  const billableMinutes = Math.max(durationMinutes, minimumBillableDuration);
  const billableHours = Math.ceil(billableMinutes / 60);
  const subtotal = billableHours * Number(hourlyRate);
  const amount = Math.round((Math.max(subtotal, Number(minimumCharge)) + Number.EPSILON) * 100) / 100;
  return { durationMinutes, billableMinutes, amount: amount.toFixed(2) };
}
