import React, { useState } from 'react';
import {
  ArrowRight,
  Cpu,
  Factory,
  Layers,
  Maximize2,
  TrendingDown,
  X,
} from 'lucide-react';
import { IpalUnitId } from '../../types/ipal';
import { Language, ParameterKey, SubsystemId, ThemeMode } from '../../types/sparing';
import { PARAMETERS, SUBSYSTEM_SPECS } from '../../data/mockSparingData';
import {
  IPAL_UNITS,
  computeRemovalEfficiency,
  computeUnitSparingValues,
  getUnitMeta,
} from '../../data/mockIpalData';
import { translations } from '../../i18n/translations';
import { IpalPlantStage3D } from '../three/ipal/IpalPlantStage3D';
import { SparingStage3D } from '../three/SparingStage3D';

interface IpalPlantViewProps {
  lang: Language;
  theme: ThemeMode;
  liveValues: Record<ParameterKey, number>;
  selectedUnit: IpalUnitId;
  onSelectUnit: (unit: IpalUnitId) => void;
}

const FLOW_CHAIN_ORDER: Array<Exclude<IpalUnitId, 'all'>> = [
  'inlet',
  'equalization',
  'chemical',
  'aeration_1',
  'aeration_2',
  'clarifier_1',
  'clarifier_2',
  'sparing_outlet',
];

const SPARING_SUBSYSTEMS: Array<{
  id: SubsystemId;
  labelKey:
    | 'presetAll'
    | 'presetSolar'
    | 'presetInstrument'
    | 'presetCabinet'
    | 'presetSampling'
    | 'presetDebit'
    | 'presetGate';
}> = [
  { id: 'sampling', labelKey: 'presetSampling' },
  { id: 'debit', labelKey: 'presetDebit' },
  { id: 'instrument', labelKey: 'presetInstrument' },
  { id: 'cabinet', labelKey: 'presetCabinet' },
  { id: 'solar', labelKey: 'presetSolar' },
  { id: 'gate', labelKey: 'presetGate' },
];

export const IpalPlantView: React.FC<IpalPlantViewProps> = ({
  lang,
  theme,
  liveValues,
  selectedUnit,
  onSelectUnit,
}) => {
  const t = translations[lang];
  const [selectedParam, setSelectedParam] = useState<ParameterKey>('cod');
  const [selectedSubsystem, setSelectedSubsystem] = useState<SubsystemId>('sampling');
  const [sparingModalOpen, setSparingModalOpen] = useState<boolean>(false);

  const activeMeta = getUnitMeta(selectedUnit);
  const unitValues = computeUnitSparingValues(selectedUnit, liveValues);
  const inletValues = computeUnitSparingValues('inlet', liveValues);
  const removal = computeRemovalEfficiency(liveValues);

  const selectedParamMeta =
    PARAMETERS.find((p) => p.key === selectedParam) || PARAMETERS[1];

  const isOutletOrOverview =
    selectedUnit === 'all' ||
    selectedUnit === 'sparing_outlet' ||
    selectedUnit === 'control_building';

  const isSparingFocused = selectedUnit === 'sparing_outlet';

  return (
    <div className="space-y-4">
      {/* TOP HERO ROW: 3D DENAH IPAL TERPADU + 5 PARAMETER SPARING MONITORING */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-4 items-stretch">
        {/* Left: Unified 3D Textile Factory WWTP Plant */}
        <section
          className="rounded-lg border border-line bg-surface overflow-hidden h-[clamp(520px,76vh,730px)]"
          aria-label={t.ipalTitle}
        >
          <IpalPlantStage3D
            lang={lang}
            theme={theme}
            selectedUnit={selectedUnit}
            onSelectUnit={onSelectUnit}
          />
        </section>

        {/* Right: Textile Industry Context + Removal Efficiency + 5 SPARING Parameters */}
        <aside className="flex flex-col gap-2.5 xl:h-[clamp(520px,76vh,730px)]">
          {/* Textile Industry & Monitoring-Only Header */}
          <div className="rounded-lg border border-line bg-surface px-3.5 py-2.5 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                <Factory className="w-3.5 h-3.5 text-muted" />
                <span>{t.ipalTitle}</span>
              </div>
              <span
                className="inline-flex items-center gap-1 text-[10.5px] font-medium px-2 py-0.5 rounded border"
                style={{
                  backgroundColor: 'var(--status-ok-bg)',
                  color: 'var(--status-ok-text)',
                  borderColor: 'var(--status-ok-border)',
                }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                {t.ipalStatusActive}
              </span>
            </div>
            <p className="text-[11px] text-muted mt-1">{t.ipalIndustryBadge}</p>
          </div>

          {/* Removal Efficiency Summary (Inlet -> SPARING Outlet) */}
          <div className="rounded-lg border border-line bg-surface px-3.5 py-2.5 shrink-0">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted uppercase tracking-wider mb-2">
              <TrendingDown className="w-3.5 h-3.5" />
              <span>{t.ipalRemovalTitle}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { key: 'cod', label: 'COD', pct: removal.cod },
                  { key: 'tss', label: 'TSS', pct: removal.tss },
                  { key: 'nh3n', label: 'NH3-N', pct: removal.nh3n },
                ] as const
              ).map((item) => (
                <div
                  key={item.key}
                  className="px-2.5 py-1.5 rounded border border-line bg-canvas text-center"
                >
                  <span className="block text-[10px] font-medium text-muted">{item.label}</span>
                  <span className="block text-sm font-mono font-semibold text-ink tabular-nums">
                    -{item.pct}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 5 SPARING Parameter Readings (Interactive selection) */}
          <div className="rounded-lg border border-line bg-surface p-3 flex-1 min-h-0 flex flex-col justify-between gap-2 overflow-y-auto">
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-line shrink-0">
              <span className="text-[11px] font-semibold text-ink truncate">
                {activeMeta
                  ? lang === 'id'
                    ? activeMeta.shortLabelId
                    : activeMeta.shortLabelEn
                  : t.ipalAllUnits}
              </span>
              <span className="text-[10.5px] font-mono text-muted">
                {isOutletOrOverview ? 'Outlet SPARING' : activeMeta?.code}
              </span>
            </div>

            <div className="space-y-2 flex-1 flex flex-col justify-center">
              {PARAMETERS.map((param) => {
                const color = theme === 'dark' ? param.hexDark : param.hexLight;
                const val = unitValues[param.key];
                const inletVal = inletValues[param.key];
                const isSelected = selectedParam === param.key && isSparingFocused;

                const isWarn =
                  isOutletOrOverview &&
                  ((param.minSafe !== undefined &&
                    (val < param.minSafe + 0.25 || val > param.maxSafe - 0.25)) ||
                    (param.minSafe === undefined && val > param.maxSafe * 0.8));

                return (
                  <button
                    key={param.key}
                    type="button"
                    onClick={() => {
                      setSelectedParam(param.key);
                      setSelectedSubsystem(param.key === 'debit' ? 'debit' : 'sampling');
                      if (selectedUnit === 'all') {
                        onSelectUnit('sparing_outlet');
                      }
                    }}
                    className={`w-full text-left px-3 py-2 rounded-md border flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'border-accent bg-accent-soft'
                        : 'border-line bg-canvas hover:border-line-strong'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-[2px] shrink-0"
                          style={{ backgroundColor: color }}
                        />
                        <span className="text-xs font-semibold text-ink truncate">
                          {lang === 'id' ? param.nameId : param.nameEn}
                        </span>
                      </div>
                      <span className="block text-[10.5px] text-muted mt-0.5 truncate">
                        {isOutletOrOverview
                          ? `Inlet: ${inletVal.toFixed(param.decimals)} ${
                              param.key !== 'ph' ? param.unit : ''
                            }`
                          : `Outlet: ${liveValues[param.key].toFixed(param.decimals)} ${
                              param.key !== 'ph' ? param.unit : ''
                            }`}
                      </span>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="flex items-baseline justify-end gap-1">
                        <b className="font-mono font-semibold text-base tabular-nums text-ink">
                          {val.toFixed(param.decimals)}
                        </b>
                        {param.key !== 'ph' && (
                          <span className="text-[10.5px] text-muted">{param.unit}</span>
                        )}
                      </div>
                      {isOutletOrOverview && (
                        <span
                          className="text-[10px] font-medium"
                          style={{
                            color: isWarn ? 'var(--status-warn-text)' : 'var(--status-ok-text)',
                          }}
                        >
                          {isWarn ? t.warningStatus : t.normalStatus}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setSparingModalOpen(true)}
              className="w-full mt-1 py-2 px-3 rounded-md border border-line-strong bg-subtle hover:bg-canvas text-xs font-medium text-ink inline-flex items-center justify-center gap-1.5 transition-colors shrink-0"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>
                {lang === 'id'
                  ? 'Inspeksi 3D Detail Alat SPARING-01'
                  : 'Inspect SPARING-01 3D Hardware'}
              </span>
            </button>
          </div>
        </aside>
      </div>

      {/* BOTTOM STRIP: TEXTILE WWTP STANDARD FLOW CHAIN + CONTEXTUAL SPARING DRILL-DOWN */}
      <section className="rounded-lg border border-line bg-surface p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-line">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-muted" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
              {t.ipalFlowChainTitle}
            </h2>
          </div>
          {activeMeta && (
            <span className="text-xs font-mono text-ink">
              {activeMeta.code} ·{' '}
              {lang === 'id' ? activeMeta.processTypeId : activeMeta.processTypeEn}
            </span>
          )}
        </div>

        {/* Clickable Process Flow Chain */}
        <div className="flex flex-wrap items-center gap-1.5">
          {FLOW_CHAIN_ORDER.map((uid, idx) => {
            const meta = IPAL_UNITS.find((u) => u.id === uid);
            if (!meta) return null;
            const active = selectedUnit === uid;
            return (
              <React.Fragment key={uid}>
                <button
                  type="button"
                  onClick={() => onSelectUnit(active ? 'all' : uid)}
                  className={`px-3 py-1.5 rounded-md border text-xs font-medium transition-colors ${
                    active
                      ? 'bg-ink text-surface border-ink'
                      : 'bg-canvas text-ink border-line hover:border-line-strong'
                  }`}
                >
                  <span className="font-mono text-[10px] opacity-75 mr-1.5">
                    {meta.stageOrder}.
                  </span>
                  {lang === 'id' ? meta.shortLabelId : meta.shortLabelEn}
                </button>
                {idx < FLOW_CHAIN_ORDER.length - 1 && (
                  <ArrowRight className="w-3.5 h-3.5 text-muted shrink-0" />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Contextual Drill-Down: Hardware & Probe Inspector when Outlet SPARING is selected */}
        {isSparingFocused && (
          <div className="pt-3 mt-1 border-t border-line space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-muted" />
                <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                  {t.hardwareInspector} · SPARING-01
                </span>
              </div>

              {/* Contextual Subsystem Switcher */}
              <div className="flex flex-wrap items-center gap-1">
                {SPARING_SUBSYSTEMS.map((sub) => {
                  const active = selectedSubsystem === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setSelectedSubsystem(sub.id)}
                      className={`px-2.5 py-1 rounded border text-[11px] font-medium transition-colors ${
                        active
                          ? 'bg-accent-soft border-accent text-ink'
                          : 'bg-canvas border-line text-muted hover:text-ink'
                      }`}
                    >
                      {t[sub.labelKey]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
              {SUBSYSTEM_SPECS[selectedSubsystem].map((spec, idx) => (
                <div key={idx} className="p-2.5 rounded border border-line bg-canvas">
                  <span className="block text-[10.5px] text-muted">
                    {lang === 'id' ? spec.labelId : spec.labelEn}
                  </span>
                  <span className="mt-0.5 block text-xs font-mono font-medium text-ink truncate">
                    {spec.value}
                  </span>
                </div>
              ))}
              <div className="p-2.5 rounded border border-line bg-canvas col-span-2">
                <span className="block text-[10.5px] text-muted">
                  {lang === 'id'
                    ? `Metode Sensor Aktif (${selectedParamMeta.code})`
                    : `Active Sensor Method (${selectedParamMeta.code})`}
                </span>
                <span className="mt-0.5 block text-xs font-medium text-ink truncate">
                  {lang === 'id' ? selectedParamMeta.methodId : selectedParamMeta.methodEn}
                </span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* CONTEXTUAL 3D HARDWARE MODAL (Opens on top of the unified page when inspecting SPARING-01 probes) */}
      {sparingModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-3 lg:p-6">
          <div className="w-full max-w-5xl rounded-lg border border-line-strong bg-surface overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-4 py-3 border-b border-line flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-ink">
                  {lang === 'id'
                    ? 'Inspeksi Detail 3D Perangkat SPARING-01'
                    : 'SPARING-01 3D Hardware Detail Inspector'}
                </h3>
                <p className="text-[11px] text-muted">
                  {lang === 'id'
                    ? 'Putar & klik komponen stasiun atau probe sensor untuk melihat detail instrumen.'
                    : 'Orbit & click station components or submerged probes to inspect instrument details.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSparingModalOpen(false)}
                className="p-1.5 rounded border border-line bg-canvas text-muted hover:text-ink"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="h-[clamp(420px,64vh,620px)] w-full relative">
              <SparingStage3D
                lang={lang}
                theme={theme}
                liveValues={liveValues}
                enabledParams={['ph', 'cod', 'tss', 'nh3n', 'debit']}
                selectedSubsystem={selectedSubsystem}
                selectedParam={selectedParam}
                onSelectSubsystem={setSelectedSubsystem}
                onSelectParam={(param) => {
                  if (param) setSelectedParam(param);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
