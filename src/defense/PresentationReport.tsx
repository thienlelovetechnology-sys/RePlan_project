import type { AssignmentAnalysis } from './assignmentDefense';
import { requirementStatuses } from './assignmentDefense';
import { Evidence, type DocumentUrls } from './DefenseSources';
import { assessmentLevel, rubric, scoreText, type AssessmentEvidence, type AssessmentObservation, type PresentationAssessment } from './assessment';

const assignmentLabels = { goal: 'Mục tiêu', requirements: 'Yêu cầu', conditions: 'Điều kiện', constraints: 'Ràng buộc', expected: 'Kết quả cần đạt' };
const solutionLabels = { method: 'Phương pháp', formulas: 'Công thức', steps: 'Các bước thực hiện', reasoning: 'Lập luận', result: 'Kết quả' };

export function RequirementReview({ analysis, urls, demo, onlyGaps = false }: { analysis: AssignmentAnalysis; urls: DocumentUrls; demo: boolean; onlyGaps?: boolean }) {
  const requirements = analysis.requirements.filter(item => !onlyGaps || item.status !== 'met');
  return <section className="dl-divider">
    <h4>{onlyGaps ? 'Yêu cầu cần xem lại' : 'Đối chiếu yêu cầu'}</h4>
    {!requirements.length && <p className="dl-muted">{onlyGaps && analysis.requirements.length ? 'Các yêu cầu đã phân tích đều có bằng chứng đáp ứng.' : 'Chưa xác minh được yêu cầu từ đề bài.'}</p>}
    {requirements.map(item => <section className="dl-divider" key={item.id}>
      <h4>{item.id} · {item.text}</h4>
      <span className="replan-badge" data-tone={item.status === 'met' ? 'success' : 'warning'}>{requirementStatuses[item.status]}</span>
      <p>{item.reason}</p>
      {item.assignmentSource && <Evidence source={item.assignmentSource} urls={urls} demo={demo} verified />}
      {item.solutionSource && <Evidence source={item.solutionSource} urls={urls} demo={demo} verified />}
    </section>)}
  </section>;
}

export function AssignmentAnalysisView({ analysis, urls, demo }: { analysis: AssignmentAnalysis; urls: DocumentUrls; demo: boolean }) {
  return <>
    {demo && <p className="dl-muted">Phân tích minh họa từ tài liệu mẫu. Không có điểm AI.</p>}
    {analysis.limitations.map(item => <p className="dl-callout" key={item}>{item}</p>)}
    {(['assignment', 'solution'] as const).map(role => {
      const labels = role === 'assignment' ? assignmentLabels : solutionLabels;
      return <details className="dl-divider" key={role}>
        <summary>{role === 'assignment' ? 'Phân tích đề bài' : 'Phân tích lời giải'}</summary>
        <dl>{Object.entries(analysis[role]).map(([id, point]) => <div className="dl-divider" key={id}>
          <dt><strong>{labels[id]}</strong></dt><dd>{point.text}</dd>
          {point.source && <dd><Evidence source={point.source} urls={urls} demo={demo} verified /></dd>}
        </div>)}</dl>
      </details>;
    })}
    <RequirementReview analysis={analysis} urls={urls} demo={demo} />
  </>;
}

function reportEvidence(items: AssessmentEvidence[], urls: DocumentUrls) {
  return items.map((item, index) => <div key={index}><Evidence urls={urls} demo={false} verified source={{
    role: item.role, page: item.kind === 'verified-pdf' ? item.page : null, quote: item.quote,
  }} /></div>);
}

function observationList(items: AssessmentObservation[], urls: DocumentUrls) {
  return <ul className="dl-guidance">{items.map((item, index) => <li key={index}>
    {item.text}
    {reportEvidence(item.evidence, urls)}
  </li>)}</ul>;
}

export function PresentationReport({ report, urls }: { report: PresentationAssessment; urls: DocumentUrls }) {
  return <div className="dl-report">
    <div className="dl-report-score">
      <strong>{scoreText(report.total)}{report.total === null ? '' : '/10'}</strong>
      <span>{assessmentLevel(report.total)}</span>
    </div>
    <p className="dl-muted">Đánh giá luyện tập của AI. Điểm chính thức do giảng viên quyết định.</p>
    {report.activeWeight < 100 && <p className="dl-callout">Đánh giá chưa đầy đủ. Tiêu chí N/A được bỏ khỏi phép tính. Điểm tổng = tổng (điểm × trọng số) chia cho {report.activeWeight || 'tổng'}{report.activeWeight ? '% trọng số đủ dữ liệu.' : ' trọng số đủ dữ liệu.'}</p>}
    {report.total === null && <p className="dl-muted">Cần ít nhất một tiêu chí nội dung đủ căn cứ để tính điểm tổng.</p>}
    <ol className="dl-score-list" aria-label="Điểm từng tiêu chí">
      {rubric.map(({ id, label, weight }) => {
        const result = report.criteria.find(row => row.id === id);
        if (!result) return null;
        return <li key={id}>
          <div className="dl-score-heading"><strong>{label}</strong><span>{scoreText(result.score)}{result.score === null ? '' : '/10'} <span className="dl-muted">· {weight}%</span></span></div>
          {result.score !== null && <progress aria-hidden="true" max={10} value={result.score} />}
          <p>{result.reason}</p>
          {reportEvidence(result.evidence, urls)}
        </li>;
      })}
    </ol>
    <details className="dl-divider">
      <summary>Thang điểm và xếp loại</summary>
      <p>Thành thạo từ 9, Vững từ 7, Đang phát triển từ 5, Cần luyện thêm dưới 5.</p>
      {rubric.map(item => <div key={item.id} className="dl-divider">
        <strong>{item.label}</strong>
        {'low' in item ? <p>0–2: {item.low}. 5–7: {item.mid}. 10: {item.high}. Các mức 3–4 và 8–9 nằm giữa các mốc.</p> :
          <p>Đạt 10 điểm khi chênh lệch tối đa 10% so với mục tiêu. Trừ 2 điểm cho mỗi 10 điểm phần trăm chênh lệch thêm, tối thiểu 0.</p>}
      </div>)}
    </details>
    <section className="dl-divider">
      <h4>Điểm mạnh</h4>
      {report.strengths.length ? observationList(report.strengths, urls) : <p className="dl-muted">Chưa có điểm mạnh đủ căn cứ để ghi nhận.</p>}
      <h4>Điểm yếu và kiến thức cần ôn</h4>
      {report.gaps.length ? observationList(report.gaps, urls) : <p className="dl-muted">Chưa có nhận xét bổ sung trong lượt này.</p>}
    </section>
  </div>;
}
