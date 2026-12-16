import { AssetIcon } from './Brand.jsx';

export default function SearchBar({ value, onChange, placeholder = 'Search', className = 'search-field', shortcut = false, icon = 'search', ...props }) {
  return <label className={className}><AssetIcon name={icon} size={16}/><input type="search" value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} {...props}/>{shortcut && <kbd>⌘ K</kbd>}</label>;
}
