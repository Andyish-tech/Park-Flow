export default function generateTicket(sessions) {
  const lastNumber = sessions.reduce((highest, session) => Math.max(highest, Number(session.ticket.replace('PF-', '')) || 0), 0);
  return `PF-${lastNumber + 1}`;
}
