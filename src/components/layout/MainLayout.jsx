export default function MainLayout({ sidebar, mobileNavigation, header, children, expanded, toast, modal }) {
  return <div className="app-shell">{sidebar}{mobileNavigation}<main className={`main-area ${expanded ? 'main-area-expanded' : ''}`}>{header}<div className="page-content">{children}</div></main>{toast}{modal}</div>;
}
