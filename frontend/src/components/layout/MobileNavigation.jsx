export default function MobileNavigation({ open, onClose }) {
  return open ? <button className="nav-scrim" onClick={onClose} aria-label="Close menu"/> : null;
}
