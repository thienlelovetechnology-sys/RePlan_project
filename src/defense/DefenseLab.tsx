import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowRight, Check, Clock3, Mic, PanelLeft, PanelRight, RotateCcw, Volume2 } from 'lucide-react';
import { HelpTip } from '../components/ui/UiPrimitives';
import { DefenseHistory } from './DefenseHistory';
import { DocumentRow, Evidence, useDocumentUrl } from './DefenseSources';
import { DEMO_ASSIGNMENT, DEMO_SOLUTION, formatTime } from './pipeline';
import { defenseLevels, panelStyles, questionSource, type DefenseOptions } from './assignmentDefense';
import { AssignmentAnalysisView, PresentationReport, RequirementReview } from './PresentationReport';
import { ReviewSchedule, type ReviewSession } from './ReviewSchedule';
import { VoicePractice } from './VoicePractice';
import { useAssignmentSession } from './useAssignmentSession';
import './defenseLab.css';

const stages = [['files', 'Files'], ['analysis', 'Analysis'], ['present', 'Present'], ['defense', 'Defense'], ['report', 'Report'], ['review', 'Review']] as const;
const panels = [['sources', 'Nguồn'], ['presentation', 'Thuyết trình'], ['examiner', 'Phản biện']] as const;
type Panel = typeof panels[number][0];
const outcome = { supported: 'Có căn cứ', partial: 'Chưa đầy đủ', unclear: 'Chưa rõ / chưa trả lời', insufficient: 'Chưa đủ căn cứ xác minh' };
const narrow = window.matchMedia('(max-width: 47.999rem)');
const subscribe = (callback: () => void) => {
  narrow.addEventListener('change', callback);
  return () => narrow.removeEventListener('change', callback);
};

export function DefenseLab({ onSchedule }: { onSchedule?: (session: ReviewSession) => Promise<boolean> }) {
  const session = useAssignmentSession();
  const { stage, demo, plan, analysis, options, transcript, exchanges, feedback, report, busy } = session;
  const compact = useSyncExternalStore(subscribe, () => narrow.matches);
  const [panel, setPanel] = useState<Panel>('presentation');
  const [sourcesOpen, setSourcesOpen] = useState(true);
  const [examinerOpen, setExaminerOpen] = useState(false);
  const [part, setPart] = useState(0);
  const [question, setQuestion] = useState(0);
  const [whole, setWhole] = useState(false);
  const [example, setExample] = useState(false);
  const [hint, setHint] = useState(false);
  const [retry, setRetry] = useState(0);
  const [completed, setCompleted] = useState<number[]>([]);
  const [selfCheck, setSelfCheck] = useState<string[]>([]);
  const [personal, setPersonal] = useState('');
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const questionHeading = useRef<HTMLHeadingElement>(null);
  const assignmentUrl = useDocumentUrl(session.assignment);
  const solutionUrl = useDocumentUrl(session.solution);
  const urls = { assignment: assignmentUrl, solution: solutionUrl };
  const progress = session.connectionStatus;
  const statusText = progress?.phase === 'retry'
    ? `Đang thử kết nối lại Gemini · lần ${progress.attempt}/3`
    : progress?.phase === 'fallback' ? 'Đang thử model Gemini dự phòng đã xác minh'
      : session.operation || (demo ? 'Bài mẫu tự đánh giá' : 'Strict Document Mode');
  const current = plan?.steps[part];
  const exchange = exchanges[question];
  const liveTurn = exchange?.turn;
  const stageIndex = stages.findIndex(([id]) => id === (stage === 'files' && busy ? 'analysis' : stage));
  const presentationVisible = !compact || panel === 'presentation';
  const examinerVisible = compact ? panel === 'examiner' : examinerOpen;

  useEffect(() => {
    if (stage !== 'review') setPanel(stage === 'defense' ? 'examiner' : 'presentation');
    if (stage === 'defense') setExaminerOpen(true);
  }, [stage]);

  useEffect(() => {
    if (stage === 'defense' && examinerVisible) questionHeading.current?.focus();
    else if (stage !== 'files' && presentationVisible) stepHeading.current?.focus();
  }, [stage, part, question, presentationVisible, examinerVisible]);

  function newSession(clearFiles = false) {
    session.reset();
    if (clearFiles) { session.setAssignment(null); session.setSolution(null); }
    setPart(0);
    setQuestion(0);
    setCompleted([]);
    setSelfCheck([]);
    setPersonal('');
    setExample(false);
    setWhole(false);
    setSourcesOpen(true);
  }

  function openPart(index: number) {
    setPart(index);
    setExample(false);
    setPanel('presentation');
    if (stage === 'report' || stage === 'review') { setCompleted([]); session.revisit('present'); }
    else session.setStage('present');
  }

  function openQuestion(index: number) {
    window.speechSynthesis?.cancel();
    setHint(false);
    setQuestion(index);
    setPanel('examiner');
  }

  function speak(value: string) {
    if (!('speechSynthesis' in window)) { session.setError('Trình duyệt không hỗ trợ đọc câu hỏi.'); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(value);
    utterance.lang = 'vi-VN';
    const voice = window.speechSynthesis.getVoices().find(item => item.lang.toLowerCase().startsWith('vi'));
    if (voice) utterance.voice = voice;
    utterance.onerror = event => {
      if (!['canceled', 'interrupted'].includes(event.error)) session.setError('Không đọc được câu hỏi. Bạn vẫn có thể đọc trên màn hình.');
    };
    window.speechSynthesis.speak(utterance);
  }

  return <section className="dl" lang="vi" aria-labelledby="dl-title">
    <header className="dl-header">
      <div className="dl-brand"><span className="dl-mark"><Mic size={20} aria-hidden="true" /></span><div>
        <div className="flex items-center gap-2">
          <h1 id="dl-title">Assignment Defense</h1>
          <HelpTip
            title="Cách dùng Defense Lab"
            text="Tải đề bài + lời giải (hoặc thử bài mẫu), luyện trình bày từng phần rồi trả lời phản biện."
            items={[
              'Hỗ trợ PDF/TXT tối đa 4 MB mỗi tệp',
              'Strict Mode: Chỉ đối chiếu từ tài liệu bạn chọn',
              'Tài liệu & ghi âm chỉ tồn tại trong phiên',
            ]}
            align="left"
          />
        </div>
        <p>{plan?.topic || 'Luyện trình bày & bảo vệ bài tập'}</p>
      </div></div>
      <div className="dl-actions">
        <button type="button" className="replan-button" data-size="sm" aria-pressed={sourcesOpen} onClick={() => setSourcesOpen(!sourcesOpen)}>
          <PanelLeft size={15} aria-hidden="true" /> Nguồn
        </button>
        <button type="button" className="replan-button" data-size="sm" aria-pressed={examinerOpen} onClick={() => { window.speechSynthesis?.cancel(); setExaminerOpen(!examinerOpen); }}>
          <PanelRight size={15} aria-hidden="true" /> Phản biện
        </button>
        {plan && <button className="dl-button" style={{ minHeight: '34px', padding: '.25rem .65rem', fontSize: '.8125rem' }} onClick={() => newSession()} disabled={busy}><RotateCcw size={14} aria-hidden="true" /> Phiên mới</button>}
      </div>
    </header>
    <div className="dl-progress">
      <ol aria-label="Tiến trình phiên">{stages.map(([, label], index) => <li key={label} aria-current={index === stageIndex ? 'step' : undefined}>
        <span aria-hidden="true">{index < stageIndex ? <Check size={13} /> : index + 1}</span> {label}
      </li>)}</ol>
      <p role="status"><span className="dl-status-dot" aria-hidden="true" />{statusText}</p>
    </div>
    {session.error && <p className="dl-alert" role="alert">{session.error}</p>}
    {session.historyError && <p className="dl-alert" role="alert">{session.historyError}</p>}
    <nav className="dl-mobile-tabs" aria-label="Vùng làm việc">
      {panels.map(([id, label]) => <button key={id} className="dl-button" aria-controls={`dl-${id}`} aria-pressed={panel === id} onClick={() => { if (id !== 'examiner') window.speechSynthesis?.cancel(); setPanel(id); }}>{label}</button>)}
    </nav>
    <div className="dl-layout" data-panel={panel} data-sources={sourcesOpen} data-examiner={examinerOpen}>
      <aside id="dl-sources" className="dl-pane dl-sources" aria-labelledby="dl-source-title">
        <div className="dl-pane-header"><h2 id="dl-source-title">Nguồn tài liệu</h2>
          <button className="dl-button dl-icon dl-collapse" aria-controls="dl-source-body" aria-expanded={sourcesOpen} aria-label={sourcesOpen ? 'Thu gọn nguồn' : 'Mở rộng nguồn'} onClick={() => setSourcesOpen(!sourcesOpen)}><PanelLeft size={18} aria-hidden="true" /></button>
        </div>
        <div className="dl-pane-body" id="dl-source-body">
          <ul className="dl-documents">
            <DocumentRow label="Đề bài" file={session.assignment} url={urls.assignment} example={demo ? DEMO_ASSIGNMENT : undefined} disabled={busy} locked={!!plan} onChange={file => { session.setError(''); session.setAssignment(file); }} />
            <DocumentRow label="Lời giải" file={session.solution} url={urls.solution} example={demo ? DEMO_SOLUTION : undefined} disabled={busy} locked={!!plan} onChange={file => { session.setError(''); session.setSolution(file); }} />
          </ul>
          {plan ? <>
            <button className="dl-button dl-quiet" disabled={busy} onClick={() => newSession()}>Đổi tài liệu</button>
            <section className="dl-divider"><h3>Dàn ý bài nói</h3>
              {plan.notes && <p className="dl-muted">{plan.notes}</p>}
              <ol className="dl-outline">{plan.steps.map((step, index) => <li key={index}>
                <button className="dl-outline-item" disabled={busy} aria-current={stage === 'present' && index === part ? 'step' : undefined} onClick={() => openPart(index)}>
                  <span aria-hidden="true">{index + 1}</span><span>{step.title}{completed.includes(index) && <small>Đã hoàn thành</small>}</span>
                </button>
              </li>)}</ol>
            </section>
            <section className="dl-divider"><h3>Trích đoạn từ tài liệu</h3>{plan.steps.map((step, index) => step.source && <div className="dl-reference" key={index}><p className="dl-muted">{step.title}</p><Evidence source={step.source} urls={urls} demo={demo} verified={!demo} /></div>)}</section>
          </> : <p className="dl-muted">PDF/TXT ≤ 4 MB.</p>}
          <details className="dl-divider">
            <summary className="cursor-pointer text-sm font-semibold">Ghi chú cá nhân (tùy chọn)</summary>
            <div className="mt-2 space-y-1.5">
              <textarea id="dl-personal" rows={3} maxLength={6000} value={personal} onChange={event => setPersonal(event.target.value)} placeholder="Ghi chú riêng cho bài nói…" />
              <p className="dl-muted">Không dùng để chấm điểm.</p>
            </div>
          </details>
        </div>
      </aside>

      <article id="dl-presentation" className="dl-pane dl-presentation" aria-labelledby="dl-presentation-title">
        <div className="dl-pane-header"><h2 id="dl-presentation-title">Thuyết trình</h2></div>
        <div className="dl-pane-body dl-paper">
          {stage === 'files' && <>
            <div className="flex items-center justify-between gap-2">
              <h3 className="dl-document-heading">Chuẩn bị bài bảo vệ</h3>
              <HelpTip
                title="Quy trình 2 bước"
                text="Chọn Đề bài + Lời giải ở cột Nguồn bên trái để AI lập dàn ý và câu hỏi phản biện."
              />
            </div>
            <fieldset className="dl-settings mt-3 pt-2"><legend>Thiết lập phiên</legend>
              <label>Phong cách hội đồng <select value={options.style} disabled={busy} onChange={event => session.setOptions({ ...options, style: event.target.value as DefenseOptions['style'] })}>
                {Object.entries(panelStyles).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select></label>
              <label>Cấp độ <select value={options.level} disabled={busy} onChange={event => session.setOptions({ ...options, level: Number(event.target.value) as DefenseOptions['level'] })}>
                {Object.entries(defenseLevels).map(([id, label]) => <option key={id} value={id}>Level {id} — {label}</option>)}
              </select></label>
            </fieldset>
            <div className="dl-actions">
              <button className="dl-button dl-primary" disabled={!session.assignment || !session.solution || busy} onClick={() => void session.analyze()}>{busy ? 'Đang phân tích…' : session.error ? 'Thử phân tích lại' : 'Phân tích tài liệu'}<ArrowRight size={16} aria-hidden="true" /></button>
              <button className="dl-button dl-source-shortcut" onClick={() => setPanel('sources')}>Chọn tài liệu</button>
              <button className="dl-button" disabled={busy} onClick={() => { newSession(); session.startDemo(); }}>Thử bài mẫu Giải tích 1</button>
            </div>
            {session.capabilities?.configured === false && <p className="dl-muted">Chưa có API key Gemini — có thể dùng bài mẫu ngay.</p>}
            <details className="dl-divider">
              <summary className="cursor-pointer text-sm font-semibold">Xem nội dung đề &amp; lời giải mẫu</summary>
              <div className="mt-2 space-y-2">
                <p className="dl-muted"><strong>Đề mẫu:</strong> {DEMO_ASSIGNMENT}</p>
                <p className="dl-muted"><strong>Lời giải mẫu:</strong> {DEMO_SOLUTION}</p>
              </div>
            </details>
          </>}
          {stage === 'analysis' && <>
            <h3 className="dl-document-heading" ref={stepHeading} tabIndex={-1}>Phân tích tài liệu</h3>
            {analysis ? <AssignmentAnalysisView analysis={analysis} urls={urls} demo={demo} /> : <p>Dàn ý minh họa từ hai tài liệu mẫu. Xem trích đoạn trong vùng Nguồn.</p>}
            <button className="dl-button dl-primary" onClick={() => openPart(0)}>Bắt đầu luyện trình bày <ArrowRight size={16} aria-hidden="true" /></button>
          </>}
          {stage === 'present' && plan && current && <>
            <div className="dl-practice-meta">
              <div><label htmlFor="dl-completion">Hoàn thành {completed.length}/{plan.steps.length} phần</label><progress id="dl-completion" value={completed.length} max={plan.steps.length} /></div>
              <span className="dl-time"><Clock3 size={16} aria-hidden="true" /><span role="timer" aria-label="Thời gian luyện">{formatTime(session.seconds)}</span></span>
            </div>
            <div className="dl-actions dl-timer-controls">
              <label>Mục tiêu <select value={session.target} disabled={session.running || session.seconds > 0 || busy} onChange={event => session.setTarget(Number(event.target.value))}><option value={3}>3 phút</option><option value={5}>5 phút</option><option value={10}>10 phút</option></select></label>
              <button className="dl-button" disabled={busy} onClick={session.toggleTimer}>{session.running ? 'Tạm dừng' : 'Bắt đầu giờ'}</button>
              <progress aria-label="Tiến độ thời gian luyện" value={Math.min(session.seconds, session.target * 60)} max={session.target * 60} />
            </div>
            <div className="dl-actions" role="group" aria-label="Cách luyện">
              <button className="dl-button" disabled={busy} aria-pressed={!whole} onClick={() => setWhole(false)}>Từng phần</button>
              <button className="dl-button" disabled={busy} aria-pressed={whole} onClick={() => setWhole(true)}>Toàn bộ bài</button>
            </div>
            {whole && <div className="dl-actions" role="group" aria-label="Phần nhận transcript">{plan.steps.map((step, index) => <button className="dl-button" key={index} disabled={busy} aria-pressed={part === index} onClick={() => openPart(index)}>{step.title}</button>)}</div>}
            <p className="dl-kicker">Phần {part + 1}/{plan.steps.length}</p>
            <h3 className="dl-document-heading" ref={stepHeading} tabIndex={-1}>{current.title}</h3>
            <p><strong>Mục tiêu.</strong> {current.goal}</p>
            <div className="dl-callout"><strong>Câu hỏi hướng dẫn</strong><p>{current.cue}</p></div>
            <button className="dl-button dl-quiet" aria-expanded={example} aria-controls="dl-example" onClick={() => setExample(!example)}>{example ? 'Ẩn lời nói mẫu' : 'Xem lời nói mẫu'}</button>
            <div className="dl-callout" id="dl-example" hidden={!example}>{current.example}</div>
            {current.source && <Evidence source={current.source} urls={urls} demo={demo} verified={!demo} />}
            <div className="dl-divider dl-editor">
              <label htmlFor="practice-note">Lời thuyết trình của bạn</label>
              <textarea id="practice-note" rows={5} maxLength={6000} disabled={busy} value={transcript[part]} onChange={event => session.editTranscript(part, event.target.value)} />
              {presentationVisible && <VoicePractice key={`part-${whole ? 'whole' : part}-${retry}`} disabled={busy} onText={text => session.editTranscript(part, text, true)} />}
              <div className="dl-actions">
                <button className="dl-button" disabled={busy} onClick={() => { setRetry(value => value + 1); setCompleted(old => old.filter(index => index !== part)); session.resetTimer(); }}>Luyện lại phần này</button>
                <button className="dl-button" disabled={busy || completed.includes(part)} onClick={() => setCompleted(old => [...old, part])}><Check size={16} aria-hidden="true" />{completed.includes(part) ? 'Đã hoàn thành' : 'Đánh dấu hoàn thành'}</button>
              </div>
              <p className="dl-muted">{whole ? 'Chọn phần đang nói để chuyển đích transcript. Ghi âm toàn bài tiếp tục khi đổi phần.' : 'Đổi phần sẽ dừng ghi âm và nhận diện của phần hiện tại.'}</p>
            </div>
            <div className="dl-actions dl-footer-actions">
              <button className="dl-button" disabled={busy} onClick={() => part > 0 ? openPart(part - 1) : session.setStage('analysis')}>{part > 0 ? 'Phần trước' : 'Về phân tích'}</button>
              <button className="dl-button dl-primary" disabled={busy} onClick={() => {
                if (!whole && part < plan.steps.length - 1) openPart(part + 1);
                else { openQuestion(0); void session.prepareDefense(); }
              }}>{busy ? 'Đang chuẩn bị phản biện…' : !whole && part < plan.steps.length - 1 ? 'Phần tiếp theo' : 'Kết thúc & phản biện'}<ArrowRight size={16} aria-hidden="true" /></button>
            </div>
          </>}
          {(stage === 'defense' || stage === 'report' || stage === 'review') && plan && <>
            <h3 className="dl-document-heading" ref={stepHeading} tabIndex={-1}>{stage === 'report' ? 'Báo cáo bảo vệ' : stage === 'review' ? 'Kế hoạch luyện lại' : 'Bài nói của bạn'}</h3>
            <p>{transcript.filter(text => text.trim()).length}/4 phần có nội dung · {formatTime(session.seconds)} đã đo</p>
            {stage === 'report' && <>
              {report ? <PresentationReport report={report} urls={urls} /> : <p className="dl-callout">{demo ? 'Bài mẫu tự đánh giá. Không có điểm AI.' : 'Phiên tự đối chiếu. Chưa có điểm AI.'}</p>}
              {feedback && <p>{feedback.presentation}</p>}
              {analysis && <RequirementReview analysis={analysis} urls={urls} demo={demo} onlyGaps />}
              <button className="dl-button dl-primary" onClick={() => session.setStage('review')}>Mở kế hoạch ôn tập <ArrowRight size={16} aria-hidden="true" /></button>
            </>}
            {stage === 'review' && <>
              {report?.improvements.length ? report.improvements.map((item, index) => <section className="dl-divider" key={index}>
                <h4>{plan.steps[item.part].title}</h4><p>{item.action}</p><button className="dl-button" onClick={() => openPart(item.part)}>Luyện lại phần này</button>
              </section>) : <p className="dl-muted">Đối chiếu các câu trả lời, rồi chọn phần còn yếu để giải thích lại bằng lời của mình.</p>}
              {feedback?.review.length > 0 && <ul className="dl-guidance">{feedback.review.map((item, index) => <li key={index}>{item}</li>)}</ul>}
              {onSchedule && <ReviewSchedule topic={plan.topic} suggestion={report?.improvements[0]?.action} onSchedule={onSchedule} />}
            </>}
            <div className="dl-transcripts">{plan.steps.map((step, index) => <details key={index}><summary>{step.title}</summary><p className="dl-preformatted">{transcript[index] || 'Chưa có nội dung.'}</p></details>)}</div>
            <button className="dl-button" disabled={busy} onClick={() => openPart(stage === 'defense' ? part : 0)}>{stage === 'defense' ? 'Quay lại bài nói' : 'Luyện lại bài nói'}</button>
            <button className="dl-button dl-source-shortcut" onClick={() => setPanel('examiner')}>Mở vùng phản biện</button>
          </>}
        </div>
      </article>

      <aside id="dl-examiner" className="dl-pane dl-examiner" aria-labelledby="dl-examiner-title">
        <div className="dl-pane-header"><h2 id="dl-examiner-title">{demo ? 'Phản biện mẫu' : 'Hội đồng phản biện'}</h2>
          <button className="dl-button dl-icon dl-collapse" aria-controls="dl-examiner-body" aria-expanded={examinerOpen} aria-label={examinerOpen ? 'Thu gọn phản biện' : 'Mở rộng phản biện'} onClick={() => { window.speechSynthesis?.cancel(); setExaminerOpen(!examinerOpen); }}><PanelRight size={18} aria-hidden="true" /></button>
        </div>
        <div className="dl-pane-body" id="dl-examiner-body">
          {['files', 'analysis', 'present'].includes(stage) && <>
            <h3>Chuẩn bị vấn đáp</h3>
            <p>Phản biện bắt đầu sau khi kết thúc bài nói. AI xem xét từng câu bạn gửi và có thể hỏi thêm để làm rõ.</p>
            <p className="dl-muted">{demo ? 'Bộ câu hỏi mẫu cố định.' : `${panelStyles[options.style]} · Level ${options.level} — ${defenseLevels[options.level]}`}</p>
          </>}
          {stage === 'defense' && exchange && <>
            <p className="dl-kicker">Câu {question + 1}/{exchanges.length}{exchange.entry.depth > 0 ? ` · Bổ sung ${exchange.entry.depth}/2` : ''}</p>
            <div className="dl-actions dl-questions" role="group" aria-label="Chọn câu hỏi">{exchanges.map((item, index) => <button key={item.entry.questionId} className="dl-button" disabled={busy || (!demo && index > question && !exchanges[index - 1].turn)} aria-current={index === question ? 'step' : undefined} aria-label={`Câu ${index + 1}${item.answer.trim() ? ', đã trả lời' : ''}`} onClick={() => openQuestion(index)}>{index + 1}{item.answer.trim() && <Check size={13} aria-hidden="true" />}</button>)}</div>
            <h3 tabIndex={-1} ref={questionHeading}>{exchange.entry.question}</h3>
            <p className="dl-muted">{exchange.entry.concept}{exchange.entry.relatedRequirementId ? ` · ${exchange.entry.relatedRequirementId}` : ''}</p>
            <button className="dl-button" disabled={busy} onClick={() => speak(exchange.entry.question)}><Volume2 size={16} aria-hidden="true" /> Đọc câu hỏi</button>
            {exchange.entry.hint && <><button className="dl-button dl-quiet" aria-expanded={hint} onClick={() => setHint(!hint)}>{hint ? 'Ẩn gợi ý' : 'Xin gợi ý'}</button>{hint && <p className="dl-callout">{exchange.entry.hint}</p>}</>}
            <div className="dl-editor"><label htmlFor="defense-answer">Câu trả lời của bạn</label>
              <textarea id="defense-answer" rows={5} maxLength={6000} value={exchange.answer} disabled={busy || !!liveTurn} onChange={event => session.editAnswer(question, event.target.value)} />
              {!liveTurn && examinerVisible && <VoicePractice key={exchange.entry.questionId} disabled={busy} onText={text => session.editAnswer(question, text, true)} />}
            </div>
            {liveTurn && <section className="dl-callout" aria-live="polite">
              <strong>{outcome[liveTurn.status]}</strong><p>{liveTurn.feedback}</p>
              {([[liveTurn.correct, 'Ý đúng'], [liveTurn.missing, 'Ý thiếu'], [liveTurn.contradictions, 'Điểm mâu thuẫn']] as const).filter(([items]) => items.length).map(([items, label]) => <div key={label}><strong>{label}</strong><ul className="dl-guidance">{items.map((item, index) => <li key={index}>{item}</li>)}</ul></div>)}
              {liveTurn.evidence && <Evidence source={liveTurn.evidence} urls={urls} demo={demo} verified />}
            </section>}
            <div className="dl-actions">
              <button className="dl-button" disabled={busy} onClick={() => question ? openQuestion(question - 1) : openPart(part)}>Quay lại</button>
              {!demo && !liveTurn ? <button className="dl-button dl-primary" disabled={busy} onClick={() => void session.submitAnswer(question)}>{busy ? 'Đang nhận xét…' : exchange.answer.trim() ? 'Gửi câu trả lời' : 'Bỏ qua câu này'}</button>
                : question < exchanges.length - 1
                  ? <button className="dl-button dl-primary" disabled={busy} onClick={() => openQuestion(question + 1)}>{exchanges[question + 1].entry.depth > exchange.entry.depth ? 'Câu hỏi bổ sung' : 'Câu tiếp theo'}</button>
                  : <button className="dl-button dl-primary" disabled={busy || (!demo && exchanges.some(item => !item.turn))} onClick={() => void session.evaluate()}>{busy ? 'Đang tạo báo cáo…' : 'Xem báo cáo'}</button>}
            </div>
            {session.reportFailed && <button className="dl-button" onClick={() => session.finish()}>Tự đối chiếu với đáp án</button>}
            <p className="dl-muted">Bạn có thể bỏ qua câu chưa biết. Đáp án tham khảo xuất hiện ở bước Review.</p>
          </>}
          {stage === 'report' && <>
            <h3>Tổng kết phản biện</h3>
            {feedback && <p>{feedback.summary}</p>}
            {feedback && <ul className="dl-guidance">{feedback.answers.flatMap((item, index) => item.status !== 'supported' ? [<li key={index}><strong>Câu {index + 1} · {outcome[item.status]}</strong><p>{item.feedback}</p></li>] : [])}</ul>}
            <button className="dl-button" onClick={() => { session.setStage('review'); setPanel('examiner'); }}>Ôn lại câu hỏi và đáp án</button>
          </>}
          {stage === 'review' && <>
            <h3>Ôn lại câu hỏi</h3>
            {exchanges.map(({ entry, answer }, index) => <details className="dl-divider" key={entry.questionId}>
              <summary>{index + 1}. {entry.question}</summary>
              <p className="dl-preformatted"><strong>Lời bạn.</strong> {answer || 'Chưa trả lời.'}</p>
              <p><strong>Đáp án tham khảo.</strong> {entry.expectedAnswer}</p>
              {feedback?.answers[index] ? <div className="dl-callout"><strong>{outcome[feedback.answers[index].status]}</strong><p>{feedback.answers[index].feedback}</p></div> :
                <label className="dl-check"><input type="checkbox" checked={selfCheck.includes(entry.questionId)} onChange={event => setSelfCheck(old => event.target.checked ? [...old, entry.questionId] : old.filter(id => id !== entry.questionId))} /> Tôi có thể tự giải thích phần này</label>}
              <Evidence source={questionSource(entry)} urls={urls} demo={demo} verified />
              <button className="dl-button" onClick={() => { openQuestion(index); session.revisit('defense', index); }}>Trả lời lại</button>
            </details>)}
            {!feedback && <p className="dl-muted">Đã tự xác nhận {selfCheck.length}/{exchanges.length} nội dung.</p>}
            <button className="dl-button dl-quiet" onClick={() => session.setStage('report')}>Quay lại báo cáo</button>
          </>}
        </div>
      </aside>
    </div>
    <footer className="dl-history">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <DefenseHistory />
        <button className="dl-button dl-quiet" onClick={() => { if (window.confirm('Xóa tài liệu và dữ liệu nháp của phiên hiện tại?')) newSession(true); }} disabled={busy || (!plan && !session.assignment && !session.solution && !personal)}>Xóa dữ liệu phiên</button>
      </div>
    </footer>
  </section>;
}
