import { useState, useEffect, type FC } from 'react';
import {
  Flame,
  Zap,
  ShieldAlert,
  Cpu,
  RotateCcw,
  Sparkles,
  CheckCircle2,
  Download,
  Building2,
  Activity,
  Play,
  Pause,
  Radio,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { BuildingScene3D } from './components/BuildingScene3D';
import {
  SENSOR_NODES,
  INCIDENT_SCENARIOS,
  type SensorNode,
  type ViewMode,
  type IncidentId,
} from './data/twinData';

const LiveTelemetryWave: FC<{ isCritical: boolean; activeKey: string }> = ({
  isCritical,
  activeKey,
}) => {
  const [points, setPoints] = useState<number[]>([42, 48, 45, 52, 49, 58, 54, 62, 59, 64, 61, 66]);

  useEffect(() => {
    const interval = setInterval(() => {
      setPoints((prev) => {
        const base = isCritical ? 76 : 46;
        const jitter = isCritical ? 18 : 11;
        const nextVal = Math.max(15, Math.min(92, base + (Math.random() - 0.5) * jitter * 2));
        return [...prev.slice(1), Math.round(nextVal)];
      });
    }, 1100);
    return () => clearInterval(interval);
  }, [isCritical, activeKey]);

  const width = 240;
  const height = 42;
  const stepX = width / (points.length - 1);
  const pathD = points
    .map((val, i) => {
      const x = i * stepX;
      const y = height - (val / 100) * height;
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const areaD = `${pathD} L ${width} ${height} L 0 ${height} Z`;
  const strokeColor = isCritical ? '#ff3b5c' : '#00f0ff';

  return (
    <div className="w-full overflow-hidden rounded-lg bg-black/40 border border-white/10 p-2">
      <div className="flex items-center justify-between text-[9px] font-mono uppercase tracking-wider text-slate-400 mb-1">
        <span>REALTIME TELEMETRY STREAM</span>
        <span className={isCritical ? 'text-rose-400 font-bold' : 'text-cyan-300'}>
          {points[points.length - 1]}% LOAD
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-9 overflow-visible">
        <defs>
          <linearGradient id="hudWaveGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.35" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <path d={areaD} fill="url(#hudWaveGrad)" />
        <path d={pathD} fill="none" stroke={strokeColor} strokeWidth="1.8" />
      </svg>
    </div>
  );
};

const AnimatedMetricValue: FC<{ value: string }> = ({ value }) => {
  const [display, setDisplay] = useState<string>(value);

  useEffect(() => {
    const match = value.match(/^([^\d.-]*)([\d.]+)(.*)$/);
    if (!match) {
      setDisplay(value);
      return;
    }

    const [, prefix, numStr, suffix] = match;
    const target = parseFloat(numStr);
    const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;

    const prevMatch = display.match(/^([^\d.-]*)([\d.]+)(.*)$/);
    const start = prevMatch ? parseFloat(prevMatch[2]) : target * 0.75;

    let frameId: number;
    const duration = 560;
    const startTime = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 4);
      const current = start + (target - start) * eased;
      setDisplay(`${prefix}${current.toFixed(decimals)}${suffix}`);

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value]);

  return <span className="tabular-nums">{display}</span>;
};

export function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('glass');
  const [autoTour, setAutoTour] = useState<boolean>(false);
  const [incident, setIncident] = useState<IncidentId>('none');
  const [selectedSensor, setSelectedSensor] = useState<SensorNode>(SENSOR_NODES[0]);
  const [cameraResetTrigger, setCameraResetTrigger] = useState<number>(0);
  const [hudVisible, setHudVisible] = useState<boolean>(true);
  const [mobileTab, setMobileTab] = useState<'nodes' | 'copilot'>('nodes');
  const [mobileSheetOpen, setMobileSheetOpen] = useState<boolean>(true);

  const activeIncident = INCIDENT_SCENARIOS[incident];
  const isCritical = incident !== 'none';

  const handleSelectSensor = (sensor: SensorNode) => {
    setAutoTour(false);
    setCameraResetTrigger(0);
    setSelectedSensor(sensor);
  };

  const handleResetView = () => {
    setAutoTour(false);
    setCameraResetTrigger((prev) => prev + 1);
  };

  const handleTriggerIncident = (id: IncidentId) => {
    setAutoTour(false);
    setIncident(id);
    setCameraResetTrigger(0);
    const targetSensor = SENSOR_NODES.find(
      (s) => s.id === INCIDENT_SCENARIOS[id].affectedSensorId
    );
    if (targetSensor) {
      setSelectedSensor(targetSensor);
    }
  };

  const handleExportAudit = () => {
    const report = [
      `# AETHER // TWIN OS — Spatial Facility Telemetry & AI Audit`,
      `Generated: ${new Date().toISOString()}`,
      `Active Render Mode: ${viewMode.toUpperCase()}`,
      `Incident State: ${activeIncident.headline}`,
      `Response Loop: ${activeIncident.responseTime} | Impact: ${activeIncident.estimatedSavings}`,
      ``,
      `## Focused Spatial Node`,
      `- Floor: Level 0${selectedSensor.floor}`,
      `- Node: ${selectedSensor.name} (${selectedSensor.hardware})`,
      `- ${selectedSensor.metrics.primaryLabel}: ${selectedSensor.metrics.primaryValue}`,
      `- ${selectedSensor.metrics.secondaryLabel}: ${selectedSensor.metrics.secondaryValue}`,
      `- AI Analysis: ${selectedSensor.aiSummary}`,
      ``,
      `## Autonomous Containment Actions`,
      ...activeIncident.autonomousActions.map((a) => `- [x] ${a}`),
    ].join('\n');

    const blob = new Blob([report], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aethertwin-audit-${incident}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#020408] text-white select-none">
      <div className="absolute inset-0 z-0">
        <BuildingScene3D
          viewMode={viewMode}
          autoTour={autoTour}
          incident={incident}
          selectedSensor={selectedSensor}
          onSelectSensor={handleSelectSensor}
          cameraResetTrigger={cameraResetTrigger}
        />
      </div>

      <div className="absolute inset-0 z-[1] spatial-vignette pointer-events-none" />

      <header className="relative z-10 flex items-center justify-between gap-2 px-3 sm:px-5 pt-3 sm:py-4 pointer-events-none">
        <div className="hud-panel hud-corners px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl flex items-center gap-2.5 sm:gap-3 pointer-events-auto min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-cyan-400/10 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shrink-0 shadow-[0_0_15px_rgba(0,240,255,0.2)]">
            <Building2 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="font-mono font-extrabold tracking-wider text-xs sm:text-sm text-white truncate">
                AETHER // TWIN OS
              </span>
              <span className="text-[9px] font-mono font-bold px-1.5 sm:px-2 py-0.5 rounded bg-cyan-400/15 text-cyan-300 border border-cyan-400/35 flex items-center gap-1 shrink-0">
                <Radio className="w-2.5 h-2.5 animate-pulse" />
                LIVE 3D
              </span>
            </div>
            <p className="text-[9px] sm:text-[11px] font-mono text-slate-400 truncate">
              SYS.COORD 53.90°N 27.56°E • 98 SENSORS
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto shrink-0">
          <button
            type="button"
            onClick={() => setAutoTour((prev) => !prev)}
            className={`hud-panel px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-xl text-xs font-mono font-bold flex items-center gap-2 transition-all cursor-pointer ${
              autoTour
                ? 'border-cyan-400 text-cyan-200 shadow-[0_0_20px_rgba(0,240,255,0.25)]'
                : 'text-slate-300 hover:border-white/30'
            }`}
          >
            {autoTour ? <Pause className="w-3.5 h-3.5 text-cyan-300" /> : <Play className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{autoTour ? 'Stop Orbit' : 'Auto-Tour'}</span>
          </button>

          <button
            type="button"
            onClick={() => setHudVisible((prev) => !prev)}
            title={hudVisible ? 'Hide HUD Panels' : 'Show HUD Panels'}
            className="hud-panel p-2 sm:p-2.5 rounded-xl text-slate-300 hover:text-white hover:border-white/30 transition-all cursor-pointer"
          >
            {hudVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4 text-cyan-300" />}
          </button>

          <button
            type="button"
            onClick={handleResetView}
            title="Reset 3D Camera"
            className="hud-panel p-2 sm:p-2.5 rounded-xl text-slate-300 hover:text-white hover:border-white/30 transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* ДЕСКТОПНЫЕ БОКОВЫЕ ПАНЕЛИ (lg+) */}
      {hudVisible && (
        <>
          <aside className="hidden lg:flex flex-col gap-3 w-80 absolute left-5 top-24 z-10 pointer-events-auto max-h-[calc(100dvh-11rem)] overflow-y-auto pr-0.5">
            <div className="hud-panel hud-corners p-4 rounded-xl">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-cyan-300/80">
                  01 // SPATIAL TELEMETRY NODES
                </span>
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
              </div>

              <div className="space-y-1.5">
                {SENSOR_NODES.map((node) => {
                  const active = selectedSensor.id === node.id;
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => handleSelectSensor(node)}
                      className={`w-full text-left p-2.5 rounded-lg border transition-all cursor-pointer ${
                        active
                          ? 'bg-cyan-400/15 border-cyan-400/60 text-white shadow-[inset_0_0_12px_rgba(0,240,255,0.12)]'
                          : 'bg-white/[0.02] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono font-bold uppercase tracking-wider text-cyan-300 mb-0.5">
                        <span>LVL 0{node.floor}</span>
                        <span>{node.metrics.primaryValue}</span>
                      </div>
                      <div className="text-xs font-bold truncate">{node.name}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="hud-panel hud-corners p-4 rounded-xl">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-300">
                  NODE FOCUS • L0{selectedSensor.floor}
                </span>
                <span className="text-[9px] font-mono text-slate-400">{selectedSensor.hardware}</span>
              </div>
              <h2 className="text-sm font-extrabold mb-2">{selectedSensor.name}</h2>
              <p className="text-xs text-slate-300 leading-relaxed mb-3">{selectedSensor.aiSummary}</p>

              <div className="mb-3">
                <LiveTelemetryWave isCritical={isCritical} activeKey={selectedSensor.id} />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-white/10">
                <div>
                  <span className="block text-[9px] font-mono text-slate-400 uppercase">
                    {selectedSensor.metrics.primaryLabel}
                  </span>
                  <strong className="text-sm font-mono font-extrabold text-cyan-300">
                    <AnimatedMetricValue value={selectedSensor.metrics.primaryValue} />
                  </strong>
                </div>
                <div>
                  <span className="block text-[9px] font-mono text-slate-400 uppercase">
                    {selectedSensor.metrics.secondaryLabel}
                  </span>
                  <strong className="text-sm font-mono font-extrabold text-white">
                    <AnimatedMetricValue value={selectedSensor.metrics.secondaryValue} />
                  </strong>
                </div>
              </div>
            </div>
          </aside>

          <aside className="hidden lg:flex flex-col gap-3 w-88 absolute right-5 top-24 z-10 pointer-events-auto max-h-[calc(100dvh-11rem)] overflow-y-auto pl-0.5">
            <div
              className={`${
                isCritical ? 'hud-panel-alert hud-corners hud-corners-alert' : 'hud-panel hud-corners'
              } p-4 rounded-xl transition-all`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className={`w-4 h-4 ${isCritical ? 'text-rose-400' : 'text-amber-300'}`} />
                  <span className="text-[10px] font-mono font-extrabold uppercase tracking-widest">
                    02 // AI FACILITY COPILOT
                  </span>
                </div>
                <span
                  className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded ${
                    isCritical
                      ? 'bg-rose-500/25 text-rose-200 border border-rose-500/50 animate-pulse'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                  }`}
                >
                  {activeIncident.severity}
                </span>
              </div>

              <h3 className="text-xs font-extrabold leading-snug mb-3 text-white">
                {activeIncident.headline}
              </h3>

              <ul className="space-y-2 mb-3">
                {activeIncident.autonomousActions.map((act, i) => (
                  <li key={i} className="flex items-start gap-2 text-[11.5px] text-slate-200 leading-snug">
                    <CheckCircle2
                      className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                        isCritical ? 'text-rose-400' : 'text-cyan-400'
                      }`}
                    />
                    <span>{act}</span>
                  </li>
                ))}
              </ul>

              <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-white/10 text-xs mb-3">
                <div>
                  <span className="block text-[9px] font-mono text-slate-400 uppercase">Loop Latency</span>
                  <strong className="font-mono font-extrabold text-white">
                    {activeIncident.responseTime}
                  </strong>
                </div>
                <div>
                  <span className="block text-[9px] font-mono text-slate-400 uppercase">
                    Economic Impact
                  </span>
                  <strong className="font-mono font-extrabold text-amber-300">
                    {activeIncident.estimatedSavings}
                  </strong>
                </div>
              </div>

              <button
                type="button"
                onClick={handleExportAudit}
                className="w-full py-2 px-3 rounded-lg bg-cyan-400/10 hover:bg-cyan-400/20 border border-cyan-400/35 text-cyan-200 text-xs font-mono font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                EXPORT AUDIT LOG (.MD)
              </button>
            </div>

            <div className="hud-panel hud-corners p-4 rounded-xl">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-300">
                  03 // CHAOS SIMULATION
                </span>
                <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {(Object.keys(INCIDENT_SCENARIOS) as IncidentId[]).map((key) => {
                  const item = INCIDENT_SCENARIOS[key];
                  const active = incident === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleTriggerIncident(key)}
                      className={`px-2.5 py-2 rounded-lg text-[11px] font-mono font-bold border text-left transition-all cursor-pointer ${
                        active
                          ? key === 'none'
                            ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                            : 'bg-rose-500/25 border-rose-500 text-rose-100 shadow-[0_0_15px_rgba(255,59,92,0.25)]'
                          : 'bg-white/[0.02] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </>
      )}


            {/* МОБИЛЬНАЯ НИЖНЯЯ ШТОРКА (BOTTOM SHEET < 1024px) */}
      {hudVisible && (
        <section className="lg:hidden fixed inset-x-3 bottom-18 z-10 pointer-events-auto">
          <div
            className={`${
              isCritical ? 'hud-panel-alert' : 'hud-panel'
            } rounded-2xl overflow-hidden transition-all`}
          >
            <div className="flex items-center justify-between px-3 py-2 border-b border-white/10">
              <div className="flex items-center gap-1 text-[10px] font-mono">
                <button
                  type="button"
                  onClick={() => {
                    setMobileTab('nodes');
                    setMobileSheetOpen(true);
                  }}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    mobileTab === 'nodes'
                      ? 'bg-cyan-400/20 text-cyan-200 font-bold'
                      : 'text-slate-400'
                  }`}
                >
                  01 // NODES
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileTab('copilot');
                    setMobileSheetOpen(true);
                  }}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    mobileTab === 'copilot'
                      ? isCritical
                        ? 'bg-rose-500/25 text-rose-200 font-bold'
                        : 'bg-cyan-400/20 text-cyan-200 font-bold'
                      : 'text-slate-400'
                  }`}
                >
                  02 // AI & CHAOS
                </button>
              </div>

              <button
                type="button"
                onClick={() => setMobileSheetOpen((prev) => !prev)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white bg-white/5 cursor-pointer"
                title={mobileSheetOpen ? 'Collapse Panel' : 'Expand Panel'}
              >
                {mobileSheetOpen ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronUp className="w-4 h-4" />
                )}
              </button>
            </div>

            {mobileSheetOpen && (
              <div className="p-3 max-h-[38dvh] overflow-y-auto space-y-2.5">
                {mobileTab === 'nodes' ? (
                  <>
                    <div className="flex gap-1.5 overflow-x-auto pb-1">
                      {SENSOR_NODES.map((node) => {
                        const active = selectedSensor.id === node.id;
                        return (
                          <button
                            key={node.id}
                            type="button"
                            onClick={() => handleSelectSensor(node)}
                            className={`shrink-0 px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                              active
                                ? 'bg-cyan-400/15 border-cyan-400/60 text-white'
                                : 'bg-white/[0.02] border-white/10 text-slate-300'
                            }`}
                          >
                            <div className="text-[9px] font-mono font-bold text-cyan-300">
                              L0{node.floor} • {node.metrics.primaryValue}
                            </div>
                            <div className="text-[11px] font-bold max-w-[140px] truncate">
                              {node.name}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold truncate">{selectedSensor.name}</div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {selectedSensor.aiSummary}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="block text-[9px] font-mono text-slate-400 uppercase">
                          {selectedSensor.metrics.primaryLabel}
                        </span>
                        <strong className="text-xs font-mono font-extrabold text-cyan-300">
                          <AnimatedMetricValue value={selectedSensor.metrics.primaryValue} />
                        </strong>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Sparkles
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isCritical ? 'text-rose-400' : 'text-amber-300'
                          }`}
                        />
                        <h3 className="text-xs font-extrabold text-white truncate">
                          {activeIncident.headline}
                        </h3>
                      </div>
                      <span
                        className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0 ${
                          isCritical
                            ? 'bg-rose-500/25 text-rose-200 border border-rose-500/50 animate-pulse'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                        }`}
                      >
                        {activeIncident.severity}
                      </span>
                    </div>

                    <ul className="space-y-1.5">
                      {activeIncident.autonomousActions.map((act, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-1.5 text-[11px] text-slate-200 leading-snug"
                        >
                          <CheckCircle2
                            className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                              isCritical ? 'text-rose-400' : 'text-cyan-400'
                            }`}
                          />
                          <span>{act}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10 text-[11px]">
                      <div>
                        <span className="block text-[9px] font-mono text-slate-400 uppercase">
                          Loop Latency
                        </span>
                        <strong className="font-mono font-extrabold text-white">
                          {activeIncident.responseTime}
                        </strong>
                      </div>
                      <div>
                        <span className="block text-[9px] font-mono text-slate-400 uppercase">
                          Economic Impact
                        </span>
                        <strong className="font-mono font-extrabold text-amber-300">
                          {activeIncident.estimatedSavings}
                        </strong>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleExportAudit}
                      className="w-full py-1.5 px-3 rounded-lg bg-cyan-400/10 hover:bg-cyan-400/20 border border-cyan-400/35 text-cyan-200 text-[11px] font-mono font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      EXPORT AUDIT LOG (.MD)
                    </button>

                    <div className="pt-2 border-t border-white/10">
                      <div className="text-[9px] font-mono font-bold uppercase tracking-widest text-slate-400 mb-1.5">
                        03 // CHAOS SIMULATION
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(Object.keys(INCIDENT_SCENARIOS) as IncidentId[]).map((key) => {
                          const item = INCIDENT_SCENARIOS[key];
                          const active = incident === key;
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => handleTriggerIncident(key)}
                              className={`px-2 py-1.5 rounded-lg text-[10px] font-mono font-bold border text-left truncate transition-all cursor-pointer ${
                                active
                                  ? key === 'none'
                                    ? 'bg-cyan-400/20 border-cyan-400 text-cyan-200'
                                    : 'bg-rose-500/25 border-rose-500 text-rose-100'
                                  : 'bg-white/[0.02] border-white/10 text-slate-300'
                              }`}
                            >
                              {item.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* НИЖНИЙ ДОК-БАР РЕЖИМОВ РЕНДЕРА */}
      <nav className="fixed bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2 z-10 pointer-events-auto pb-[env(safe-area-inset-bottom)]">
        <div className="hud-panel p-1 sm:p-1.5 rounded-full flex items-center gap-1">
          <button
            type="button"
            onClick={() => setViewMode('glass')}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              viewMode === 'glass'
                ? 'bg-white text-slate-950 shadow-lg'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">CAD Glass</span>
            <span className="sm:hidden">CAD</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('thermal')}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              viewMode === 'thermal'
                ? 'bg-amber-400 text-slate-950 shadow-lg'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Thermal X-Ray</span>
            <span className="sm:hidden">Thermal</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('energy')}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              viewMode === 'energy'
                ? 'bg-cyan-400 text-slate-950 shadow-lg'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Energy Bus</span>
            <span className="sm:hidden">Energy</span>
          </button>
        </div>
      </nav>
    </div>
  );
}

export default App;
