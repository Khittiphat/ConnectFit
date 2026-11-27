import { Cable, ClipboardList, FlaskConical, Workflow } from 'lucide-react'
import type { ReactNode } from 'react'

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a href="#workspace" className="brand">
          <span className="brand-icon"><Workflow size={23} aria-hidden="true" /></span>
          <span>Connect<span className="text-accent">Fit</span></span>
        </a>
        <nav className="sidebar-nav" aria-label="เมนูหลัก">
          <a href="#workspace" className="nav-primary">
            <Cable size={18} aria-hidden="true" /> ตรวจสอบการเชื่อมต่อ
          </a>
          <a href="#validation">
            <ClipboardList size={18} aria-hidden="true" /> รายละเอียดกฎ
          </a>
        </nav>
        <div className="sidebar-footer">
          <FlaskConical size={18} aria-hidden="true" />
          <div>
            <p>Mock Data</p>
            <p>ข้อมูลอุปกรณ์และสายจำลอง</p>
          </div>
        </div>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <div className="flex items-center gap-2.5">
            <span className="text-strong">ConnectFit</span>
            <span className="topbar-divider" aria-hidden="true">/</span>
            <span>Video Connection</span>
          </div>
          <span className="phase-label"><span aria-hidden="true" />Phase 1</span>
        </header>
        {children}
      </div>
    </div>
  )
}
