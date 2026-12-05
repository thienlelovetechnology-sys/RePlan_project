import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  ChevronRight,
  FileText,
  Layers,
  LibraryBig,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { MiniCourseGraphCover } from '../components/MiniCourseGraphCover';
import { HelpTip } from '../components/ui/UiPrimitives';
import { useDialogFocus } from '../components/ui/useDialogFocus';
import type { CourseItem } from '../types';
import { sourceBelongsToNotebook } from './sourceStore';
import type { KnowledgeNotebook, LocalSource, Material, Note, Thread } from './types';

const NOTEBOOK_COLORS = [
  { value: '#4F5FA8', label: 'Chàm' },
  { value: '#0284C7', label: 'Xanh dương' },
  { value: '#059669', label: 'Ngọc lục' },
  { value: '#C83E6B', label: 'Hồng đậm' },
  { value: '#D97706', label: 'Hổ phách' },
  { value: '#7C3AED', label: 'Tím' },
];

type Props = {
  courses: CourseItem[];
  coursesLoading?: boolean;
  customNotebooks: KnowledgeNotebook[];
  sources: LocalSource[];
  threads: Thread[];
  materials: Material[];
  notes: Note[];
  onOpenNotebook: (notebook: KnowledgeNotebook, linkedCourse?: CourseItem) => void;
  onCreateNotebook: (input: { title: string; subtitle: string; color: string }) => void;
  onRenameNotebook: (id: string, title: string) => void;
  onDeleteNotebook: (id: string) => void;
};

type FilterTab = 'all' | 'course' | 'custom';

function CustomNotebookCover({ color }: { color: string }) {
  return (
    <div
      className="relative flex h-16 w-full items-center justify-center overflow-hidden bg-canvas px-4"
      aria-hidden="true"
    >
      <svg viewBox="0 0 240 64" className="h-full w-full max-w-[240px]">
        {/* Three miniature NotebookLM panes: Sources | Chat | Studio */}
        <rect
          x="8"
          y="10"
          width="54"
          height="44"
          rx="6"
          fill="var(--rp-surface)"
          stroke="var(--rp-border)"
          strokeWidth="1.4"
        />
        <line x1="16" y1="20" x2="50" y2="20" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        <line x1="16" y1="29" x2="46" y2="29" stroke="var(--rp-border)" strokeWidth="2" strokeLinecap="round" />
        <line x1="16" y1="37" x2="42" y2="37" stroke="var(--rp-border)" strokeWidth="2" strokeLinecap="round" />
        <line x1="16" y1="45" x2="48" y2="45" stroke="var(--rp-border)" strokeWidth="2" strokeLinecap="round" />

        <rect
          x="70"
          y="8"
          width="100"
          height="48"
          rx="7"
          fill="var(--rp-surface)"
          stroke={color}
          strokeWidth="1.6"
        />
        <rect x="80" y="16" width="52" height="9" rx="4.5" fill={color} fillOpacity="0.18" />
        <rect x="108" y="29" width="52" height="9" rx="4.5" fill="var(--rp-subtle)" stroke="var(--rp-border)" strokeWidth="1" />
        <rect x="80" y="42" width="76" height="7" rx="3.5" fill="var(--rp-subtle)" />

        <rect
          x="178"
          y="10"
          width="54"
          height="44"
          rx="6"
          fill="var(--rp-surface)"
          stroke="var(--rp-border)"
          strokeWidth="1.4"
        />
        <rect x="186" y="17" width="17" height="12" rx="3" fill={color} fillOpacity="0.2" />
        <rect x="207" y="17" width="17" height="12" rx="3" fill="var(--rp-subtle)" />
        <rect x="186" y="33" width="17" height="12" rx="3" fill="var(--rp-subtle)" />
        <rect x="207" y="33" width="17" height="12" rx="3" fill={color} fillOpacity="0.2" />
      </svg>
    </div>
  );
}

export function KnowledgeNotebookLibrary({
  courses,
  coursesLoading = false,
  customNotebooks,
  sources,
  threads,
  materials,
  notes,
  onOpenNotebook,
  onCreateNotebook,
  onRenameNotebook,
  onDeleteNotebook,
}: Props) {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newColor, setNewColor] = useState(NOTEBOOK_COLORS[0].value);
  const [formError, setFormError] = useState('');

  const modalRef = useDialogFocus<HTMLElement>(createOpen, () => setCreateOpen(false));

  const courseNotebooks = useMemo<KnowledgeNotebook[]>(
    () =>
      courses.map((course) => ({
        id: `course:${course.id}`,
        title: course.title,
        subtitle: course.desiredOutcome || course.goalTopic || 'Sổ tay gắn với khóa học',
        color: course.color || '#4F5FA8',
        kind: 'course',
        courseId: course.id,
        createdAt: '',
      })),
    [courses]
  );

  const allNotebooks = useMemo(
    () => [...courseNotebooks, ...customNotebooks],
    [courseNotebooks, customNotebooks]
  );

  const firstNotebookId = allNotebooks[0]?.id;

  const filteredNotebooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allNotebooks.filter((nb) => {
      if (filter !== 'all' && nb.kind !== filter) return false;
      if (!q) return true;
      return (
        nb.title.toLowerCase().includes(q) ||
        nb.subtitle.toLowerCase().includes(q)
      );
    });
  }, [allNotebooks, filter, query]);

  const countsFor = (notebookId: string) => {
    const includeLegacy = notebookId === firstNotebookId;
    const sourceCount = sources.filter((s) => sourceBelongsToNotebook(s, notebookId, includeLegacy)).length;
    const threadCount = threads.filter((t) => t.notebookId === notebookId || (includeLegacy && !t.notebookId)).length;
    const materialCount =
      materials.filter((m) => m.notebookId === notebookId || (includeLegacy && !m.notebookId)).length +
      notes.filter((n) => n.notebookId === notebookId || (includeLegacy && !n.notebookId)).length;
    return { sourceCount, threadCount, materialCount };
  };

  function openCreateModal() {
    setNewTitle('');
    setNewSubtitle('');
    setNewColor(NOTEBOOK_COLORS[0].value);
    setFormError('');
    setCreateOpen(true);
  }

  function handleSubmitCreate(event: React.FormEvent) {
    event.preventDefault();
    const cleanTitle = newTitle.trim();
    if (!cleanTitle) {
      setFormError('Vui lòng nhập tên sổ tay.');
      return;
    }
    setCreateOpen(false);
    onCreateNotebook({
      title: cleanTitle.slice(0, 120),
      subtitle: newSubtitle.trim().slice(0, 180) || 'Sổ tay nghiên cứu & hỏi đáp tài liệu',
      color: newColor,
    });
  }

  return (
    <div className="course-workspace kh-library animate-fade-in">
      <header className="page-heading">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1>Knowledge Hub</h1>
          <span className="replan-badge font-semibold tabular-nums">
            {allNotebooks.length} sổ tay
          </span>
          <HelpTip
            title="Sổ tay học tập kiểu NotebookLM"
            text="Chọn khóa học sẵn có hoặc tạo sổ tay mới. Bấm vào để mở không gian 3 cột: Dữ liệu · Chat · Studio."
            align="left"
          />
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          data-variant="primary"
          data-size="sm"
          className="replan-button shrink-0"
        >
          <Plus size={16} aria-hidden="true" />
          <span>Tạo mới</span>
        </button>
      </header>

      {allNotebooks.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="rp-segmented" role="group" aria-label="Lọc loại sổ tay">
            <button
              type="button"
              aria-pressed={filter === 'all'}
              onClick={() => setFilter('all')}
            >
              Tất cả ({allNotebooks.length})
            </button>
            <button
              type="button"
              aria-pressed={filter === 'course'}
              onClick={() => setFilter('course')}
            >
              Từ khóa học ({courseNotebooks.length})
            </button>
            <button
              type="button"
              aria-pressed={filter === 'custom'}
              onClick={() => setFilter('custom')}
            >
              Sổ tay riêng ({customNotebooks.length})
            </button>
          </div>

          <div className="relative min-w-[14rem] flex-1 sm:max-w-xs">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-secondary"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm sổ tay hoặc khóa học…"
              aria-label="Tìm sổ tay Knowledge Hub"
              className="replan-field"
              style={{ minHeight: '38px', paddingLeft: '2.25rem', paddingRight: '2rem' }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="focus-ring absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded text-secondary hover:text-ink"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {coursesLoading && allNotebooks.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Đang tải sổ tay">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-44 animate-pulse rounded-xl bg-subtle" />
          ))}
        </div>
      ) : filteredNotebooks.length === 0 ? (
        <div className="replan-panel p-8 text-center">
          <LibraryBig className="mx-auto h-9 w-9 text-primary" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-semibold text-ink">
            {allNotebooks.length === 0 ? 'Chưa có sổ tay nào' : 'Không tìm thấy sổ tay phù hợp'}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-secondary">
            {allNotebooks.length === 0
              ? 'Tạo sổ tay mới để tải tài liệu, hỏi đáp cùng AI có trích dẫn và tạo Flashcard / Quiz.'
              : 'Thử từ khóa khác hoặc bấm Tạo mới để lập sổ tay riêng.'}
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            data-variant="primary"
            className="replan-button mt-4"
          >
            <Plus size={16} aria-hidden="true" />
            <span>Tạo sổ tay mới</span>
          </button>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Danh sách sổ tay Knowledge Hub">
          {filteredNotebooks.map((nb) => {
            const linkedCourse = nb.courseId
              ? courses.find((c) => c.id === nb.courseId)
              : undefined;
            const stats = countsFor(nb.id);

            return (
              <li key={nb.id} className="min-w-0">
                <div
                  className="replan-panel group flex h-full flex-col overflow-hidden transition hover:border-control"
                  style={{ borderTop: `3px solid ${nb.color || 'var(--rp-primary)'}` }}
                >
                  <button
                    type="button"
                    onClick={() => onOpenNotebook(nb, linkedCourse)}
                    className="focus-ring flex flex-1 flex-col p-4 text-left"
                  >
                    <div className="mb-3 h-16 w-full overflow-hidden rounded-lg border border-line bg-canvas">
                      {linkedCourse ? (
                        <MiniCourseGraphCover course={linkedCourse} />
                      ) : (
                        <CustomNotebookCover color={nb.color} />
                      )}
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span
                          className="replan-badge mb-1.5 inline-flex items-center gap-1"
                          data-tone={nb.kind === 'course' ? 'primary' : undefined}
                        >
                          {nb.kind === 'course' ? (
                            <>
                              <BookOpen size={11} aria-hidden="true" /> Khóa học
                            </>
                          ) : (
                            <>
                              <LibraryBig size={11} aria-hidden="true" /> Sổ tay riêng
                            </>
                          )}
                        </span>
                        <h2 className="line-clamp-2 text-base font-semibold text-ink group-hover:text-primary">
                          {nb.title}
                        </h2>
                      </div>
                      <ChevronRight
                        size={16}
                        className="mt-1 shrink-0 text-secondary transition group-hover:translate-x-0.5 group-hover:text-primary"
                        aria-hidden="true"
                      />
                    </div>

                    <p className="mt-1.5 truncate text-xs text-secondary" title={nb.subtitle}>
                      {nb.subtitle}
                    </p>

                    <div className="mt-auto flex flex-wrap items-center gap-3 pt-3 text-xs text-secondary tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <FileText size={13} aria-hidden="true" />
                        {stats.sourceCount} nguồn
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare size={13} aria-hidden="true" />
                        {stats.threadCount} chat
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Layers size={13} aria-hidden="true" />
                        {stats.materialCount} tài liệu
                      </span>
                    </div>
                  </button>

                  {nb.kind === 'custom' && (
                    <div className="flex items-center justify-between border-t border-line bg-subtle px-4 py-1.5 text-xs text-secondary">
                      <span>Sổ tay độc lập</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            const nextTitle = window.prompt('Đổi tên sổ tay', nb.title)?.trim();
                            if (nextTitle && nextTitle !== nb.title) {
                              onRenameNotebook(nb.id, nextTitle.slice(0, 120));
                            }
                          }}
                          aria-label={`Đổi tên ${nb.title}`}
                          title="Đổi tên sổ tay"
                          className="focus-ring grid h-7 w-7 place-items-center rounded text-secondary hover:bg-hover hover:text-ink"
                        >
                          <Pencil size={13} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Xóa sổ tay “${nb.title}” khỏi thư viện?`)) {
                              onDeleteNotebook(nb.id);
                            }
                          }}
                          aria-label={`Xóa ${nb.title}`}
                          title="Xóa sổ tay"
                          className="focus-ring grid h-7 w-7 place-items-center rounded text-secondary hover:bg-hover hover:text-danger"
                        >
                          <Trash2 size={13} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {createOpen && createPortal(
        <div
          className="fixed inset-0 z-[60] grid place-items-center bg-scrim/55 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setCreateOpen(false);
          }}
        >
          <section
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="kh-create-nb-title"
            className="replan-panel kh-notebook-modal w-full max-w-md p-5"
          >
            <header className="flex items-center justify-between gap-2 pb-3 border-b border-line">
              <h2 id="kh-create-nb-title" className="text-base font-semibold text-ink">
                Tạo sổ tay Knowledge Hub mới
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Đóng hộp thoại"
                className="focus-ring grid h-8 w-8 place-items-center rounded-lg text-secondary hover:bg-hover hover:text-ink"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </header>

            <form className="mt-4 space-y-4" onSubmit={handleSubmitCreate}>
              <div>
                <label htmlFor="kh-nb-name" className="mb-1 block text-xs font-semibold text-ink">
                  Tên sổ tay <span className="text-danger">*</span>
                </label>
                <input
                  id="kh-nb-name"
                  type="text"
                  required
                  maxLength={120}
                  value={newTitle}
                  onChange={(e) => {
                    setNewTitle(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="VD: Ôn thi Giải tích 2, Nghiên cứu AI…"
                  className="replan-field"
                  autoFocus
                />
                {formError && <p className="mt-1 text-xs text-danger">{formError}</p>}
              </div>

              <div>
                <label htmlFor="kh-nb-desc" className="mb-1 block text-xs font-semibold text-ink">
                  Mô tả ngắn / Chủ đề
                </label>
                <input
                  id="kh-nb-desc"
                  type="text"
                  maxLength={180}
                  value={newSubtitle}
                  onChange={(e) => setNewSubtitle(e.target.value)}
                  placeholder="Tài liệu học kỳ, bài giảng hoặc ghi chú ôn tập…"
                  className="replan-field"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-semibold text-ink">Màu nhận diện</span>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Chọn màu sổ tay">
                  {NOTEBOOK_COLORS.map((swatch) => {
                    const active = newColor === swatch.value;
                    return (
                      <button
                        key={swatch.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        aria-label={swatch.label}
                        title={swatch.label}
                        onClick={() => setNewColor(swatch.value)}
                        className="focus-ring grid h-8 w-8 place-items-center rounded-full border-2 transition"
                        style={{
                          background: swatch.value,
                          borderColor: active ? 'var(--rp-text)' : 'transparent',
                          transform: active ? 'scale(1.08)' : undefined,
                        }}
                      >
                        {active && <span className="h-2.5 w-2.5 rounded-full bg-white" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-line">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="replan-button"
                  data-size="sm"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="replan-button"
                  data-variant="primary"
                  data-size="sm"
                >
                  Tạo &amp; Mở sổ tay
                </button>
              </div>
            </form>
          </section>
        </div>,
        document.body
      )}
    </div>
  );
}
