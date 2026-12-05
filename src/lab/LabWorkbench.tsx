import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  Globe,
  Lightbulb,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  RotateCcw,
  Sigma,
  SlidersHorizontal,
} from 'lucide-react';
import { HelpTip } from '../components/ui/UiPrimitives';
import { getDefaultParams } from './catalog';
import { LabCanvas } from './LabCanvas';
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

type InsightTab = 'formula' | 'realworld' | 'try';

export const LabWorkbench: React.FC<LabWorkbenchProps> = ({
  lab,
  subject,
  subjectLabs,
  onBack,
  onSelectLab,
}) => {
  const [params, setParams] = useState<LabParamValues>(() => getDefaultParams(lab));
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [resetSignal, setResetSignal] = useState(0);
  const [readouts, setReadouts] = useState<LabReadout[]>([]);
  const [insightTab, setInsightTab] = useState<InsightTab>('formula');
  const [dockOpen, setDockOpen] = useState(true);

  useEffect(() => {
    setParams(getDefaultParams(lab));
    setPlaying(true);
    setSpeed(1);
    setResetSignal((n) => n + 1);
    setReadouts([]);
  }, [lab]);

  const currentIndex = subjectLabs.findIndex((item) => item.id === lab.id);
  const prevLab = currentIndex > 0 ? subjectLabs[currentIndex - 1] : null;
  const nextLab =
    currentIndex >= 0 && currentIndex < subjectLabs.length - 1
      ? subjectLabs[currentIndex + 1]
      : null;

  const updateParam = (key: string, value: number | string | boolean) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  const handleReset = () => {
    setParams(getDefaultParams(lab));
    setSpeed(1);
    setPlaying(true);
    setResetSignal((n) => n + 1);
  };

  const handleApplyPreset = (values: LabParamValues) => {
    setParams((prev) => ({ ...prev, ...values }));
    setResetSignal((n) => n + 1);
  };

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
          <HelpTip
            title={lab.concept}
            text={lab.realWorld}
            items={[`Công thức: ${lab.formula}`, ...lab.tryPrompts]}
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
            title={dockOpen ? 'Ẩn bảng thông số để mở rộng hình vẽ' : 'Hiện bảng thông số'}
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

      <div className="sl-wb-grid" data-dock-hidden={!dockOpen}>
        <section className="sl-stage-card" aria-label="Sân khấu mô phỏng">
          <div className="sl-stage-bar">
            <div className="sl-transport">
              <button
                type="button"
                data-variant="primary"
                onClick={() => setPlaying((p) => !p)}
                className="replan-button focus-ring"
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
                onClick={handleReset}
                aria-label="Đặt lại thí nghiệm"
                title="Đặt lại"
                className="replan-button focus-ring"
              >
                <RotateCcw size={14} aria-hidden="true" />
              </button>
              <div className="sl-speed-group" role="group" aria-label="Tốc độ">
                {[0.5, 1, 2].map((s) => (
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

            {lab.presets.length > 0 && (
              <div className="sl-presets" aria-label="Kịch bản mẫu">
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
              </div>
            )}
          </div>

          <LabCanvas
            lab={lab}
            accentLight={subject.accentLight}
            accentDark={subject.accentDark}
            params={params}
            playing={playing}
            speed={speed}
            resetSignal={resetSignal}
            onReadouts={setReadouts}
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
        </section>

        {dockOpen && <aside className="sl-side-col" aria-label="Điều khiển và tóm tắt">
          <section className="sl-card">
            <h3 className="sl-card-head">
              <SlidersHorizontal size={15} aria-hidden="true" style={{ color: 'var(--sl-accent)' }} />
              <span>Thông số tương tác</span>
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

          <section className="sl-card" aria-label="Giải thích nhanh">
            <div className="sl-insight-tabs" role="tablist" aria-label="Chế độ xem nhanh">
              <button
                type="button"
                role="tab"
                aria-selected={insightTab === 'formula'}
                onClick={() => setInsightTab('formula')}
                className="sl-insight-tab focus-ring"
              >
                <Sigma size={13} aria-hidden="true" />
                <span>Công thức</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={insightTab === 'realworld'}
                onClick={() => setInsightTab('realworld')}
                className="sl-insight-tab focus-ring"
              >
                <Globe size={13} aria-hidden="true" />
                <span>Thực tế</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={insightTab === 'try'}
                onClick={() => setInsightTab('try')}
                className="sl-insight-tab focus-ring"
              >
                <Lightbulb size={13} aria-hidden="true" />
                <span>Thử ngay</span>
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
          </section>
        </aside>}
      </div>
    </div>
  );
};
