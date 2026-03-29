import React from 'react';
import { LayoutDashboard, TrendingUp, BarChart2, Truck, Link2, Settings, HelpCircle, Plus, ShoppingCart, LineChart, Store } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps { activeTab: string; setActiveTab: (tab: string) => void; userRole?: string; }

const farmerNav = [
  { id: 'farmer',       label: 'Dashboard',         icon: LayoutDashboard },
  { id: 'forecast',     label: 'Price Forecast',    icon: TrendingUp },
  { id: 'market-intel', label: 'Market Intel',      icon: BarChart2 },
  { id: 'marketplace',  label: 'Marketplace',       icon: Store },
  { id: 'transport',    label: 'Transport Booking', icon: Truck },
  { id: 'wallet',       label: 'Blockchain Ledger', icon: Link2 },
];

const buyerNav = [
  { id: 'buyer',        label: 'Market',            icon: ShoppingCart },
  { id: 'forecast',     label: 'Price Forecast',    icon: TrendingUp },
  { id: 'market-intel', label: 'Market Intel',      icon: BarChart2 },
  { id: 'marketplace',  label: 'Marketplace',       icon: Store },
  { id: 'transport',    label: 'Transport Booking', icon: Truck },
  { id: 'wallet',       label: 'Blockchain Ledger', icon: Link2 },
];

const traderNav = [
  { id: 'trader',       label: 'Trading Hub',       icon: LineChart },
  { id: 'forecast',     label: 'Price Forecast',    icon: TrendingUp },
  { id: 'market-intel', label: 'Market Intel',      icon: BarChart2 },
  { id: 'marketplace',  label: 'Marketplace',       icon: Store },
  { id: 'transport',    label: 'Transport Booking', icon: Truck },
  { id: 'wallet',       label: 'Blockchain Ledger', icon: Link2 },
];

const Sidebar = ({ activeTab, setActiveTab, userRole }: SidebarProps) => {
  const { user, token } = useAuth();
  const [unreadCount, setUnreadCount] = React.useState(0);

  React.useEffect(() => {
    if (!token) return;
    const fetchUnread = async () => {
      try {
        const r = await fetch('http://localhost:5000/api/messages/unread-count', {
          headers: { 'x-auth-token': token }
        });
        if (r.ok) { const d = await r.json(); setUnreadCount(d.count || 0); }
      } catch { /* silent */ }
    };
    fetchUnread();
    const iv = setInterval(fetchUnread, 15000);
    return () => clearInterval(iv);
  }, [token]);
  
  const navItems =
    userRole === 'buyer'  ? buyerNav  :
    userRole === 'trader' ? traderNav :
    farmerNav;

  const portalLabel =
    userRole === 'buyer'  ? 'Buyer Portal'  :
    userRole === 'trader' ? 'Trader Portal' :
    'Farmer Portal';

  return (
    <aside style={{ 
      width: 'var(--sidebar-width)', height: '100vh', 
      background: 'white', position: 'fixed', left: 0, top: 0, 
      display: 'flex', flexDirection: 'column', padding: '0', 
      zIndex: 100, borderRight: '1px solid #e2e8f0',
      fontFamily: '"Inter", "Outfit", system-ui, sans-serif'
    }}>
      {/* Logo Area */}
      <div style={{ padding: '2rem 1.75rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ 
            width: '40px', height: '40px', background: '#ea580c', 
            borderRadius: '10px', display: 'flex', alignItems: 'center', 
            justifyContent: 'center', boxShadow: '0 4px 10px rgba(234, 88, 12, 0.2)'
          }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <circle cx="12" cy="12" r="3"></circle>
              <line x1="12" y1="2" x2="12" y2="9"></line>
              <line x1="12" y1="15" x2="12" y2="22"></line>
            </svg>
          </div>
          <div>
            <p style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0f172a', letterSpacing: '-0.5px', margin: 0, lineHeight: 1 }}>OrangeChain</p>
            <p style={{ fontSize: '0.6rem', color: '#ea580c', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '1px', marginTop: '0.2rem' }}>{portalLabel}</p>
          </div>
        </div>
      </div>

      {/* Main Navigation */}
      <nav style={{ flex: 1, padding: '0 1rem', overflowY: 'auto' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id || (activeTab === 'landing' && item.id === 'farmer');
            
            return (
              <button 
                key={item.id} 
                onClick={() => setActiveTab(item.id)} 
                style={{ 
                  width: '100%', display: 'flex', alignItems: 'center', gap: '0.85rem', 
                  padding: '1rem 1.25rem', borderRadius: '12px', border: 'none', 
                  background: isActive ? '#fff7ed' : 'transparent', 
                  color: isActive ? '#ea580c' : '#64748b', 
                  fontWeight: isActive ? 700 : 500, fontSize: '0.95rem', 
                  cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s',
                }}
              >
                <Icon size={20} color={isActive ? '#ea580c' : '#94a3b8'} strokeWidth={isActive ? 2.5 : 2} />
                {item.label}
                {item.id === 'marketplace' && unreadCount > 0 && (
                  <span style={{ marginLeft: 'auto', background: '#ef4444', color: 'white', borderRadius: '12px', fontSize: '0.65rem', fontWeight: 800, padding: '2px 7px', minWidth: 20, textAlign: 'center' }}>{unreadCount}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* New Analysis Button - Only Aesthetic */}
        <div style={{ marginTop: '2.5rem', padding: '0 0.5rem' }}>
          <button 
            style={{ 
              width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', 
              padding: '1rem', borderRadius: '12px', border: 'none', 
              background: '#ea580c', color: 'white', 
              fontWeight: 700, fontSize: '0.95rem', cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(234, 88, 12, 0.25)'
            }}
          >
            <Plus size={18} strokeWidth={3} /> New Analysis
          </button>
        </div>
      </nav>

      {/* Bottom Footer Links */}
      <div style={{ padding: '1.5rem 1rem 2.5rem 1rem' }}>
        <button style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.85rem', padding: '0.75rem 1.25rem', borderRadius: '12px', border: 'none', background: 'transparent', color: '#64748b', fontWeight: 500, fontSize: '0.95rem', cursor: 'pointer', textAlign: 'left' }}>
          <Settings size={20} color="#94a3b8" /> Settings
        </button>
        <button style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '0.85rem', padding: '0.75rem 1.25rem', borderRadius: '12px', border: 'none', background: 'transparent', color: '#64748b', fontWeight: 500, fontSize: '0.95rem', cursor: 'pointer', textAlign: 'left' }}>
          <HelpCircle size={20} color="#94a3b8" /> Support
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
