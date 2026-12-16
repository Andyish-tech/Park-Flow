export default function Badge({ tone = 'available', className = '', children, ...props }) {
  return <span className={`status-badge ${tone} ${className}`.trim()} {...props}>{children}</span>;
}
