import { useCallback, useMemo, useState } from 'react';
import compiledDataRaw from './data/compiledData.json';
import type { CompiledDataset, UnifiedInstitution } from './types/medical';
import { Header, type AppView } from './components/Header';
import { TriageWorkspace } from './components/TriageWorkspace';
import { SpecialtyNightView } from './components/SpecialtyNightView';
import { DirectoryView } from './components/DirectoryView';
import { PolicyTrapsView } from './components/PolicyTrapsView';
import { ClinicianGuideView } from './components/ClinicianGuideView';
import { FamilyCardView } from './components/FamilyCardView';
import { CityBenchmarkView } from './components/CityBenchmarkView';
import { AnhuiProvinceView } from './components/AnhuiProvinceView';
import { HospitalDetailDrawer } from './components/HospitalDetailDrawer';
import { ContributeModal } from './components/ContributeModal';

const compiledData = compiledDataRaw as unknown as CompiledDataset;

export function App() {
  const [activeView, setActiveView] = useState<AppView>('triage');
  const [selectedInstitution, setSelectedInstitution] =
    useState<UnifiedInstitution | null>(null);
  const [contributeOpen, setContributeOpen] = useState(false);
  const [contributeTarget, setContributeTarget] =
    useState<UnifiedInstitution | null>(null);

  const institutionMap = useMemo(() => {
    const map = new Map<string, UnifiedInstitution>();
    for (const inst of compiledData.institutions) {
      map.set(inst.id, inst);
    }
    return map;
  }, []);

  const handleSelectInstitutionById = useCallback(
    (id: string) => {
      const found = institutionMap.get(id);
      if (found) {
        setSelectedInstitution(found);
      }
    },
    [institutionMap],
  );

  const handleOpenContribute = useCallback(
    (inst?: UnifiedInstitution | null) => {
      setContributeTarget(inst ?? null);
      setContributeOpen(true);
    },
    [],
  );

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-page)] text-[var(--ink-primary)]">
      <Header activeView={activeView} onChangeView={setActiveView} />

      <main className="flex-1">
        {activeView === 'triage' && (
          <TriageWorkspace
            institutions={compiledData.institutions}
            selectedInstitution={selectedInstitution}
            onSelectInstitution={setSelectedInstitution}
            onNavigateView={setActiveView}
          />
        )}

        {activeView === 'anhui' && (
          <AnhuiProvinceView
            onJumpToHefeiWorkspace={() => setActiveView('triage')}
          />
        )}

        {activeView === 'specialty_night' && (
          <SpecialtyNightView
            onSelectInstitutionById={handleSelectInstitutionById}
          />
        )}

        {activeView === 'directory' && (
          <DirectoryView
            institutions={compiledData.institutions}
            summary={compiledData.summary}
            onSelectInstitution={setSelectedInstitution}
            onOpenContribute={handleOpenContribute}
          />
        )}

        {activeView === 'policy_traps' && <PolicyTrapsView />}

        {activeView === 'clinician_guide' && <ClinicianGuideView />}

        {activeView === 'family_card' && (
          <FamilyCardView
            institutions={compiledData.institutions}
            onSelectInstitution={setSelectedInstitution}
          />
        )}

        {activeView === 'benchmark' && <CityBenchmarkView />}
      </main>

      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] no-print">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[13px] text-[var(--ink-secondary)]">
          <div className="space-y-0.5">
            <p className="tabular-nums">
              合肥医疗透明地图 · 收录 {compiledData.summary.total} 家机构（{compiledData.summary.hospitalsCount} 家医院 + {compiledData.summary.communityCount} 家社区与乡镇卫生院）· {compiledData.summary.nightAuditCount} 家夜间急诊台账
            </p>
            <p>
              免责声明：本网站依据公开卫健公示与调研整理，不替代 120 急救调度与临床医生面诊；夜间赴院前请致电急诊台二次核实。
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleOpenContribute(null)}
            className="self-start sm:self-center shrink-0 px-3 py-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-primary)] font-medium hover:bg-[var(--border-hairline)] cursor-pointer"
          >
            提交机构纠错 / 补充信用代码
          </button>
        </div>
      </footer>

      <HospitalDetailDrawer
        institution={selectedInstitution}
        onClose={() => setSelectedInstitution(null)}
        onOpenContribute={(inst) => {
          setSelectedInstitution(null);
          handleOpenContribute(inst);
        }}
      />

      <ContributeModal
        isOpen={contributeOpen}
        onClose={() => setContributeOpen(false)}
        initialInstitution={contributeTarget}
      />
    </div>
  );
}

export default App;
