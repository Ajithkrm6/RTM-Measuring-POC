import { useId, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';

const MOBILE_QUERY = '(max-width: 767px)';

function subscribeToMobileLayout(callback: () => void) {
  const media = window.matchMedia(MOBILE_QUERY);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}

function getMobileLayout() {
  return window.matchMedia(MOBILE_QUERY).matches;
}

export const sidebarIconButtonClassName =
  'grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-sm border-0 bg-transparent p-0 text-[#a7a39c] hover:bg-[#34332f] hover:text-[#eceae6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8a466] disabled:cursor-not-allowed disabled:opacity-40';

interface SidebarProps {
  label: string;
  actions?: ReactNode;
  children: (collapsed: boolean) => ReactNode;
}

export function Sidebar({ label, actions, children }: SidebarProps) {
  const mobile = useSyncExternalStore(subscribeToMobileLayout, getMobileLayout, () => false);
  const [mobileCollapsed, setMobileCollapsed] = useState(true);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const collapsed = mobile ? mobileCollapsed : desktopCollapsed;
  const toggleCollapsed = () => {
    if (mobile) {
      setMobileCollapsed((value) => !value);
    } else {
      setDesktopCollapsed((value) => !value);
    }
  };

  return (
    <aside
      className={`flex min-w-0 shrink-0 overflow-hidden bg-[#21201e] text-left text-[#eceae6] ${
        collapsed
          ? 'w-full flex-row border-b border-[#3a3936] md:w-[60px] md:flex-col md:border-r md:border-b-0'
          : 'max-h-[min(35dvh,220px)] w-full flex-col border-b border-[#3a3936] md:max-h-none md:w-[240px] md:border-r md:border-b-0'
      }`}
      data-collapsed={collapsed}
      aria-label={label}
    >
      <div className={`flex shrink-0 items-center gap-1 border-[#3a3936] p-2 ${
        collapsed ? 'border-r md:flex-col-reverse md:border-r-0 md:border-b' : 'min-h-[60px] border-b'
      }`}>
        {!collapsed && <span className="min-w-0 flex-1 text-[13px] font-bold">{label}</span>}
        <div className={`flex gap-0.5 ${collapsed ? 'md:flex-col' : ''}`}>{actions}</div>
        <button
          type="button"
          className={sidebarIconButtonClassName}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          onClick={toggleCollapsed}
        >
          <SidebarIcon path={collapsed ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7'} />
        </button>
      </div>
      <div className={collapsed
        ? 'flex min-w-0 flex-1 overflow-x-auto overflow-y-hidden px-1 md:min-h-0 md:flex-col md:overflow-x-hidden md:overflow-y-auto md:px-0 md:py-2'
        : 'min-h-0 flex-1 overflow-x-hidden overflow-y-auto py-2'}>
        {children(collapsed)}
      </div>
    </aside>
  );
}

interface SidebarSectionProps {
  label: string;
  collapsed: boolean;
  color?: string;
  children: ReactNode;
}

export function SidebarSection({ label, collapsed, color, children }: SidebarSectionProps) {
  const [open, setOpen] = useState(true);
  const contentId = useId();

  return (
    <section className={collapsed ? 'shrink-0 px-1 py-1 md:px-2.5 md:py-1.5' : 'px-3 pt-1 pb-2.5'}
      style={{ '--section-color': color } as CSSProperties}>
      {collapsed ? (
        <div className="mx-auto mb-1.5 hidden h-0.5 w-4 bg-[var(--section-color,#3a3936)] md:block" aria-hidden="true" />
      ) : (
        <button
          type="button"
          className="flex w-full cursor-pointer items-center justify-between border-0 bg-transparent py-2 text-left text-[11px] font-bold tracking-[0.12em] text-[var(--section-color,#a7a39c)] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8a466]"
          aria-expanded={open}
          aria-controls={contentId}
          onClick={() => setOpen((value) => !value)}
        >
          <span>{label}</span>
          <SidebarIcon path={open ? 'M6 9l6 6 6-6' : 'M9 6l6 6-6 6'} size={14} />
        </button>
      )}
      <div
        id={contentId}
        className={!collapsed && !open
          ? 'hidden'
          : collapsed ? 'flex flex-row gap-1 md:flex-col' : 'grid grid-cols-2 gap-1'}
      >
        {children}
      </div>
    </section>
  );
}

interface SidebarIconProps {
  path: string;
  size?: number;
}

export function SidebarIcon({ path, size = 18 }: SidebarIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}

interface SidebarButtonProps {
  label: string;
  icon: string;
  collapsed?: boolean;
  active?: boolean;
  disabled?: boolean;
  title?: string;
  onClick: () => void;
}

export function SidebarButton({
  label,
  icon,
  collapsed = false,
  active,
  disabled,
  title,
  onClick,
}: SidebarButtonProps) {
  return (
    <button
      type="button"
      className={`flex min-h-[38px] min-w-0 cursor-pointer items-center gap-[7px] rounded-sm border bg-[#2a2926] text-left text-[#eceae6] hover:bg-[#34332f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8a466] disabled:cursor-not-allowed disabled:opacity-40 [&>svg]:shrink-0 [&>svg]:text-[var(--section-color,#a7a39c)] ${
        collapsed ? 'w-10 justify-center p-1.5' : 'w-full px-2 py-1.5'
      } ${active ? 'border-[var(--section-color,#c7c4bd)] bg-[#34332f]' : 'border-transparent'}`}
      data-active={active}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      title={title ?? label}
      onClick={onClick}
    >
      <SidebarIcon path={icon} />
      {!collapsed && <span className="truncate text-[13px] font-semibold">{label}</span>}
    </button>
  );
}
