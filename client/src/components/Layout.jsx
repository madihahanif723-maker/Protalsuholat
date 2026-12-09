import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { gsap } from 'gsap';
import { api, useAuth } from '../context/AuthContext';
import BrandLogo from './BrandLogo';
import {
  Activity, Bell, BriefcaseBusiness, CalendarDays, ChevronLeft, ChevronRight,
  ClipboardList, CreditCard, Globe, Heart, HelpCircle, LayoutDashboard, LifeBuoy,
  LogOut, Menu, MessageCircle, Moon, Search, Settings, ShieldCheck, Star, Sun,
  UserRoundCog, Users, Wallet,
} from 'lucide-react';

const roleLinks = {
  admin: [
    { label: 'Overview', path: '/dashboard', Icon: LayoutDashboard },
    { label: 'Users', path: '/admin/users', Icon: Users },
    { label: 'Provider review', path: '/providers', Icon: ShieldCheck },
    { label: 'Staff tasks', path: '/management/tasks', Icon: ClipboardList },
    { label: 'All bookings', path: '/bookings', Icon: CalendarDays },
    { label: 'Services', path: '/services', Icon: BriefcaseBusiness },
    { label: 'Complaints', path: '/complaints', Icon: LifeBuoy },
    { label: 'Subscriptions', path: '/subscriptions', Icon: CreditCard },
    { label: 'Notifications', path: '/notifications', Icon: Bell },
    { label: 'Settings', path: '/settings', Icon: Settings },
    { label: 'Help & Support', path: '/help', Icon: HelpCircle },
  ],
  provider: [
    { label: 'Overview', path: '/dashboard', Icon: LayoutDashboard },
    { label: 'Job marketplace', path: '/jobs', Icon: BriefcaseBusiness },
    { label: 'My jobs', path: '/bookings', Icon: CalendarDays },
    { label: 'Messages', path: '/messages', Icon: MessageCircle },
    { label: 'Notifications', path: '/notifications', Icon: Bell },
    { label: 'My reviews', path: '/reviews', Icon: Star },
    { label: 'Services', path: '/services', Icon: Search },
    { label: 'Provider profile', path: '/provider-application', Icon: UserRoundCog },
    { label: 'Settings', path: '/settings', Icon: Settings },
    { label: 'Help & Support', path: '/help', Icon: HelpCircle },
  ],
  senior: [
    { label: 'Overview', path: '/dashboard', Icon: LayoutDashboard },
    { label: 'Staff & tasks', path: '/management/tasks', Icon: ClipboardList },
    { label: 'Notifications', path: '/notifications', Icon: Bell },
    { label: 'Settings', path: '/settings', Icon: Settings },
    { label: 'Help & Support', path: '/help', Icon: HelpCircle },
  ],
  staff: [
    { label: 'Overview', path: '/dashboard', Icon: LayoutDashboard },
    { label: 'Assigned tasks', path: '/staff/tasks', Icon: ClipboardList },
    { label: 'Notifications', path: '/notifications', Icon: Bell },
    { label: 'Settings', path: '/settings', Icon: Settings },
    { label: 'Help & Support', path: '/help', Icon: HelpCircle },
  ],
  user: [
    { label: 'Overview', path: '/dashboard', Icon: LayoutDashboard },
    { label: 'Search Services', path: '/services', Icon: Search },
    { label: 'My requests', path: '/bookings', Icon: CalendarDays },
    { label: 'Notifications', path: '/notifications', Icon: Bell },
    { label: 'Settings', path: '/settings', Icon: Settings },
    { label: 'Help & Support', path: '/help', Icon: HelpCircle },
  ],
  customer: [
    { label: 'Overview', path: '/dashboard', Icon: LayoutDashboard },
    { label: 'Search Services', path: '/services', Icon: Search },
    { label: 'My bookings', path: '/bookings', Icon: CalendarDays },
    { label: 'Wallet', path: '/wallet', Icon: Wallet },
    { label: 'Messages', path: '/messages', Icon: MessageCircle },
    { label: 'Notifications', path: '/notifications', Icon: Bell },
    { label: 'Favourites', path: '/favorites', Icon: Heart },
    { label: 'My Reviews', path: '/reviews', Icon: Star },
    { label: 'Complaints', path: '/complaints', Icon: LifeBuoy },
    { label: 'Subscriptions', path: '/subscriptions', Icon: CreditCard },
    { label: 'Post a job', path: '/jobs', Icon: ClipboardList },
    { label: 'Settings', path: '/settings', Icon: Settings },
    { label: 'Help & Support', path: '/help', Icon: HelpCircle },
  ],
};

function ThemeButton({ theme, toggle }) {
  const DarkModeIcon = theme === 'dark' ? Sun : Moon;
  return (
    <button className="theme-toggle" onClick={toggle} type="button" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
      <DarkModeIcon size={17} />
      <span>{theme === 'dark' ? 'Light' : 'Dark'} mode</span>
    </button>
  );
}

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [urdu, setUrdu] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadCountError, setUnreadCountError] = useState(false);
  const [unreadMessageCount, setUnreadMessageCount] = useState(0);
  const [unreadMessageCountError, setUnreadMessageCountError] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('sahulatTheme') || 'light');
  const navigate = useNavigate();
  const location = useLocation();
  const pageRef = useRef(null);
  const links = user ? roleLinks[user.role] || roleLinks.customer : roleLinks.customer;
  const currentPage = links.find((item) => item.path === location.pathname)?.label || 'Sahulat';

  useEffect(() => {
    localStorage.setItem('sahulatTheme', theme);
  }, [theme]);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      setUnreadCountError(false);
      setUnreadMessageCount(0);
      setUnreadMessageCountError(false);
      return undefined;
    }

    let active = true;
    const refreshUnreadCount = async () => {
      const requests = [api.get('/notifications/unread-count')];
      if (['customer', 'provider'].includes(user.role)) requests.push(api.get('/messages/unread-count'));
      const [notifications, messages] = await Promise.allSettled(requests);
      if (!active) return;
      if (notifications.status === 'fulfilled') {
        setUnreadCount(notifications.value.data.count);
        setUnreadCountError(false);
      } else {
        setUnreadCountError(true);
        console.error('Unread notification count could not be loaded.', notifications.reason);
      }
      if (messages) {
        if (messages.status === 'fulfilled') {
          setUnreadMessageCount(messages.value.data.count);
          setUnreadMessageCountError(false);
        } else {
          setUnreadMessageCountError(true);
          console.error('Unread message count could not be loaded.', messages.reason);
        }
      } else {
        setUnreadMessageCount(0);
        setUnreadMessageCountError(false);
      }
    };

    refreshUnreadCount();
    window.addEventListener('sahulat:notifications:refresh', refreshUnreadCount);
    window.addEventListener('sahulat:messages:refresh', refreshUnreadCount);
    return () => {
      active = false;
      window.removeEventListener('sahulat:notifications:refresh', refreshUnreadCount);
      window.removeEventListener('sahulat:messages:refresh', refreshUnreadCount);
    };
  }, [user?.id, user?.role]);

  useLayoutEffect(() => {
    const tween = gsap.fromTo(pageRef.current, { autoAlpha: 0, y: 8 }, {
      autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out', clearProps: 'all',
    });
    return () => tween.kill();
  }, [location.pathname]);

  const toggleTheme = () => setTheme((value) => value === 'dark' ? 'light' : 'dark');
  const signOut = () => {
    logout();
    setSidebarOpen(false);
    navigate('/');
  };

  return (
    <div className={`app-root theme-${theme}`}>
      {user ? (
        <div className={`dashboard-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
          <aside className={`app-sidebar ${sidebarOpen ? 'mobile-open' : ''}`}>
            <BrandLogo to="/dashboard" onClick={() => setSidebarOpen(false)} />
            <div className="workspace-label">WORKSPACE</div>
            <nav className="sidebar-nav" aria-label="Main navigation">
              {links.map(({ label, path, Icon }) => (
                <NavLink
                  key={path}
                  to={path}
                  title={collapsed ? label : undefined}
                  className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <Icon size={19} strokeWidth={1.8} />
                  <span>{label}</span>
                  {label === 'Notifications' && unreadCount > 0 && <span className="sidebar-count" aria-label={`${unreadCount} unread notifications`}>{unreadCount > 99 ? '99+' : unreadCount}</span>}
                  {label === 'Messages' && unreadMessageCount > 0 && <span className="sidebar-count" aria-label={`${unreadMessageCount} unread messages`}>{unreadMessageCount > 99 ? '99+' : unreadMessageCount}</span>}
                  {label === 'Notifications' && unreadCountError && <i className="nav-indicator" title="Unread count unavailable" />}
                  {label === 'Messages' && unreadMessageCountError && <i className="nav-indicator" title="Unread message count unavailable" />}
                </NavLink>
              ))}
            </nav>
            <div className="sidebar-spacer" />
            <div className="sidebar-support">
              <div className="support-orb"><Activity size={17} /></div>
              <b>Need a hand?</b>
              <p>Your Sahulat workspace is here to help.</p>
              <Link to="/services" onClick={() => setSidebarOpen(false)}>Explore services <ChevronRight size={14} /></Link>
            </div>
            <button type="button" className="sidebar-collapse" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
              {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
              <span>{collapsed ? 'Expand menu' : 'Collapse menu'}</span>
            </button>
            <button type="button" className="sidebar-user" onClick={signOut} title="Sign out">
              <span className="user-avatar">
                {user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : user.name?.trim()?.[0]?.toUpperCase() || 'S'}
              </span>
              <span className="sidebar-user-copy"><b>{user.name}</b><small className="capitalize">{user.role} account</small></span>
              <LogOut className="sidebar-logout" size={17} />
            </button>
          </aside>
          {sidebarOpen && <button className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} aria-label="Close navigation" />}
          <div className="dashboard-main">
            <header className="topbar">
              <div className="topbar-left">
                <button className="mobile-menu-button" onClick={() => setSidebarOpen(true)} aria-label="Open navigation"><Menu size={21} /></button>
                <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} /><b>{currentPage}</b></div>
              </div>
              <div className="topbar-actions">
                <span className="topbar-date"><span className="status-dot" /> Your services, in sync</span>
                <button className="icon-button language-toggle" onClick={() => setUrdu((value) => !value)} title="Language" aria-label="Change language">
                  <Globe size={17} /><span>{urdu ? 'اردو' : 'EN'}</span>
                </button>
                <ThemeButton theme={theme} toggle={toggleTheme} />
                <Link
                  to="/notifications"
                  className="icon-button topbar-bell relative"
                  aria-label={unreadCountError ? 'Notifications; unread count unavailable' : `Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
                  title={unreadCountError ? 'Unread count unavailable' : `${unreadCount} unread notifications`}
                >
                  <Bell size={18} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-4 rounded-full bg-red-600 px-1 text-center text-[10px] font-bold leading-4 text-white">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Link>
              </div>
            </header>
            <div className="route-content" ref={pageRef}>{children}</div>
            <footer className="dashboard-footer"><span>© 2026 Sahulat</span><span>Made for everyday ease <span className="footer-heart">✳</span></span></footer>
          </div>
        </div>
      ) : (
        <>
          <header className="public-header">
            <div className="public-header-inner">
              <BrandLogo to="/" />
              <nav className="public-nav">
                <Link to="/services">Services</Link><a href="/#how">How it works</a>
              </nav>
              <div className="public-actions">
                <ThemeButton theme={theme} toggle={toggleTheme} />
                <Link className="btn btn-light" to="/login">Log in</Link>
                <Link className="btn btn-primary" to="/register">Get started <ChevronRight size={16} /></Link>
              </div>
              <div className="public-mobile-actions">
                <ThemeButton theme={theme} toggle={toggleTheme} />
                <Link className="btn btn-primary" to="/login">Log in</Link>
              </div>
            </div>
          </header>
          <div className="route-content public-content" ref={pageRef}>{children}</div>
          <footer className="public-footer">
            <div className="container public-footer-inner"><BrandLogo to="/" /><span>Everyday help, made easier.</span><span>© 2026 Sahulat Platform · Educational demo</span></div>
          </footer>
        </>
      )}
    </div>
  );
}
