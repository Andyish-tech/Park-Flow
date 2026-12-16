export default function Select({ className = '', children, ...props }) {
  return <select className={className} {...props}>{children}</select>;
}
