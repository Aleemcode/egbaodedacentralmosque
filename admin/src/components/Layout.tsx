import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Download,
  ExternalLink,
  HandCoins,
  HandHeart,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  Target,
  UserCircle,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { useAuth, usePermissions } from '../lib/auth';
import { ROLE_LABELS } from '../lib/format';

/** The public site (the admin is served from the API's domain in production). */
const WEBSITE_URL = import.meta.env.VITE_WEBSITE_URL || '/';

interface NavItem {
  to: string;
  label: string;
  short?: string;
  icon: typeof LayoutDashboard;
}

/** The browser's install prompt, kept so we can offer "Install app" ourselves. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}

function useInstallPrompt() {
  const [event, setEvent] = useState<BeforeInstallPromptEvent | null>(null);
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setEvent(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);
  return event
    ? async () => {
        await event.prompt();
        await event.userChoice;
        setEvent(null);
      }
    : null;
}

function useOnline() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);
  return online;
}

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { canManageUsers } = usePermissions();
  const install = useInstallPrompt();
  const online = useOnline();
  const [moreOpen, setMoreOpen] = useState(false);
  const location = useLocation();

  useEffect(() => setMoreOpen(false), [location.pathname]);

  const main: NavItem[] = [
    { to: '/', label: 'Dashboard', short: 'Home', icon: LayoutDashboard },
    { to: '/donations', label: 'Donations', icon: HandCoins },
    { to: '/pledges', label: 'Pledges', icon: HandHeart },
    { to: '/images', label: 'Mosque images', short: 'Images', icon: Images },
    { to: '/campaign', label: 'Donation stats', short: 'Stats', icon: Target },
  ];
  const secondary: NavItem[] = [
    ...(canManageUsers ? [{ to: '/users', label: 'Admin users', icon: Users }] : []),
    { to: '/account', label: 'My account', icon: UserCircle },
  ];

  const sideLink = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-full px-4 py-2.5 text-[14.5px] transition ${
      isActive ? 'bg-paper text-navy' : 'text-paper/70 hover:bg-white/[0.07] hover:text-paper'
    }`;

  return (
    <div className="min-h-dvh lg:pl-[272px]">
      {/* ---------- Desktop sidebar ---------- */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] flex-col bg-navy px-4 pb-5 pt-6 text-paper lg:flex">
        <NavLink to="/" className="px-3" aria-label="Dashboard">
          <img src="/manage/logo/logo-horizontal-inverse.svg" alt="Egba Odeda Central Mosque" className="h-10 w-auto" />
        </NavLink>
        <div className="eyebrow mt-5 px-4 text-sand">Campaign admin</div>
        <nav className="mt-3 flex flex-col gap-1" aria-label="Main">
          {main.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={sideLink}>
              <item.icon className="h-[18px] w-[18px]" aria-hidden />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-6 border-t border-line-dark pt-4">
          <nav className="flex flex-col gap-1" aria-label="Settings">
            {secondary.map((item) => (
              <NavLink key={item.to} to={item.to} className={sideLink}>
                <item.icon className="h-[18px] w-[18px]" aria-hidden />
                {item.label}
              </NavLink>
            ))}
            <a href={WEBSITE_URL} target="_blank" rel="noreferrer" className={sideLink({ isActive: false })}>
              <ExternalLink className="h-[18px] w-[18px]" aria-hidden />
              View website
            </a>
          </nav>
        </div>

        <div className="mt-auto space-y-3">
          {install && (
            <button type="button" onClick={install} className="btn btn-sm w-full bg-white/[0.08] text-paper hover:bg-white/[0.14]">
              <Download className="h-4 w-4" /> Install app
            </button>
          )}
          <div className="flex items-center gap-3 rounded-2xl bg-white/[0.05] p-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sand text-[15px] font-semibold text-ink">
              {user?.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-medium">{user?.name}</div>
              <div className="eyebrow mt-0.5 text-paper/45">{user && ROLE_LABELS[user.role]}</div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="grid h-9 w-9 place-items-center rounded-full text-paper/60 hover:bg-white/10 hover:text-paper"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ---------- Mobile top bar ---------- */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-navy px-4 py-3 text-paper lg:hidden" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}>
        <NavLink to="/" aria-label="Dashboard">
          <img src="/manage/logo/logo-horizontal-inverse.svg" alt="Egba Odeda Central Mosque" className="h-8 w-auto" />
        </NavLink>
        <div className="grid h-9 w-9 place-items-center rounded-full bg-sand text-[14px] font-semibold text-ink" aria-hidden>
          {user?.name.slice(0, 1).toUpperCase()}
        </div>
      </header>

      {!online && (
        <div className="sticky top-0 z-20 flex items-center justify-center gap-2 bg-sand-tint px-4 py-2 text-[13.5px] text-sand-text lg:top-0">
          <WifiOff className="h-4 w-4" /> You're offline. Figures shown may be out of date and changes can't be saved.
        </div>
      )}

      <main className="mx-auto max-w-[1180px] px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-14 lg:pt-10">{children}</main>

      {/* ---------- Mobile bottom tabs ---------- */}
      <nav
        className="pb-safe fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-paper/95 backdrop-blur-lg lg:hidden"
        aria-label="Main"
      >
        {main.slice(0, 4).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 py-2.5 text-[11.5px] font-medium ${isActive ? 'text-blue' : 'text-navy/55'}`
            }
          >
            <item.icon className="h-[22px] w-[22px]" aria-hidden />
            {item.short ?? item.label}
          </NavLink>
        ))}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className={`flex flex-col items-center gap-1 py-2.5 text-[11.5px] font-medium ${moreOpen ? 'text-blue' : 'text-navy/55'}`}
          aria-haspopup="dialog"
        >
          <Menu className="h-[22px] w-[22px]" aria-hidden />
          More
        </button>
      </nav>

      {moreOpen && (
        <div className="fixed inset-0 z-40 flex flex-col justify-end bg-ink/55 lg:hidden" onClick={() => setMoreOpen(false)} role="dialog" aria-modal="true" aria-label="More">
          <div className="rise pb-safe rounded-t-[26px] bg-navy px-4 pt-4 text-paper" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-2">
              <div>
                <div className="text-[15px] font-medium">{user?.name}</div>
                <div className="eyebrow mt-0.5 text-sand">{user && ROLE_LABELS[user.role]}</div>
              </div>
              <button type="button" onClick={() => setMoreOpen(false)} className="grid h-10 w-10 place-items-center rounded-full ring-1 ring-white/20" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-4 flex flex-col gap-1 pb-4">
              {[main[4], ...secondary].map((item) => (
                <NavLink key={item.to} to={item.to} className={sideLink}>
                  <item.icon className="h-[18px] w-[18px]" aria-hidden />
                  {item.label}
                </NavLink>
              ))}
              <a href={WEBSITE_URL} target="_blank" rel="noreferrer" className={sideLink({ isActive: false })}>
                <ExternalLink className="h-[18px] w-[18px]" aria-hidden /> View website
              </a>
              {install && (
                <button type="button" onClick={install} className={sideLink({ isActive: false })}>
                  <Download className="h-[18px] w-[18px]" aria-hidden /> Install app
                </button>
              )}
              <button type="button" onClick={logout} className={sideLink({ isActive: false })}>
                <LogOut className="h-[18px] w-[18px]" aria-hidden /> Sign out
              </button>
            </nav>
          </div>
        </div>
      )}
    </div>
  );
}
