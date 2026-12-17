export default function Navbar({ nav, activeId, onSelect }) {
  return (
    <aside className="sidebar">
      <div className="side-logo"><span /></div>
      {nav.map((n) => (
        <button key={n.id} className={`nav-btn ${activeId === n.id ? 'active' : ''}`} onClick={() => onSelect(n.id)}>
          <span className="ms" aria-hidden="true">{n.icon}</span>
          <span>{n.label}</span>
        </button>
      ))}
    </aside>
  )
}

export function AccountTopbar({ crumb, title, menuOpen, onToggleMenu, isAdmin, onSelectAccount, onSelectUsers, onLogout }) {
  return (
    <header className="topbar">
      <div>
        <div className="muted small">{crumb}</div>
        <h1>{title}</h1>
      </div>
      <div className="menu-wrap">
        <button className="avatar" aria-label="Accountmenu" onClick={onToggleMenu}>
          <span className="ms" aria-hidden="true">person</span>
        </button>
        {menuOpen && (
          <div className="menu">
            {isAdmin && (
              <>
                <button onClick={onSelectAccount}><span className="ms" aria-hidden="true">person_add</span>Account aanmaken</button>
                <button onClick={onSelectUsers}><span className="ms" aria-hidden="true">manage_accounts</span>Gebruikers en rollen</button>
              </>
            )}
            {/* Uitloggen staat altijd onderaan */}
            <button onClick={onLogout}><span className="ms" aria-hidden="true">logout</span>Uitloggen</button>
          </div>
        )}
      </div>
    </header>
  )
}
