export default function EmptyState({ children, title = 'Nothing to show yet' }) {
  return <div className="empty-state"><strong>{title}</strong>{children && <span>{children}</span>}</div>;
}
