import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Atom,
  Award,
  Brain,
  Check,
  ChevronRight,
  Clock,
  Cog,
  Compass,
  Cpu,
  Dna,
  FlaskConical,
  Map as MapIcon,
  Microscope,
  Orbit,
  Play,
  Search,
  Shuffle,
  Sigma,
  Sparkles,
  Star,
  TrendingUp,
  X,
} from 'lucide-react';
import { HelpTip } from '../components/ui/UiPrimitives';
import { ALL_LABS, getLabById, LAB_SUBJECTS, LABS_BY_SUBJECT } from './catalog';
import { LAB_PATHWAYS } from './labPathways';
import { computeLabXp, toggleFavoriteLab, useLabProgress } from './labProgress';
import { LabThumbnail } from './LabThumbnail';
import { LabWorkbench } from './LabWorkbench';
import { SubjectHeroArt } from './SubjectHeroArt';
import { LabDefinition, LabDomainId, LabSubjectId } from './types';
import './scienceLab.css';

const SUBJECT_ICONS: Record<
  LabSubjectId,
  React.ComponentType<{ size?: number; 'aria-hidden'?: boolean }>
> = {
  calculus: Sigma,
  physics: Atom,
  chemistry: FlaskConical,
  biology: Dna,
  probgeo: Compass,
  astro: Orbit,
  cs: Cpu,
  engineering: Cog,
  quantum: Sparkles,
  finance: TrendingUp,
  ai: Brain,
  biomed: Microscope,
};

const DOMAIN_FILTERS: Array<{ id: LabDomainId; label: string }> = [
  { id: 'all', label: 'Tất cả (12)' },
  { id: 'math', label: 'Toán & Dữ liệu' },
  { id: 'physics', label: 'Vật lý & Vũ trụ' },
  { id: 'bio', label: 'Hóa, Sinh & Y sinh' },
  { id: 'tech', label: 'AI, Tin học & Kỹ thuật' },
];

function isDarkSpaceCard(lab: LabDefinition): boolean {
  return (lab.subject === 'astro' && lab.id !== 'as-coriolis') || lab.subject === 'quantum';
}

export const ScienceLabView: React.FC = () => {
  const progress = useLabProgress();
  const xpInfo = useMemo(() => computeLabXp(progress), [progress]);

  const [selectedSubject, setSelectedSubject] = useState<LabSubjectId | null>(null);
  const [selectedLabId, setSelectedLabId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('Tất cả');
  const [domainFilter, setDomainFilter] = useState<LabDomainId>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [pathwaysOpen, setPathwaysOpen] = useState(false);
  const [selectedPathwayId, setSelectedPathwayId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const activeLab = selectedLabId ? getLabById(selectedLabId) : undefined;
  const activeSubjectId = activeLab ? activeLab.subject : selectedSubject;
  const activeSubject = LAB_SUBJECTS.find((s) => s.id === activeSubjectId) ?? null;
  const activePathway = LAB_PATHWAYS.find((p) => p.id === selectedPathwayId) ?? null;

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!trimmedQuery && !favoritesOnly) return [];
    return ALL_LABS.filter((lab) => {
      if (favoritesOnly && !progress.favoriteIds.includes(lab.id)) return false;
      if (!trimmedQuery) return true;
      return (
        lab.title.toLowerCase().includes(trimmedQuery) ||
        lab.concept.toLowerCase().includes(trimmedQuery) ||
        lab.cue.toLowerCase().includes(trimmedQuery) ||
        lab.category.toLowerCase().includes(trimmedQuery) ||
        lab.formula.toLowerCase().includes(trimmedQuery)
      );
    });
  }, [favoritesOnly, progress.favoriteIds, trimmedQuery]);

  const pathwayLabs = useMemo(() => {
    if (!activePathway) return [];
    return activePathway.labIds
      .map((id) => getLabById(id))
      .filter((lab): lab is LabDefinition => Boolean(lab));
  }, [activePathway]);

  const filteredSubjects = useMemo(() => {
    if (domainFilter === 'all') return LAB_SUBJECTS;
    return LAB_SUBJECTS.filter((s) => s.domain === domainFilter);
  }, [domainFilter]);

  const recentLabs = useMemo(
    () =>
      progress.recentIds
        .map((id) => getLabById(id))
        .filter((lab): lab is LabDefinition => Boolean(lab))
        .slice(0, 4),
    [progress.recentIds]
  );

  const subjectLabs = useMemo(() => {
    if (!activeSubjectId) return [];
    return LABS_BY_SUBJECT[activeSubjectId];
  }, [activeSubjectId]);

  const subjectCategories = useMemo(() => {
    const unique = Array.from(new Set(subjectLabs.map((l) => l.category)));
    return ['Tất cả', ...unique];
  }, [subjectLabs]);

  const filteredSubjectLabs = useMemo(() => {
    if (categoryFilter === 'Tất cả') return subjectLabs;
    return subjectLabs.filter((l) => l.category === categoryFilter);
  }, [subjectLabs, categoryFilter]);

  const openSubject = (subjectId: LabSubjectId) => {
    setSelectedSubject(subjectId);
    setSelectedLabId(null);
    setCategoryFilter('Tất cả');
    setFavoritesOnly(false);
    setSelectedPathwayId(null);
    setSearchQuery('');
  };

  const openLab = (labId: string) => {
    const lab = getLabById(labId);
    if (!lab) return;
    setSelectedSubject(lab.subject);
    setSelectedLabId(lab.id);
    setSearchQuery('');
  };

  const openRandomLab = () => {
    const randomLab = ALL_LABS[Math.floor(Math.random() * ALL_LABS.length)];
    if (randomLab) openLab(randomLab.id);
  };

  const renderLabCard = (lab: LabDefinition, showSubjectPrefix = false) => {
    const subj = LAB_SUBJECTS.find((s) => s.id === lab.subject)!;
    const isFav = progress.favoriteIds.includes(lab.id);
    const isExplored = progress.exploredIds.includes(lab.id);
    const quizOk = progress.quizPassedIds.includes(lab.id);

    return (
      <div
        key={lab.id}
        data-subject={lab.subject}
        className="sl-lab-card"
      >
        <button
          type="button"
          onClick={() => openLab(lab.id)}
          className="sl-lab-open-btn focus-ring"
        >
          <div
            className="sl-lab-thumb"
            data-space={isDarkSpaceCard(lab) ? 'true' : undefined}
          >
            <LabThumbnail labId={lab.id} subject={lab.subject} />
            <span className="sl-lab-index">
              {showSubjectPrefix ? `${subj.name} ` : ''}#{String(lab.index).padStart(2, '0')}
            </span>
            <span className="sl-lab-cat">{lab.category}</span>
            {(isExplored || quizOk) && (
              <span className="sl-explored-badge" title={quizOk ? 'Đã vượt qua Quiz' : 'Đã khám phá thí nghiệm này'}>
                <Check size={10} aria-hidden="true" /> {quizOk ? 'Quiz ✓' : 'Đã thử'}
              </span>
            )}
          </div>
          <div className="sl-lab-card-body">
            <h3>{lab.title}</h3>
            <p className="sl-lab-cue">{lab.cue}</p>
            <span className="sl-lab-formula-pill" title={lab.formula}>
              {lab.formula}
            </span>
            <div className="sl-lab-card-foot" style={{ paddingRight: '2.1rem' }}>
              <span className="truncate">{showSubjectPrefix ? 'Mở mô phỏng' : lab.concept}</span>
              <ChevronRight size={14} className="shrink-0" aria-hidden="true" />
            </div>
          </div>
        </button>

        <button
          type="button"
          aria-pressed={isFav}
          aria-label={isFav ? `Bỏ yêu thích ${lab.title}` : `Lưu yêu thích ${lab.title}`}
          title={isFav ? 'Bỏ yêu thích' : 'Lưu yêu thích'}
          onClick={() => toggleFavoriteLab(lab.id)}
          className="sl-fav-btn focus-ring"
        >
          <Star size={14} fill={isFav ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      </div>
    );
  };

  // Level 3: Pro Simulation Studio Workbench
  if (activeLab && activeSubject) {
    return (
      <div className="sl-root">
        <LabWorkbench
          lab={activeLab}
          subject={activeSubject}
          subjectLabs={LABS_BY_SUBJECT[activeSubject.id]}
          onBack={() => setSelectedLabId(null)}
          onSelectLab={(id) => setSelectedLabId(id)}
        />
      </div>
    );
  }

  // Level 2: Subject's 12-Lab Grid
  if (activeSubject) {
    const exploredInSubject = subjectLabs.filter((l) =>
      progress.exploredIds.includes(l.id)
    ).length;

    return (
      <div className="sl-root sl-stack animate-fade-in" data-subject={activeSubject.id}>
        <div className="sl-toolbar">
          <button
            type="button"
            onClick={() => {
              setSelectedSubject(null);
              setCategoryFilter('Tất cả');
            }}
            className="replan-button focus-ring"
            style={{ minHeight: '36px', paddingBlock: '0.25rem' }}
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>{LAB_SUBJECTS.length} môn học</span>
          </button>

          <div className="sl-subject-pills" role="group" aria-label="Chuyển môn học">
            {LAB_SUBJECTS.map((subj) => {
              const Icon = SUBJECT_ICONS[subj.id];
              return (
                <button
                  key={subj.id}
                  type="button"
                  data-subject={subj.id}
                  aria-pressed={subj.id === activeSubject.id}
                  onClick={() => openSubject(subj.id)}
                  className="sl-pill-btn focus-ring"
                >
                  <Icon size={14} aria-hidden={true} />
                  <span>{subj.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="sl-filter-bar">
          <div className="sl-title-row">
            <h1 className="text-xl font-semibold sm:text-2xl">{activeSubject.name}</h1>
            <span className="sl-symbol-chip">{subjectLabs.length} thí nghiệm</span>
            {exploredInSubject > 0 && (
              <span className="replan-badge" data-tone="success">
                {exploredInSubject}/{subjectLabs.length} đã thử
              </span>
            )}
          </div>

          <div className="sl-filter-chips" role="group" aria-label="Lọc chuyên đề">
            {subjectCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={categoryFilter === cat}
                onClick={() => setCategoryFilter(cat)}
                className="sl-filter-chip focus-ring"
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="sl-lab-grid" aria-label={`${subjectLabs.length} thí nghiệm môn ${activeSubject.name}`}>
          {filteredSubjectLabs.map((lab) => renderLabCard(lab, false))}
        </div>
      </div>
    );
  }

  // Level 1: Super Lab 12-Subject Bento Hub (12 Subjects × 12 Labs = 144 Labs)
  return (
    <div className="sl-root sl-stack animate-fade-in">
      <div className="sl-compact-head">
        <div className="sl-title-row">
          <h1>Lab Trực Quan</h1>
          <span className="sl-symbol-chip">
            {LAB_SUBJECTS.length} môn · {ALL_LABS.length} mô phỏng
          </span>
          <span className="replan-badge tabular-nums" data-tone={progress.exploredIds.length > 0 ? 'success' : undefined}>
            {progress.exploredIds.length}/{ALL_LABS.length} đã thử
          </span>
          {xpInfo.xp > 0 && (
            <span className="replan-badge tabular-nums" title={`Cấp bậc: ${xpInfo.rank}`}>
              <Award size={12} aria-hidden="true" />
              Lv.{xpInfo.level} · {xpInfo.xp} XP
            </span>
          )}
          <HelpTip
            title="Phòng thí nghiệm nghiên cứu Pro"
            text="144 mô phỏng STEM 60fps kèm Quét hàm số X→Y tự động, So sánh A/B, Đồ thị thời gian thực, Lưu cấu hình riêng, Âm thanh hóa và Trắc nghiệm nhanh."
            align="left"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={pathwaysOpen || Boolean(activePathway)}
            onClick={() => {
              if (activePathway) {
                setSelectedPathwayId(null);
                setPathwaysOpen(false);
              } else {
                setPathwaysOpen((v) => !v);
                setFavoritesOnly(false);
              }
            }}
            className="replan-button focus-ring"
            data-size="sm"
            title="Mở 5 lộ trình học tập chọn lọc xuyên môn (THPT, AI, Y sinh, Vũ trụ, Kỹ thuật)"
          >
            <MapIcon size={14} aria-hidden="true" />
            <span>Lộ trình ({LAB_PATHWAYS.length})</span>
          </button>

          <button
            type="button"
            onClick={openRandomLab}
            className="replan-button focus-ring"
            data-size="sm"
            title={`Mở ngẫu nhiên 1 trong ${ALL_LABS.length} mô phỏng`}
          >
            <Shuffle size={14} aria-hidden="true" />
            <span>Ngẫu nhiên</span>
          </button>

          <button
            type="button"
            aria-pressed={favoritesOnly}
            onClick={() => {
              setFavoritesOnly((v) => !v);
              setSelectedPathwayId(null);
            }}
            className="replan-button focus-ring"
            data-size="sm"
          >
            <Star
              size={14}
              fill={favoritesOnly ? 'currentColor' : 'none'}
              style={favoritesOnly ? { color: '#D97706' } : undefined}
              aria-hidden="true"
            />
            <span>Yêu thích ({progress.favoriteIds.length})</span>
          </button>

          <div className="sl-search-wrap">
            <Search size={15} className="sl-search-icon" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Tìm trong ${ALL_LABS.length} thí nghiệm…`}
              aria-label="Tìm nhanh thí nghiệm"
              className="sl-search-input focus-ring"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa tìm kiếm"
                className="sl-search-clear focus-ring"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      {!trimmedQuery && !favoritesOnly && pathwaysOpen && (
        <section className="sl-card sl-stack" aria-label="Lộ trình học tập xuyên môn">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapIcon size={15} style={{ color: 'var(--rp-primary)' }} aria-hidden="true" />
              <h2 className="text-sm font-semibold text-ink">Lộ trình học tập chọn lọc</h2>
            </div>
            {activePathway && (
              <button
                type="button"
                className="replan-button focus-ring"
                data-size="sm"
                onClick={() => setSelectedPathwayId(null)}
              >
                Quay lại 12 môn
              </button>
            )}
          </div>

          <div className="sl-pathway-grid">
            {LAB_PATHWAYS.map((pw) => {
              const done = pw.labIds.filter((id) => progress.exploredIds.includes(id)).length;
              const pct = Math.round((done / pw.labIds.length) * 100);
              const isSelected = selectedPathwayId === pw.id;
              return (
                <button
                  key={pw.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedPathwayId(isSelected ? null : pw.id)}
                  className="sl-pathway-card focus-ring"
                  style={{ '--pw-accent': pw.accent } as React.CSSProperties}
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-sm font-semibold text-ink">{pw.title}</strong>
                    <span className="sl-symbol-chip" style={{ color: pw.accent }}>
                      {done}/{pw.labIds.length}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-secondary">{pw.summary}</p>
                  <div className="sl-subject-progress" aria-hidden="true">
                    <span style={{ width: `${pct}%`, background: pw.accent }} />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {!trimmedQuery && !favoritesOnly && !activePathway && recentLabs.length > 0 && (
        <div className="sl-recent-strip" aria-label="Thí nghiệm vừa mở gần đây">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-secondary">
            <Clock size={13} aria-hidden="true" />
            Gần đây:
          </span>
          {recentLabs.map((lab) => (
            <button
              key={lab.id}
              type="button"
              data-subject={lab.subject}
              onClick={() => openLab(lab.id)}
              className="sl-recent-chip focus-ring"
            >
              <span>{lab.title}</span>
            </button>
          ))}
        </div>
      )}

      {activePathway && !trimmedQuery && !favoritesOnly ? (
        <section className="sl-stack" aria-label={`Lộ trình ${activePathway.title}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="sl-title-row">
              <h2 className="text-lg font-semibold text-ink">{activePathway.title}</h2>
              <span className="sl-symbol-chip">{activePathway.badge}</span>
            </div>
            <div className="flex items-center gap-2">
              {(() => {
                const nextUnexplored =
                  pathwayLabs.find((l) => !progress.exploredIds.includes(l.id)) ?? pathwayLabs[0];
                return nextUnexplored ? (
                  <button
                    type="button"
                    data-variant="primary"
                    data-size="sm"
                    className="replan-button focus-ring"
                    onClick={() => openLab(nextUnexplored.id)}
                  >
                    <Play size={13} aria-hidden="true" />
                    <span>Học bài tiếp: {nextUnexplored.title}</span>
                  </button>
                ) : null;
              })()}
              <button
                type="button"
                data-size="sm"
                className="replan-button focus-ring"
                onClick={() => setSelectedPathwayId(null)}
              >
                Đóng lộ trình
              </button>
            </div>
          </div>

          <div className="sl-lab-grid">
            {pathwayLabs.map((lab) => renderLabCard(lab, true))}
          </div>
        </section>
      ) : trimmedQuery || favoritesOnly ? (
        <section className="sl-stack" aria-label="Danh sách thí nghiệm lọc">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-secondary">
              {favoritesOnly && !trimmedQuery
                ? `${searchResults.length} thí nghiệm yêu thích`
                : `${searchResults.length} kết quả${trimmedQuery ? ` cho “${searchQuery.trim()}”` : ''}`}
            </p>
            {favoritesOnly && (
              <button
                type="button"
                onClick={() => setFavoritesOnly(false)}
                className="replan-button"
                data-size="sm"
              >
                Xem tất cả {LAB_SUBJECTS.length} môn
              </button>
            )}
          </div>

          {searchResults.length === 0 ? (
            <div className="sl-card text-center">
              <p className="text-sm text-secondary">
                {favoritesOnly
                  ? 'Chưa có thí nghiệm yêu thích nào. Bấm biểu tượng ★ trên thẻ bất kỳ để lưu lại.'
                  : 'Không có thí nghiệm khớp. Thử: “attention”, “diffusion”, “CRISPR”, “siêu dẫn”, “qubit”, “PID”.'}
              </p>
            </div>
          ) : (
            <div className="sl-lab-grid">
              {searchResults.map((lab) => renderLabCard(lab, true))}
            </div>
          )}
        </section>
      ) : (
        <>
          <div className="sl-filter-chips" role="group" aria-label="Lọc theo nhóm lĩnh vực">
            {DOMAIN_FILTERS.map((d) => (
              <button
                key={d.id}
                type="button"
                aria-pressed={domainFilter === d.id}
                onClick={() => setDomainFilter(d.id)}
                className="sl-filter-chip focus-ring"
              >
                {d.label}
              </button>
            ))}
          </div>

          <section className="sl-bento-grid" aria-label={`${LAB_SUBJECTS.length} môn thí nghiệm`}>
            {filteredSubjects.map((subj) => {
              const Icon = SUBJECT_ICONS[subj.id];
              const labs = LABS_BY_SUBJECT[subj.id];
              const doneCount = labs.filter((l) => progress.exploredIds.includes(l.id)).length;
              const donePct = Math.round((doneCount / labs.length) * 100);

              return (
                <button
                  key={subj.id}
                  type="button"
                  data-subject={subj.id}
                  onClick={() => openSubject(subj.id)}
                  className="sl-subject-card focus-ring"
                >
                  <div
                    className="sl-subject-hero"
                    data-space={subj.id === 'astro' || subj.id === 'quantum' ? 'true' : undefined}
                  >
                    <SubjectHeroArt subject={subj.id} />
                    <span className="sl-subject-hero-badge">
                      {doneCount > 0 ? `${doneCount}/${labs.length} đã thử` : `${labs.length} Lab`}
                    </span>
                  </div>

                  <div className="sl-subject-body">
                    <div className="sl-subject-head">
                      <div className="sl-subject-icon-box">
                        <Icon size={20} aria-hidden={true} />
                      </div>
                      <div>
                        <h2>{subj.name}</h2>
                        <p className="sl-subject-tagline">{subj.tagline}</p>
                      </div>
                    </div>

                    <div className="sl-symbol-row" aria-hidden="true">
                      {subj.symbols.map((sym) => (
                        <span key={sym} className="sl-symbol-chip">
                          {sym}
                        </span>
                      ))}
                    </div>

                    {doneCount > 0 && (
                      <div className="sl-subject-progress" aria-hidden="true">
                        <span style={{ width: `${donePct}%` }} />
                      </div>
                    )}

                    <div className="sl-subject-foot">
                      <span>{subj.topics.join(' · ')}</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </div>
                  </div>
                </button>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
};
