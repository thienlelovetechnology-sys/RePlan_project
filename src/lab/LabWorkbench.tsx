import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BookmarkPlus,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Columns2,
  Copy,
  FlaskConical,
  Globe,
  HelpCircle,
  Lightbulb,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  RotateCcw,
  Sigma,
  SkipForward,
  SlidersHorizontal,
  Star,
  Target,
  TrendingUp,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { HelpTip } from '../components/ui/UiPrimitives';
import { getDefaultParams } from './catalog';
import { LabSonifier } from './labAudio';
import { LabCanvas } from './LabCanvas';
import { getLabQuiz } from './labPathways';
import {
  addLabTrial,
  clearLabTrials,
  completeMission,
  deleteCustomPreset,
  extractFirstNumber,
  markQuizPassed,
  recordLabVisit,
  saveCustomPreset,
  toggleFavoriteLab,
  useLabProgress,
} from './labProgress';
import { LabSweepPanel } from './LabSweepPanel';
import { LabTelemetryPanel, type TelemetryPoint } from './LabTelemetryPanel';
import {
  LabDefinition,
  LabParamValues,
  LabReadout,
  LabSubjectMeta,
} from './types';

interface LabWorkbenchProps {
  lab: LabDefinition;
  subject: LabSubjectMeta;
  subjectLabs: LabDefinition[];
  onBack: () => void;
  onSelectLab: (labId: string) => void;
}

type InsightTab = 'formula' | 'realworld' | 'try' | 'mission' | 'quiz';

export const LabWorkbench: React.FC<LabWorkbenchProps> = ({
  lab,
  subject,
  subjectLabs,
  onBack,
  onSelectLab,
}) => {
  const progress = useLabProgress();
  const isFavorite = progress.favoriteIds.includes(lab.id);
  const completedMissions = progress.completedMissions[lab.id] ?? [];
  const trials = progress.trials[lab.id] ?? [];
  const customPresets = progress.customPresets[lab.id] ?? [];
  const quizPassed = progress.quizPassedIds.includes(lab.id);

  const [params, setParams] = useState<LabParamValues>(() => getDefaultParams(lab));
  const [compareMode, setCompareMode] = useState(false);
  const [comparePresetId, setComparePresetId] = useState<string>('');
  const [compareParams, setCompareParams] = useState<LabParamValues>(() => getDefaultParams(lab));
  const [compareReadouts, setCompareReadouts] = useState<LabReadout[]>([]);

  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [resetSignal, setResetSignal] = useState(0);
  const [stepSignal, setStepSignal] = useState(0);
  const [readouts, setReadouts] = useState<LabReadout[]>([]);
  const [telemetryOpen, setTelemetryOpen] = useState(false);
  const [sweepOpen, setSweepOpen] = useState(false);
  const [audioOn, setAudioOn] = useState(false);
  const [telemetryHistory, setTelemetryHistory] = useState<TelemetryPoint[]>([]);
  const [fullscreen, setFullscreen] = useState(false);
  const [snapshotMsg, setSnapshotMsg] = useState('');
  const [copiedCfg, setCopiedCfg] = useState(false);

  const [savingPreset, setSavingPreset] = useState(false);
  const [presetDraftName, setPresetDraftName] = useState('');

  const [insightTab, setInsightTab] = useState<InsightTab>('formula');
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [dockOpen, setDockOpen] = useState(true);

  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sampleTickRef = useRef(0);
  const sonifierRef = useRef<LabSonifier | null>(null);

  const quiz = useMemo(() => getLabQuiz(lab), [lab]);
  const hasRangeParam = useMemo(() => lab.params.some((p) => p.type === 'range'), [lab.params]);

  // Clean up Web Audio sonifier on unmount
  useEffect(() => {
    return () => {
      sonifierRef.current?.dispose();
      sonifierRef.current = null;
    };
  }, []);

  // Sync defaults & record visit on lab change
  useEffect(() => {
    const defaults = getDefaultParams(lab);
    setParams(defaults);
    const secondPreset = lab.presets[1] ?? lab.presets[0];
    setComparePresetId(secondPreset?.id ?? '');
    setCompareParams(secondPreset ? { ...defaults, ...secondPreset.values } : defaults);
    setCompareReadouts([]);
    setPlaying(true);
    setSpeed(1);
    setResetSignal((n) => n + 1);
    setReadouts([]);
    setTelemetryHistory([]);
    setQuizChoice(null);
    setSavingPreset(false);
    setPresetDraftName('');
    sampleTickRef.current = 0;
    recordLabVisit(lab.id);
  }, [lab]);

  // Sync audio state with play/pause
  useEffect(() => {
    if (audioOn) {
      sonifierRef.current?.updateFromReadouts(readouts, playing);
    } else {
      sonifierRef.current?.stop();
    }
  }, [audioOn, playing, readouts]);

  const currentIndex = subjectLabs.findIndex((item) => item.id === lab.id);
  const prevLab = currentIndex > 0 ? subjectLabs[currentIndex - 1] : null;
  const nextLab =
    currentIndex >= 0 && currentIndex < subjectLabs.length - 1
      ? subjectLabs[currentIndex + 1]
      : null;

  const handleReadouts = useCallback((next: LabReadout[]) => {
    setReadouts(next);
    sampleTickRef.current += 1;
    if (sampleTickRef.current % 2 === 0) {
      const numericMap: Record<string, number> = {};
      for (const r of next) {
        const val = extractFirstNumber(r.value);
        if (val !== null) numericMap[r.label] = val;
      }
      if (Object.keys(numericMap).length > 0) {
        setTelemetryHistory((old) => [
          ...old.slice(-65),
          { t: sampleTickRef.current, values: numericMap },
        ]);
      }
    }
  }, []);

  const updateParam = useCallback(
    (key: string, value: number | string | boolean) => {
      setParams((prev) => ({ ...prev, [key]: value }));
      completeMission(lab.id, 'tune');
    },
    [lab.id]
  );

  const handleReset = useCallback(() => {
    setParams(getDefaultParams(lab));
    setSpeed(1);
    setPlaying(true);
    setResetSignal((n) => n + 1);
    setTelemetryHistory([]);
  }, [lab]);

  const handleApplyPreset = (values: LabParamValues) => {
    setParams((prev) => ({ ...prev, ...values }));
    setResetSignal((n) => n + 1);
    completeMission(lab.id, 'preset');
  };

  const handleToggleAudio = () => {
    if (!audioOn) {
      if (!sonifierRef.current) {
        sonifierRef.current = new LabSonifier();
      }
      const started = sonifierRef.current.start();
      if (started) setAudioOn(true);
    } else {
      sonifierRef.current?.stop();
      setAudioOn(false);
    }
  };

  const handleSaveCustomPreset = (e: React.FormEvent) => {
    e.preventDefault();
    const label = presetDraftName.trim() || `Cấu hình #${customPresets.length + 1}`;
    saveCustomPreset(lab.id, label, params);
    setSavingPreset(false);
    setPresetDraftName('');
    completeMission(lab.id, 'preset');
  };

  const handleCopyConfig = () => {
    const paramSummary = lab.params
      .map((p) => {
        const v = params[p.key] ?? p.defaultValue;
        const unit = p.type === 'range' && p.unit ? ` ${p.unit}` : '';
        return `${p.label}: ${typeof v === 'boolean' ? (v ? 'Bật' : 'Tắt') : `${v}${unit}`}`;
      })
      .join(' | ');
    const readoutSummary = readouts
      .map((r) => `${r.label}: ${r.value}${r.unit ? ` ${r.unit}` : ''}`)
      .join(' | ');
    const text = `[RePlan Lab] ${lab.title} (${lab.formula})\nThông số: ${paramSummary}\nKết quả: ${readoutSummary}`;
    void navigator.clipboard.writeText(text).then(() => {
      setCopiedCfg(true);
      window.setTimeout(() => setCopiedCfg(false), 1800);
    });
  };

  const handleSnapshot = () => {
    const canvas = mainCanvasRef.current;
    if (!canvas) return;
    try {
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `${lab.id}.png`;
      a.click();
      setSnapshotMsg('Đã lưu PNG!');
      completeMission(lab.id, 'measure');
      window.setTimeout(() => setSnapshotMsg(''), 1800);
    } catch {
      setSnapshotMsg('Không chụp được ảnh.');
    }
  };

  const handleRecordTrial = () => {
    const formattedParams: Record<string, string> = {};
    for (const p of lab.params) {
      const v = params[p.key] ?? p.defaultValue;
      formattedParams[p.label] =
        typeof v === 'boolean'
          ? v ? 'Bật' : 'Tắt'
          : typeof v === 'number'
          ? `${v}${p.type === 'range' && p.unit ? ' ' + p.unit : ''}`
          : String(v);
    }
    addLabTrial(lab.id, {
      id: crypto.randomUUID(),
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour12: false }),
      label: `Mẫu #${trials.length + 1}`,
      params: formattedParams,
      readouts: readouts.map((r) => ({
        label: r.label,
        value: `${r.value}${r.unit ? ' ' + r.unit : ''}`,
      })),
    });
    completeMission(lab.id, 'measure');
  };

  const handleAnswerQuiz = (idx: number) => {
    setQuizChoice(idx);
    if (idx === quiz.correctIndex) {
      markQuizPassed(lab.id);
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === 'ArrowRight' && !playing) {
        e.preventDefault();
        setStepSignal((n) => n + 1);
      } else if (e.key === 'r' || e.key === 'R') {
        handleReset();
      } else if (e.key === 'b' || e.key === 'B') {
        setDockOpen((v) => !v);
      } else if (e.key === 'q' || e.key === 'Q') {
        if (hasRangeParam) {
          setSweepOpen((v) => {
            const next = !v;
            if (next) completeMission(lab.id, 'measure');
            return next;
          });
        }
      } else if (e.key === 'c' || e.key === 'C') {
        setCompareMode((v) => {
          const next = !v;
          if (next) completeMission(lab.id, 'measure');
          return next;
        });
      } else if (e.key === '[' && prevLab) {
        onSelectLab(prevLab.id);
      } else if (e.key === ']' && nextLab) {
        onSelectLab(nextLab.id);
      } else if (e.key === 'Escape' && fullscreen) {
        setFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreen, handleReset, hasRangeParam, lab.id, nextLab, onSelectLab, playing, prevLab]);

  const missions = useMemo(
    () => [
      {
        key: 'preset',
        label: 'Chạy kịch bản mẫu hoặc tự lưu cấu hình riêng',
        done: completedMissions.includes('preset'),
      },
      {
        key: 'tune',
        label: 'Tự điều chỉnh thanh thông số tương tác',
        done: completedMissions.includes('tune'),
      },
      {
        key: 'measure',
        label: 'Ghi mẫu đo, Quét X→Y, chụp PNG hoặc bật So sánh A/B',
        done: completedMissions.includes('measure'),
      },
      {
        key: 'quiz',
        label: 'Trả lời đúng câu kiểm tra nhanh (Tab Quiz · +20 XP)',
        done: quizPassed,
      },
    ],
    [completedMissions, quizPassed]
  );

  const stageSection = (
    <section
      className={fullscreen ? 'sl-stage-fullscreen' : 'sl-stage-card'}
      aria-label="Sân khấu mô phỏng"
    >
      <div className="sl-stage-bar">
        <div className="sl-transport">
          <button
            type="button"
            data-variant="primary"
            onClick={() => setPlaying((p) => !p)}
            className="replan-button focus-ring"
            title="Phím Space"
          >
            {playing ? (
              <>
                <Pause size={14} aria-hidden="true" />
                <span>Tạm dừng</span>
              </>
            ) : (
              <>
                <Play size={14} aria-hidden="true" />
                <span>Chạy</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={playing}
            onClick={() => setStepSignal((n) => n + 1)}
            aria-label="Tua từng khung (+1)"
            title="Tua +1 khung khi đang tạm dừng (Phím →)"
            className="replan-button focus-ring disabled:opacity-45"
          >
            <SkipForward size={14} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleReset}
            aria-label="Đặt lại thí nghiệm"
            title="Đặt lại (Phím R)"
            className="replan-button focus-ring"
          >
            <RotateCcw size={14} aria-hidden="true" />
          </button>

          <div className="sl-speed-group" role="group" aria-label="Tốc độ">
            {[0.25, 0.5, 1, 2].map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={speed === s}
                onClick={() => setSpeed(s)}
                className="sl-speed-btn focus-ring"
              >
                {s}×
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={compareMode}
            onClick={() => {
              const next = !compareMode;
              setCompareMode(next);
              if (next) completeMission(lab.id, 'measure');
            }}
            className="replan-button focus-ring"
            data-size="sm"
            title="Chạy song song 2 bộ thông số A vs B (Phím C)"
          >
            <Columns2 size={14} aria-hidden="true" />
            <span>A/B</span>
          </button>

          {hasRangeParam && (
            <button
              type="button"
              aria-pressed={sweepOpen}
              onClick={() => {
                const next = !sweepOpen;
                setSweepOpen(next);
                if (next) completeMission(lab.id, 'measure');
              }}
              className="replan-button focus-ring"
              data-size="sm"
              title="Tự động quét thông số X → vẽ đồ thị đáp ứng Y (Phím Q)"
            >
              <TrendingUp size={14} aria-hidden="true" />
              <span>Quét X→Y</span>
            </button>
          )}

          <button
            type="button"
            aria-pressed={telemetryOpen}
            onClick={() => setTelemetryOpen((v) => !v)}
            className="replan-button focus-ring"
            data-size="sm"
            title="Mở biểu đồ thời gian thực và bảng ghi mẫu đo"
          >
            <Activity size={14} aria-hidden="true" />
            <span>Đồ thị</span>
          </button>

          <button
            type="button"
            aria-pressed={audioOn}
            onClick={handleToggleAudio}
            className="replan-button focus-ring"
            data-size="sm"
            aria-label={audioOn ? 'Tắt âm thanh mô phỏng' : 'Bật âm thanh mô phỏng'}
            title={audioOn ? 'Tắt âm thanh hóa số liệu' : 'Nghe biến thiên số liệu bằng âm sắc dịu'}
          >
            {audioOn ? <Volume2 size={14} aria-hidden="true" /> : <VolumeX size={14} aria-hidden="true" />}
          </button>

          <button
            type="button"
            onClick={handleSnapshot}
            className="replan-button focus-ring"
            data-size="sm"
            title="Tải ảnh PNG của khung mô phỏng"
          >
            <Camera size={14} aria-hidden="true" />
            <span>{snapshotMsg || 'PNG'}</span>
          </button>

          <button
            type="button"
            aria-pressed={fullscreen}
            onClick={() => setFullscreen((v) => !v)}
            className="replan-button focus-ring"
            data-size="sm"
            aria-label={fullscreen ? 'Thoát toàn màn hình' : 'Mở rộng toàn màn hình'}
            title={fullscreen ? 'Thu nhỏ (Esc)' : 'Toàn màn hình'}
          >
            {fullscreen ? <Minimize2 size={14} aria-hidden="true" /> : <Maximize2 size={14} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div className="sl-stage-bar" style={{ paddingBlock: '0.4rem' }}>
        <div className="sl-presets" aria-label="Kịch bản mẫu và cấu hình đã lưu">
          {lab.presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleApplyPreset(preset.values)}
              className="sl-preset-btn focus-ring"
            >
              {preset.label}
            </button>
          ))}

          {customPresets.map((cp) => (
            <div key={cp.id} className="sl-custom-preset">
              <button
                type="button"
                onClick={() => handleApplyPreset(cp.values)}
                className="sl-custom-preset-apply focus-ring"
                title={`Áp dụng cấu hình riêng lưu lúc ${cp.createdAt}`}
              >
                ★ {cp.label}
              </button>
              <button
                type="button"
                aria-label={`Xóa cấu hình ${cp.label}`}
                onClick={() => deleteCustomPreset(lab.id, cp.id)}
                className="sl-custom-preset-del focus-ring"
              >
                <X size={11} aria-hidden="true" />
              </button>
            </div>
          ))}

          {savingPreset ? (
            <form onSubmit={handleSaveCustomPreset} className="sl-preset-save-form">
              <input
                type="text"
                value={presetDraftName}
                onChange={(e) => setPresetDraftName(e.target.value)}
                placeholder="Tên cấu hình…"
                maxLength={28}
                autoFocus
                aria-label="Tên cấu hình riêng"
                className="sl-preset-save-input focus-ring"
              />
              <button type="submit" className="sl-preset-btn focus-ring" title="Lưu cấu hình">
                <Check size={12} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSavingPreset(false);
                  setPresetDraftName('');
                }}
                className="sl-preset-btn focus-ring"
                aria-label="Hủy lưu"
              >
                <X size={12} aria-hidden="true" />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setSavingPreset(true)}
              className="sl-preset-btn focus-ring inline-flex items-center gap-1"
              title="Lưu trạng thái thanh trượt hiện tại thành cấu hình riêng"
            >
              <BookmarkPlus size={12} aria-hidden="true" />
              <span>Lưu riêng</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleCopyConfig}
          className="sl-preset-btn focus-ring inline-flex items-center gap-1"
          title="Sao chép thông số & kết quả đo hiện tại"
        >
          <Copy size={11} aria-hidden="true" />
          <span>{copiedCfg ? 'Đã chép' : 'Chép số liệu'}</span>
        </button>
      </div>

      {compareMode ? (
        <div className="sl-compare-grid" aria-label="Chế độ so sánh A/B trực tiếp">
          <div className="sl-compare-pane">
            <div className="sl-compare-bar">
              <strong style={{ color: 'var(--sl-accent)' }}>Cấu hình A (Đang chỉnh)</strong>
              <span className="text-secondary">Đồng bộ trực tiếp</span>
            </div>
            <LabCanvas
              lab={lab}
              accentLight={subject.accentLight}
              accentDark={subject.accentDark}
              params={params}
              playing={playing}
              speed={speed}
              resetSignal={resetSignal}
              stepSignal={stepSignal}
              compact
              onReadouts={handleReadouts}
              onCanvasReady={(c) => { mainCanvasRef.current = c; }}
            />
            {readouts.length > 0 && (
              <div className="sl-readouts">
                {readouts.map((r) => (
                  <div key={r.label} className="sl-readout-item">
                    <div className="sl-readout-label">{r.label}</div>
                    <div className="sl-readout-val" data-tone={r.tone || 'neutral'}>
                      {r.value}{r.unit ? ` ${r.unit}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="sl-compare-pane">
            <div className="sl-compare-bar">
              <strong className="text-ink">Cấu hình B (Đối chứng)</strong>
              <div className="flex items-center gap-1.5">
                {lab.presets.length > 0 && (
                  <select
                    aria-label="Chọn kịch bản đối chứng B"
                    className="replan-field"
                    style={{ minHeight: '28px', padding: '0.1rem 0.45rem', fontSize: '0.74rem', width: 'auto' }}
                    value={comparePresetId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setComparePresetId(nextId);
                      const found = lab.presets.find((p) => p.id === nextId);
                      if (found) {
                        setCompareParams({ ...getDefaultParams(lab), ...found.values });
                        setResetSignal((n) => n + 1);
                      }
                    }}
                  >
                    {lab.presets.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  className="sl-preset-btn focus-ring"
                  onClick={() => {
                    setCompareParams({ ...params });
                    setResetSignal((n) => n + 1);
                  }}
                >
                  Chép A → B
                </button>
              </div>
            </div>
            <LabCanvas
              lab={lab}
              accentLight={subject.accentLight}
              accentDark={subject.accentDark}
              params={compareParams}
              playing={playing}
              speed={speed}
              resetSignal={resetSignal}
              stepSignal={stepSignal}
              compact
              onReadouts={setCompareReadouts}
            />
            {compareReadouts.length > 0 && (
              <div className="sl-readouts">
                {compareReadouts.map((r) => (
                  <div key={r.label} className="sl-readout-item">
                    <div className="sl-readout-label">{r.label}</div>
                    <div className="sl-readout-val" data-tone={r.tone || 'neutral'}>
                      {r.value}{r.unit ? ` ${r.unit}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          <LabCanvas
            lab={lab}
            accentLight={subject.accentLight}
            accentDark={subject.accentDark}
            params={params}
            playing={playing}
            speed={speed}
            resetSignal={resetSignal}
            stepSignal={stepSignal}
            onReadouts={handleReadouts}
            onCanvasReady={(c) => { mainCanvasRef.current = c; }}
          />
          {readouts.length > 0 && (
            <div className="sl-readouts" aria-label="Thông số trực tiếp">
              {readouts.map((r) => (
                <div key={r.label} className="sl-readout-item">
                  <div className="sl-readout-label">{r.label}</div>
                  <div className="sl-readout-val" data-tone={r.tone || 'neutral'}>
                    {r.value}
                    {r.unit ? ` ${r.unit}` : ''}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );

  return (
    <div className="sl-stack animate-fade-in" data-subject={subject.id}>
      <div className="sl-wb-head">
        <div className="sl-wb-title">
          <button
            type="button"
            onClick={onBack}
            className="replan-button focus-ring"
            style={{ minHeight: '36px', paddingBlock: '0.25rem' }}
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>{subject.name}</span>
          </button>
          <span className="sl-symbol-chip">#{String(lab.index).padStart(2, '0')}</span>
          <h1>{lab.title}</h1>
          <button
            type="button"
            aria-pressed={isFavorite}
            aria-label={isFavorite ? 'Bỏ yêu thích' : 'Lưu vào yêu thích'}
            title={isFavorite ? 'Đã lưu yêu thích' : 'Yêu thích'}
            onClick={() => toggleFavoriteLab(lab.id)}
            className="replan-button focus-ring"
            data-size="sm"
            style={isFavorite ? { color: '#D97706', borderColor: '#D97706' } : undefined}
          >
            <Star size={14} fill={isFavorite ? 'currentColor' : 'none'} aria-hidden="true" />
          </button>
          <HelpTip
            title={lab.concept}
            text={lab.realWorld}
            items={[
              `Công thức: ${lab.formula}`,
              'Phím tắt: Space (Chạy/Dừng) · → (+1 khung) · R (Đặt lại) · C (So sánh A/B) · Q (Quét X→Y) · B (Ẩn/Hiện bảng) · [/] (Chuyển bài)',
            ]}
            align="left"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            aria-expanded={dockOpen}
            className="replan-button focus-ring"
            data-size="sm"
            title={dockOpen ? 'Ẩn bảng thông số (Phím B)' : 'Hiện bảng thông số (Phím B)'}
          >
            {dockOpen ? <PanelRightClose size={15} aria-hidden="true" /> : <PanelRightOpen size={15} aria-hidden="true" />}
            <span>{dockOpen ? 'Ẩn bảng' : 'Hiện bảng'}</span>
          </button>
          <div className="sl-jump-strip" aria-label={`Chuyển nhanh trong ${subjectLabs.length} bài`}>
            <button
              type="button"
              disabled={!prevLab}
              onClick={() => prevLab && onSelectLab(prevLab.id)}
              className="sl-jump-num focus-ring disabled:opacity-40"
              aria-label={prevLab ? `Bài trước: ${prevLab.title}` : 'Không có bài trước'}
            >
              <ChevronLeft size={14} className="mx-auto" aria-hidden="true" />
            </button>
            {subjectLabs.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectLab(item.id)}
                aria-current={item.id === lab.id ? 'true' : undefined}
                title={item.title}
                aria-label={`#${item.index}: ${item.title}`}
                className="sl-jump-num focus-ring"
              >
                {String(item.index).padStart(2, '0')}
              </button>
            ))}
            <button
              type="button"
              disabled={!nextLab}
              onClick={() => nextLab && onSelectLab(nextLab.id)}
              className="sl-jump-num focus-ring disabled:opacity-40"
              aria-label={nextLab ? `Bài tiếp: ${nextLab.title}` : 'Không có bài tiếp'}
            >
              <ChevronRight size={14} className="mx-auto" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div className="sl-wb-grid" data-dock-hidden={!dockOpen || compareMode}>
        <div className="sl-stack">
          {stageSection}

          {sweepOpen && (
            <LabSweepPanel
              lab={lab}
              subject={subject}
              params={params}
              onApplyParamValue={(key, val) => updateParam(key, val)}
            />
          )}

          {telemetryOpen && (
            <LabTelemetryPanel
              lab={lab}
              readouts={readouts}
              history={telemetryHistory}
              trials={trials}
              onRecordTrial={handleRecordTrial}
              onClearTrials={() => clearLabTrials(lab.id)}
            />
          )}
        </div>

        {dockOpen && (
          <aside className="sl-side-col" aria-label="Điều khiển và tóm tắt">
            <section className="sl-card">
              <h3 className="sl-card-head">
                <SlidersHorizontal size={15} aria-hidden="true" style={{ color: 'var(--sl-accent)' }} />
                <span>Thông số tương tác {compareMode ? '(Cấu hình A)' : ''}</span>
              </h3>
              <div className="sl-param-list">
                {lab.params.map((param) => {
                  const cur = params[param.key] ?? param.defaultValue;
                  if (param.type === 'range') {
                    const val = typeof cur === 'number' ? cur : param.defaultValue;
                    const dec = param.step < 0.05 ? 2 : param.step < 1 ? 1 : 0;
                    return (
                      <div key={param.key}>
                        <div className="sl-param-head">
                          <label htmlFor={`param-${param.key}`}>{param.label}</label>
                          <span className="sl-param-val">
                            {val.toFixed(dec)}
                            {param.unit ? ` ${param.unit}` : ''}
                          </span>
                        </div>
                        <input
                          id={`param-${param.key}`}
                          type="range"
                          className="sl-range"
                          min={param.min}
                          max={param.max}
                          step={param.step}
                          value={val}
                          onChange={(e) => updateParam(param.key, Number(e.target.value))}
                        />
                      </div>
                    );
                  }
                  if (param.type === 'select') {
                    const val = typeof cur === 'string' ? cur : param.defaultValue;
                    return (
                      <div key={param.key}>
                        <div className="sl-param-head">
                          <label htmlFor={`param-${param.key}`}>{param.label}</label>
                        </div>
                        <select
                          id={`param-${param.key}`}
                          className="replan-field focus-ring"
                          style={{ minHeight: '38px', fontSize: '0.85rem' }}
                          value={val}
                          onChange={(e) => updateParam(param.key, e.target.value)}
                        >
                          {param.options.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  }
                  const checked = typeof cur === 'boolean' ? cur : param.defaultValue;
                  return (
                    <div key={param.key} className="sl-toggle-row">
                      <span>{param.label}</span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={checked}
                        aria-label={param.label}
                        onClick={() => updateParam(param.key, !checked)}
                        className="sl-toggle-switch focus-ring"
                      >
                        <span className="sl-toggle-knob" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="sl-card" aria-label="Giải thích, Nhiệm vụ và Kiểm tra nhanh">
              <div className="sl-insight-tabs" role="tablist" aria-label="Chế độ xem nhanh">
                <button
                  type="button"
                  role="tab"
                  aria-selected={insightTab === 'formula'}
                  onClick={() => setInsightTab('formula')}
                  className="sl-insight-tab focus-ring"
                >
                  <Sigma size={11} aria-hidden="true" />
                  <span>Công thức</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={insightTab === 'realworld'}
                  onClick={() => setInsightTab('realworld')}
                  className="sl-insight-tab focus-ring"
                >
                  <Globe size={11} aria-hidden="true" />
                  <span>Thực tế</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={insightTab === 'try'}
                  onClick={() => setInsightTab('try')}
                  className="sl-insight-tab focus-ring"
                >
                  <Lightbulb size={11} aria-hidden="true" />
                  <span>Thử</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={insightTab === 'mission'}
                  onClick={() => setInsightTab('mission')}
                  className="sl-insight-tab focus-ring"
                >
                  <Target size={11} aria-hidden="true" />
                  <span>Mục tiêu</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={insightTab === 'quiz'}
                  onClick={() => setInsightTab('quiz')}
                  className="sl-insight-tab focus-ring"
                >
                  {quizPassed ? (
                    <CheckCircle2 size={11} className="text-success" aria-hidden="true" />
                  ) : (
                    <HelpCircle size={11} aria-hidden="true" />
                  )}
                  <span>Quiz</span>
                </button>
              </div>

              {insightTab === 'formula' && (
                <div>
                  <div className="sl-formula-box">{lab.formula}</div>
                  <p className="sl-compact-note">{lab.summary}</p>
                </div>
              )}

              {insightTab === 'realworld' && (
                <div className="flex items-start gap-2">
                  <FlaskConical size={16} aria-hidden="true" className="mt-0.5 shrink-0" style={{ color: 'var(--sl-accent)' }} />
                  <p className="text-xs leading-relaxed text-secondary sm:text-sm">{lab.realWorld}</p>
                </div>
              )}

              {insightTab === 'try' && (
                <ul className="sl-try-list">
                  {lab.tryPrompts.map((prompt, idx) => (
                    <li key={idx} className="sl-try-item">
                      <span className="sl-try-bullet">{idx + 1}</span>
                      <span>{prompt}</span>
                    </li>
                  ))}
                </ul>
              )}

              {insightTab === 'mission' && (
                <div className="sl-mission-list">
                  {missions.map((m) => (
                    <div key={m.key} className="sl-mission-item" data-done={m.done ? 'true' : undefined}>
                      {m.done ? (
                        <CheckCircle2 size={15} className="shrink-0 text-success" aria-hidden="true" />
                      ) : (
                        <Circle size={15} className="shrink-0 text-secondary" aria-hidden="true" />
                      )}
                      <span>{m.label}</span>
                    </div>
                  ))}
                </div>
              )}

              {insightTab === 'quiz' && (
                <div className="sl-quiz-box">
                  <p className="sl-quiz-prompt">{quiz.prompt}</p>
                  {quiz.options.map((opt, idx) => {
                    const isPicked = quizChoice === idx;
                    const isRight = idx === quiz.correctIndex;
                    const state =
                      quizChoice === null
                        ? undefined
                        : isRight
                        ? 'correct'
                        : isPicked
                        ? 'wrong'
                        : undefined;
                    return (
                      <button
                        key={idx}
                        type="button"
                        data-state={state}
                        onClick={() => handleAnswerQuiz(idx)}
                        className="sl-quiz-opt focus-ring"
                      >
                        <span className="sl-try-bullet">{String.fromCharCode(65 + idx)}</span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}

                  {quizChoice !== null && (
                    <div
                      className="sl-quiz-feedback"
                      data-ok={quizChoice === quiz.correctIndex ? 'true' : undefined}
                    >
                      <strong>
                        {quizChoice === quiz.correctIndex ? '✓ Chính xác (+20 XP)! ' : '✕ Chưa đúng. '}
                      </strong>
                      {quiz.explanation}
                    </div>
                  )}
                </div>
              )}
            </section>
          </aside>
        )}
      </div>
    </div>
  );
};
