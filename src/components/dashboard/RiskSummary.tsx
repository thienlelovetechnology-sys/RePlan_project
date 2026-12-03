import React from 'react';

interface RiskSummaryProps {
  minutesToday: number;
  overdueCount: number;
  activeRiskCount: number;
}

export const RiskSummary: React.FC<RiskSummaryProps> = ({ minutesToday, overdueCount, activeRiskCount }) => (
  <dl className="study-metrics">
    {[
      { label: 'Scheduled today', value: `${minutesToday} min` },
      { label: 'Overdue sessions', value: overdueCount },
      { label: 'Risks monitored', value: activeRiskCount },
    ].map(({ label, value }) => (
      <div key={label}>
        <dt>{label}</dt>
        <dd>{value}</dd>
      </div>
    ))}
  </dl>
);
