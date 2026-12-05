import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Atom,
  ChevronRight,
  Cog,
  Compass,
  Cpu,
  Dna,
  FlaskConical,
  Orbit,
  Search,
  Sigma,
  X,
} from 'lucide-react';
import { ALL_LABS, getLabById, LAB_SUBJECTS, LABS_BY_SUBJECT } from './catalog';
import { LabThumbnail } from './LabThumbnail';
import { LabWorkbench } from './LabWorkbench';
import { SubjectHeroArt } from './SubjectHeroArt';
import { LabSubjectId } from './types';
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
};

export const ScienceLabView: React.FC = () => {
  const [selectedSubject, setSelectedSubject] = useState<LabSubjectId | null>(null);
  const [selectedLabId, setSelectedLabId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');

  const activeLab = selectedLabId ? getLabById(selectedLabId) : undefined;
  const activeSubjectId = activeLab ? activeLab.subject : selectedSubject;
  const activeSubject = LAB_SUBJECTS.find((s) => s.id === activeSubjectId) ?? null;

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const searchResults = useMemo(() => {
    if (!trimmedQuery) return [];
    return ALL_LABS.filter(
      (lab) =>
        lab.title.toLowerCase().includes(trimmedQuery) ||
        lab.concept.toLowerCase().includes(trimmedQuery) ||
        lab.cue.toLowerCase().includes(trimmedQuery) ||
        lab.category.toLowerCase().includes(trimmedQuery) ||
        lab.formula.toLowerCase().includes(trimmedQuery)
    );
  }, [trimmedQuery]);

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
    setSearchQuery('');
  };

  const openLab = (labId: string) => {
    const lab = getLabById(labId);
    if (!lab) return;
    setSelectedSubject(lab.subject);
    setSelectedLabId(lab.id);
    setSearchQuery('');
  };

  // Level 3: Compact Simulation Studio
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

  // Level 2: Subject's Compact 10-Lab Grid
  if (activeSubject) {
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
          {filteredSubjectLabs.map((lab) => (
            <button
              key={lab.id}
              type="button"
              onClick={() => openLab(lab.id)}
              className="sl-lab-card focus-ring"
            >
              <div className="sl-lab-thumb" data-space={lab.subject === 'astro' && lab.id !== 'as-coriolis' ? 'true' : undefined}>
                <LabThumbnail labId={lab.id} subject={lab.subject} />
                <span className="sl-lab-index">#{String(lab.index).padStart(2, '0')}</span>
                <span className="sl-lab-cat">{lab.category}</span>
              </div>
              <div className="sl-lab-card-body">
                <h3>{lab.title}</h3>
                <p className="sl-lab-cue">{lab.cue}</p>
                <span className="sl-lab-formula-pill" title={lab.formula}>{lab.formula}</span>
                <div className="sl-lab-card-foot">
                  <span>{lab.concept}</span>
                  <ChevronRight size={14} aria-hidden="true" />
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Level 1: Compact 3x2 Bento Subject Hub (6 Subjects × 10 Labs = 60 Labs)
  return (
    <div className="sl-root sl-stack animate-fade-in">
      <div className="sl-compact-head">
        <div className="sl-title-row">
          <h1>Lab Trực Quan</h1>
          <span className="sl-symbol-chip">{LAB_SUBJECTS.length} môn · {ALL_LABS.length} mô phỏng</span>
        </div>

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

      {trimmedQuery ? (
        <section className="sl-stack" aria-label="Kết quả tìm kiếm">
          <p className="text-sm font-semibold text-secondary">
            {searchResults.length} kết quả cho &ldquo;{searchQuery.trim()}&rdquo;
          </p>

          {searchResults.length === 0 ? (
            <div className="sl-card text-center">
              <p className="text-sm text-secondary">
                Không có thí nghiệm khớp. Thử: &ldquo;đạo hàm&rdquo;, &ldquo;sóng&rdquo;, &ldquo;pH&rdquo;, &ldquo;π&rdquo;, &ldquo;hố đen&rdquo;.
              </p>
            </div>
          ) : (
            <div className="sl-lab-grid">
              {searchResults.map((lab) => {
                const subj = LAB_SUBJECTS.find((s) => s.id === lab.subject)!;
                return (
                  <button
                    key={lab.id}
                    type="button"
                    data-subject={lab.subject}
                    onClick={() => openLab(lab.id)}
                    className="sl-lab-card focus-ring"
                  >
                    <div className="sl-lab-thumb" data-space={lab.subject === 'astro' && lab.id !== 'as-coriolis' ? 'true' : undefined}>
                      <LabThumbnail labId={lab.id} subject={lab.subject} />
                      <span className="sl-lab-index">
                        {subj.name} #{String(lab.index).padStart(2, '0')}
                      </span>
                      <span className="sl-lab-cat">{lab.category}</span>
                    </div>
                    <div className="sl-lab-card-body">
                      <h3>{lab.title}</h3>
                      <p className="sl-lab-cue">{lab.cue}</p>
                      <span className="sl-lab-formula-pill" title={lab.formula}>{lab.formula}</span>
                      <div className="sl-lab-card-foot">
                        <span>Mở mô phỏng</span>
                        <ChevronRight size={14} aria-hidden="true" />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <section className="sl-bento-grid" aria-label={`${LAB_SUBJECTS.length} môn thí nghiệm`}>
          {LAB_SUBJECTS.map((subj) => {
            const Icon = SUBJECT_ICONS[subj.id];
            const labs = LABS_BY_SUBJECT[subj.id];
            return (
              <button
                key={subj.id}
                type="button"
                data-subject={subj.id}
                onClick={() => openSubject(subj.id)}
                className="sl-subject-card focus-ring"
              >
                <div className="sl-subject-hero" data-space={subj.id === 'astro' ? 'true' : undefined}>
                  <SubjectHeroArt subject={subj.id} />
                  <span className="sl-subject-hero-badge">{labs.length} Lab</span>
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

                  <div className="sl-subject-foot">
                    <span>{subj.topics.join(' · ')}</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </div>
                </div>
              </button>
            );
          })}
        </section>
      )}
    </div>
  );
};
