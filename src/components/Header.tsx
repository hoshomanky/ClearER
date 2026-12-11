import { PhoneCall } from 'lucide-react';

export type AppView =
  | 'triage'
  | 'anhui'
  | 'specialty_night'
  | 'directory'
  | 'policy_traps'
  | 'clinician_guide'
  | 'family_card'
  | 'benchmark';

export interface HeaderProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'triage', label: '急救分诊' },
  { id: 'anhui', label: '安徽全省' },
  { id: 'specialty_night', label: '特种与夜间' },
  { id: 'directory', label: '全城名录' },
  { id: 'policy_traps', label: '避坑与商保' },
  { id: 'clinician_guide', label: '医生自救' },
  { id: 'family_card', label: '家庭急救卡' },
  { id: 'benchmark', label: '全国20城对比' },
];

export function Header({ activeView, onChangeView }: HeaderProps) {
  return (
    <header className="sticky top-0 z-[1100] bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] no-print">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4 h-14">
          <button
            type="button"
            onClick={() => onChangeView('triage')}
            className="text-left font-bold text-[18px] sm:text-[20px] tracking-[-0.02em] text-[var(--ink-primary)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            合肥医疗透明地图
          </button>

          <nav
            aria-label="主导航"
            className="hidden lg:flex items-center gap-0.5 xl:gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeView(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`px-2 xl:px-2.5 py-2 text-[13px] xl:text-[14px] font-medium whitespace-nowrap rounded-md cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <a
            href="tel:120"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--status-danger)] text-white text-[13px] font-semibold tabular-nums whitespace-nowrap shrink-0 hover:opacity-90"
          >
            <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
            <span>拨打 120</span>
          </a>
        </div>

        <nav
          aria-label="移动端导航"
          className="lg:hidden flex items-center gap-1 overflow-x-auto pb-2 -mx-1 px-1"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`px-3 py-1.5 text-[13px] font-medium whitespace-nowrap rounded-md shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold'
                    : 'text-[var(--ink-secondary)] bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

export default Header;
