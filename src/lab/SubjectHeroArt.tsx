import React from 'react';
import { LabSubjectId } from './types';

interface SubjectHeroArtProps {
  subject: LabSubjectId;
}

export const SubjectHeroArt: React.FC<SubjectHeroArtProps> = ({ subject }) => {
  const accent = 'var(--sl-accent)';
  const soft = 'var(--sl-accent-soft)';
  const line = 'var(--rp-border)';
  const text = 'var(--rp-secondary)';

  const renderArt = () => {
    switch (subject) {
      case 'calculus':
        return (
          <g>
            {[50, 110, 170, 230].map((x) => (
              <line key={x} x1={x} y1="10" x2={x} y2="102" stroke={line} strokeWidth="1" />
            ))}
            <path d="M24 88 L24 62 Q 70 22, 130 56 L130 88 Z" fill={soft} />
            {[0, 1, 2, 3].map((i) => (
              <rect
                key={i}
                x={36 + i * 22}
                y={88 - (28 + Math.sin(i * 0.9) * 20)}
                width="18"
                height={28 + Math.sin(i * 0.9) * 20}
                fill="none"
                stroke={accent}
                strokeWidth="1.4"
              />
            ))}
            <path d="M20 84 Q 76 18, 136 58 T 260 28" fill="none" stroke={accent} strokeWidth="2.8" />
            <line x1="158" y1="74" x2="256" y2="24" stroke="#E11D48" strokeWidth="2" />
            <circle cx="206" cy="49" r="5.5" fill="#E11D48" />
            <text x="194" y="96" fill={accent} fontSize="13" fontWeight="700" fontFamily="monospace">∫ f(x)dx</text>
          </g>
        );
      case 'physics':
        return (
          <g>
            <path d="M22 86 Q 94 12, 172 86" fill="none" stroke={accent} strokeWidth="2.6" />
            <circle cx="96" cy="44" r="6" fill="#E11D48" />
            <line x1="96" y1="44" x2="132" y2="30" stroke="#D97706" strokeWidth="2" />
            {[16, 30, 44].map((r) => (
              <circle key={r} cx="218" cy="56" r={r} fill="none" stroke={accent} strokeWidth="1.4" opacity="0.55" />
            ))}
            <circle cx="218" cy="56" r="5" fill="#059669" />
            <text x="24" y="26" fill={text} fontSize="12" fontWeight="700" fontFamily="monospace">F = ma · λ</text>
          </g>
        );
      case 'chemistry':
        return (
          <g>
            <path d="M46 22 L46 44 L28 84 Q 26 92, 36 92 L84 92 Q 94 92, 92 84 L74 44 L74 22 Z" fill={soft} stroke={accent} strokeWidth="2.2" />
            <line x1="40" y1="22" x2="80" y2="22" stroke={accent} strokeWidth="2.4" />
            <circle cx="52" cy="72" r="4.5" fill="#E11D48" />
            <circle cx="68" cy="64" r="4.5" fill="#0284C7" />
            <circle cx="176" cy="56" r="24" fill="none" stroke={line} strokeWidth="1.5" />
            <circle cx="176" cy="56" r="38" fill="none" stroke={accent} strokeWidth="1.5" />
            <circle cx="176" cy="56" r="6" fill="#E11D48" />
            <circle cx="214" cy="56" r="4.5" fill="#0284C7" />
            <text x="224" y="28" fill={accent} fontSize="12" fontWeight="700" fontFamily="monospace">pH · ΔH</text>
          </g>
        );
      case 'biology':
        return (
          <g>
            <path d="M24 38 Q 62 18, 100 38 T 176 38" fill="none" stroke="#2563EB" strokeWidth="2.6" />
            <path d="M24 72 Q 62 92, 100 72 T 176 72" fill="none" stroke={accent} strokeWidth="2.6" />
            {[42, 72, 100, 128, 158].map((x) => (
              <line key={x} x1={x} y1="36" x2={x} y2="74" stroke={line} strokeWidth="2" />
            ))}
            <polyline
              points="188,68 206,68 214,30 222,82 232,68 264,68"
              fill="none"
              stroke="#059669"
              strokeWidth="2.4"
            />
            <text x="24" y="20" fill={accent} fontSize="12" fontWeight="700" fontFamily="monospace">DNA · mV</text>
          </g>
        );
      case 'probgeo':
        return (
          <g>
            <circle cx="64" cy="56" r="34" fill="none" stroke={accent} strokeWidth="2.2" />
            <line x1="64" y1="56" x2="88" y2="32" stroke="#E11D48" strokeWidth="2" />
            <polygon points="118,86 156,86 118,48" fill={soft} stroke={accent} strokeWidth="2" />
            {[16, 30, 48, 60, 42, 22].map((h, i) => (
              <rect
                key={i}
                x={178 + i * 14}
                y={92 - h}
                width="10"
                height={h}
                rx="2"
                fill={i === 3 ? accent : soft}
                stroke={accent}
                strokeWidth="1.2"
              />
            ))}
            <text x="116" y="22" fill={accent} fontSize="12" fontWeight="700" fontFamily="monospace">π · σ² · det</text>
          </g>
        );
      case 'astro':
        return (
          <g>
            <circle cx="48" cy="24" r="1.2" fill="#F8FAFC" />
            <circle cx="116" cy="18" r="1.5" fill="#F8FAFC" />
            <circle cx="240" cy="26" r="1.2" fill="#F8FAFC" />
            <circle cx="216" cy="84" r="1.4" fill="#F8FAFC" />
            <ellipse cx="140" cy="58" rx="92" ry="30" fill="none" stroke="rgba(167,139,250,0.42)" strokeWidth="1.4" />
            <circle cx="140" cy="58" r="18" fill="#FBBF24" />
            <circle cx="140" cy="58" r="24" fill="none" stroke="#FDE047" opacity="0.35" strokeWidth="4" />
            <circle cx="212" cy="44" r="9" fill="#38BDF8" />
            <circle cx="82" cy="76" r="6" fill="#FB7185" />
            <text x="16" y="98" fill="#C4B5FD" fontSize="11.5" fontWeight="700" fontFamily="monospace">23.5° · R_s · H-R</text>
          </g>
        );
      case 'cs':
        return (
          <g>
            {[28, 52, 74, 40, 88].map((h, i) => (
              <rect
                key={i}
                x={22 + i * 20}
                y={94 - h}
                width="14"
                height={h}
                rx="3"
                fill={i === 3 ? '#F43F5E' : soft}
                stroke={i === 3 ? '#F43F5E' : accent}
                strokeWidth="1.6"
              />
            ))}
            <line x1="186" y1="28" x2="152" y2="68" stroke={line} strokeWidth="2" />
            <line x1="186" y1="28" x2="220" y2="68" stroke={accent} strokeWidth="2.2" />
            <circle cx="186" cy="28" r="11" fill={accent} />
            <circle cx="152" cy="68" r="9" fill={soft} stroke={accent} strokeWidth="1.8" />
            <circle cx="220" cy="68" r="9" fill="#10B981" />
            <text x="132" y="98" fill={accent} fontSize="11.5" fontWeight="700" fontFamily="monospace">BFS · O(n log n)</text>
          </g>
        );
      case 'engineering':
        return (
          <g>
            <circle cx="64" cy="56" r="26" fill={soft} stroke={accent} strokeWidth="3" strokeDasharray="8 5" />
            <circle cx="64" cy="56" r="9" fill={accent} />
            <circle cx="110" cy="68" r="18" fill="none" stroke="#0284C7" strokeWidth="2.8" strokeDasharray="6 4" />
            <path d="M144 82 Q 168 20, 198 52 T 258 46" fill="none" stroke={accent} strokeWidth="2.6" />
            <line x1="142" y1="46" x2="260" y2="46" stroke="#059669" strokeWidth="1.6" strokeDasharray="4 3" />
            <text x="164" y="96" fill={accent} fontSize="11.5" fontWeight="700" fontFamily="monospace">PID · RC · ΔP</text>
          </g>
        );
      case 'quantum':
        return (
          <g>
            <circle cx="76" cy="56" r="32" fill="none" stroke="rgba(96,165,250,0.45)" strokeWidth="1.6" />
            <ellipse cx="76" cy="56" rx="32" ry="11" fill="none" stroke="#60A5FA" strokeWidth="1.3" strokeDasharray="3 3" />
            <line x1="76" y1="56" x2="98" y2="30" stroke="#FBBF24" strokeWidth="2.4" />
            <circle cx="98" cy="30" r="4.5" fill="#FBBF24" />
            <path d="M130 56 Q 152 14, 174 56 T 218 56 T 262 56" fill="none" stroke="#38BDF8" strokeWidth="2.6" />
            <path d="M130 56 Q 152 94, 174 56 T 218 56 T 262 56" fill="none" stroke="#F472B6" strokeWidth="1.8" opacity="0.8" />
            <text x="16" y="100" fill="#93C5FD" fontSize="11.5" fontWeight="700" fontFamily="monospace">ψ(x) · |0⟩+|1⟩ · ħω</text>
          </g>
        );
      case 'finance':
        return (
          <g>
            <line x1="28" y1="24" x2="108" y2="86" stroke="#2563EB" strokeWidth="2.2" />
            <line x1="28" y1="86" x2="108" y2="24" stroke={accent} strokeWidth="2.2" />
            <circle cx="68" cy="55" r="5" fill="#D97706" />
            {[16, 24, 34, 48, 66].map((h, i) => (
              <rect
                key={i}
                x={136 + i * 22}
                y={88 - h}
                width="14"
                height={h}
                rx="3"
                fill={i === 4 ? accent : soft}
                stroke={accent}
                strokeWidth="1.4"
              />
            ))}
            <text x="16" y="102" fill={accent} fontSize="11.5" fontWeight="700" fontFamily="monospace">P–Q · Gini · CLT</text>
          </g>
        );
      case 'ai':
        return (
          <g>
            {[36, 62, 88].map((y1) =>
              [28, 56, 84].map((y2) => (
                <line key={`${y1}-${y2}`} x1="38" y1={y1} x2="102" y2={y2} stroke={line} strokeWidth="1.4" />
              ))
            )}
            {[28, 56, 84].map((y2) => (
              <line key={y2} x1="102" y1={y2} x2="156" y2="56" stroke={accent} strokeWidth="1.8" opacity="0.8" />
            ))}
            {[36, 62, 88].map((y) => (
              <circle key={y} cx="38" cy={y} r="6.5" fill="#2563EB" />
            ))}
            {[28, 56, 84].map((y) => (
              <circle key={y} cx="102" cy={y} r="7.5" fill={soft} stroke={accent} strokeWidth="2" />
            ))}
            <circle cx="156" cy="56" r="9" fill={accent} />
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => (
                <rect
                  key={`${r}-${c}`}
                  x={186 + c * 22}
                  y={26 + r * 20}
                  width="18"
                  height="16"
                  rx="3"
                  fill={accent}
                  opacity={r === c ? 0.9 : 0.22}
                />
              ))
            )}
            <text x="16" y="104" fill={accent} fontSize="11.5" fontWeight="700" fontFamily="monospace">QKᵀ · ∂L/∂w · ReLU</text>
          </g>
        );
      case 'biomed':
        return (
          <g>
            <circle cx="64" cy="54" r="30" fill={soft} stroke={accent} strokeWidth="2.2" />
            <ellipse cx="44" cy="54" rx="5.5" ry="15" fill="#0284C7" opacity="0.55" />
            <line x1="16" y1="44" x2="44" y2="44" stroke="#D97706" strokeWidth="2" />
            <line x1="44" y1="44" x2="92" y2="54" stroke="#D97706" strokeWidth="2" />
            <line x1="16" y1="64" x2="44" y2="64" stroke="#D97706" strokeWidth="2" />
            <line x1="44" y1="64" x2="92" y2="54" stroke="#D97706" strokeWidth="2" />
            <circle cx="92" cy="54" r="4" fill="#059669" />
            <rect x="134" y="34" width="44" height="44" fill="none" stroke={accent} strokeWidth="1.6" />
            <rect x="150" y="22" width="44" height="44" fill="none" stroke={line} strokeWidth="1.4" />
            {[
              [134, 34], [178, 34], [134, 78], [178, 78], [156, 56], [194, 22], [194, 66],
            ].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r={i === 4 ? 6.5 : 4.5} fill={i === 4 ? '#D97706' : accent} />
            ))}
            <path d="M214 78 Q 236 28, 260 54" fill="none" stroke="#E11D48" strokeWidth="2.4" />
            <text x="16" y="104" fill={accent} fontSize="11.5" fontWeight="700" fontFamily="monospace">r⁴ · PCR 2ⁿ · P–N</text>
          </g>
        );
    }
  };

  return (
    <svg viewBox="0 0 280 112" className="h-full w-full" aria-hidden="true">
      {renderArt()}
    </svg>
  );
};
