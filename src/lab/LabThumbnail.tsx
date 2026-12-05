import React from 'react';
import { LabSubjectId } from './types';

interface LabThumbnailProps {
  labId: string;
  subject: LabSubjectId;
}

export const LabThumbnail: React.FC<LabThumbnailProps> = ({ labId, subject }) => {
  const stroke = 'var(--sl-accent)';
  const soft = 'var(--sl-accent-soft)';
  const grid = 'var(--rp-border)';
  const muted = 'var(--rp-secondary)';

  const renderGraphic = () => {
    switch (labId) {
      case 'calc-derivative-tangent':
        return (
          <g>
            <path d="M22 86 Q 90 18, 178 40" fill="none" stroke={stroke} strokeWidth="2.8" />
            <line x1="34" y1="74" x2="150" y2="26" stroke="#E11D48" strokeWidth="2.2" />
            <line x1="56" y1="60" x2="146" y2="38" stroke="#D97706" strokeWidth="1.6" strokeDasharray="4 3" />
            <circle cx="88" cy="51" r="5" fill="#E11D48" />
            <text x="148" y="90" fill={stroke} fontSize="12" fontWeight="700" fontFamily="monospace">f'(x)</text>
          </g>
        );
      case 'calc-riemann-integral':
        return (
          <g>
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const h = 22 + Math.sin(i * 0.65) * 28 + i * 4;
              return <rect key={i} x={30 + i * 22} y={90 - h} width="20" height={h} fill={soft} stroke={stroke} strokeWidth="1.4" />;
            })}
            <path d="M26 70 Q 95 22, 174 36" fill="none" stroke="#E11D48" strokeWidth="2.4" />
            <text x="152" y="22" fill={stroke} fontSize="11.5" fontWeight="700" fontFamily="monospace">Σ Δx</text>
          </g>
        );
      case 'calc-ftc-area':
        return (
          <g>
            <path d="M24 54 L24 30 Q 80 12, 126 54 Z" fill={soft} />
            <path d="M24 30 Q 80 12, 130 54 T 182 40" fill="none" stroke={stroke} strokeWidth="2.2" />
            <path d="M24 88 Q 85 88, 126 68 T 182 72" fill="none" stroke="#059669" strokeWidth="2.4" />
            <text x="144" y="24" fill="#059669" fontSize="11" fontWeight="700" fontFamily="monospace">F'=f</text>
          </g>
        );
      case 'calc-taylor-series':
        return (
          <g>
            <path d="M20 55 Q 60 15, 100 55 T 180 55" fill="none" stroke={muted} strokeWidth="1.8" strokeDasharray="4 3" />
            <path d="M25 82 Q 80 18, 138 56 T 175 22" fill="none" stroke={stroke} strokeWidth="2.6" />
            <circle cx="100" cy="55" r="4.5" fill="#E11D48" />
            <text x="148" y="92" fill={stroke} fontSize="11.5" fontWeight="700" fontFamily="monospace">Pₙ(x)</text>
          </g>
        );
      case 'calc-limits-asymptote':
        return (
          <g>
            <rect x="64" y="34" width="72" height="40" fill={soft} stroke="#059669" strokeWidth="1.8" />
            <path d="M24 82 Q 100 54, 176 26" fill="none" stroke={stroke} strokeWidth="2.5" />
            <circle cx="100" cy="54" r="5" fill="var(--rp-surface)" stroke={stroke} strokeWidth="2.2" />
            <text x="150" y="92" fill="#059669" fontSize="11.5" fontWeight="700" fontFamily="monospace">ε–δ</text>
          </g>
        );
      case 'calc-solid-revolution':
        return (
          <g>
            {[0, 1, 2, 3, 4].map((i) => (
              <ellipse key={i} cx={46 + i * 26} cy="55" rx={9} ry={14 + i * 5} fill={soft} stroke={stroke} strokeWidth="1.6" />
            ))}
            <text x="148" y="24" fill={stroke} fontSize="11.5" fontWeight="700" fontFamily="monospace">πR²</text>
          </g>
        );
      case 'calc-gradient-descent':
        return (
          <g>
            <ellipse cx="115" cy="56" rx="64" ry="34" fill="none" stroke={grid} strokeWidth="1.4" />
            <ellipse cx="115" cy="56" rx="42" ry="22" fill="none" stroke={grid} strokeWidth="1.4" />
            <ellipse cx="115" cy="56" rx="20" ry="10" fill={soft} stroke={stroke} strokeWidth="1.6" />
            <path d="M40 28 Q 76 48, 115 56" fill="none" stroke="#D97706" strokeWidth="2.4" />
            <circle cx="40" cy="28" r="5.5" fill="#D97706" />
            <text x="146" y="24" fill="#D97706" fontSize="11.5" fontWeight="700" fontFamily="monospace">-∇f</text>
          </g>
        );
      case 'calc-fourier-epicycles':
        return (
          <g>
            <circle cx="56" cy="55" r="26" fill={soft} stroke={grid} strokeWidth="1.5" />
            <circle cx="76" cy="40" r="11" fill="none" stroke={stroke} strokeWidth="1.6" />
            <line x1="56" y1="55" x2="84" y2="34" stroke={stroke} strokeWidth="1.8" />
            <path d="M104 34 L126 34 L126 76 L152 76 L152 34 L178 34" fill="none" stroke="#059669" strokeWidth="2.4" />
          </g>
        );
      case 'calc-ode-slope-field':
        return (
          <g>
            {[35, 65, 95, 125, 155].map((x) =>
              [30, 55, 80].map((y) => (
                <line key={`${x}-${y}`} x1={x - 6} y1={y + 4} x2={x + 6} y2={y - 4} stroke={muted} strokeWidth="1.3" />
              ))
            )}
            <path d="M26 84 C 72 80, 108 32, 174 28" fill="none" stroke={stroke} strokeWidth="2.8" />
          </g>
        );
      case 'calc-parametric-cycloid':
        return (
          <g>
            <path d="M26 84 Q 100 18, 174 84" fill="none" stroke={stroke} strokeWidth="2.5" />
            <circle cx="96" cy="60" r="22" fill={soft} stroke={muted} strokeWidth="1.6" />
            <circle cx="80" cy="44" r="5" fill="#E11D48" />
          </g>
        );

      case 'phys-projectile':
        return (
          <g>
            <path d="M28 84 Q 98 12, 172 84" fill="none" stroke={stroke} strokeWidth="2.8" />
            <path d="M28 84 Q 92 24, 148 84" fill="none" stroke={muted} strokeWidth="1.6" strokeDasharray="4 3" />
            <circle cx="110" cy="40" r="5.5" fill="#E11D48" />
            <text x="150" y="24" fill={stroke} fontSize="11.5" fontWeight="700" fontFamily="monospace">v₀, θ</text>
          </g>
        );
      case 'phys-pendulum-energy':
        return (
          <g>
            <line x1="66" y1="18" x2="134" y2="18" stroke={muted} strokeWidth="3" />
            <line x1="100" y1="18" x2="136" y2="74" stroke={stroke} strokeWidth="2.4" />
            <circle cx="136" cy="74" r="10.5" fill={stroke} />
            <path d="M64 74 A 66 66 0 0 0 136 74" fill="none" stroke={grid} strokeDasharray="3 3" />
            <text x="26" y="88" fill="#059669" fontSize="11" fontWeight="700" fontFamily="monospace">K⇌U</text>
          </g>
        );
      case 'phys-spring-resonance':
        return (
          <g>
            <polyline points="26,55 44,55 52,40 62,70 72,40 82,70 92,40 102,70 112,55 130,55" fill="none" stroke={stroke} strokeWidth="2.3" />
            <rect x="130" y="38" width="32" height="34" rx="6" fill={stroke} />
            <text x="148" y="24" fill={stroke} fontSize="11" fontWeight="700" fontFamily="monospace">ω=ω₀</text>
          </g>
        );
      case 'phys-wave-interference':
        return (
          <g>
            {[18, 34, 50].map((r) => (
              <circle key={`a-${r}`} cx="74" cy="55" r={r} fill="none" stroke={stroke} strokeWidth="1.5" opacity="0.7" />
            ))}
            {[18, 34, 50].map((r) => (
              <circle key={`b-${r}`} cx="126" cy="55" r={r} fill="none" stroke="#059669" strokeWidth="1.5" opacity="0.7" />
            ))}
            <circle cx="74" cy="55" r="4.5" fill="#D97706" />
            <circle cx="126" cy="55" r="4.5" fill="#D97706" />
          </g>
        );
      case 'phys-optics-refraction':
        return (
          <g>
            <rect x="20" y="55" width="160" height="45" fill={soft} />
            <line x1="20" y1="55" x2="180" y2="55" stroke={muted} strokeWidth="2" />
            <line x1="100" y1="16" x2="100" y2="94" stroke={grid} strokeDasharray="3 3" />
            <line x1="42" y1="22" x2="100" y2="55" stroke="#10B981" strokeWidth="2.8" />
            <line x1="100" y1="55" x2="132" y2="90" stroke="#10B981" strokeWidth="2.8" />
          </g>
        );
      case 'phys-thin-lens':
        return (
          <g>
            <line x1="20" y1="55" x2="180" y2="55" stroke={grid} strokeWidth="1.4" />
            <line x1="100" y1="20" x2="100" y2="90" stroke={stroke} strokeWidth="3" />
            <polyline points="42,55 42,32 100,32 158,72" fill="none" stroke="#D97706" strokeWidth="2" />
            <line x1="42" y1="32" x2="158" y2="72" stroke="#7C3AED" strokeWidth="2" />
          </g>
        );
      case 'phys-ohm-circuit':
        return (
          <g>
            <rect x="42" y="28" width="116" height="54" rx="6" fill="none" stroke={muted} strokeWidth="2" />
            <rect x="78" y="20" width="44" height="16" rx="4" fill={stroke} />
            <circle cx="144" cy="28" r="4" fill="#D97706" />
            <circle cx="158" cy="55" r="4" fill="#D97706" />
            <text x="100" y="62" textAnchor="middle" fill={stroke} fontSize="11.5" fontWeight="700" fontFamily="monospace">I=U/R</text>
          </g>
        );
      case 'phys-electric-field':
        return (
          <g>
            <path d="M62 55 C 85 22, 115 22, 138 55" fill="none" stroke={stroke} strokeWidth="2" />
            <path d="M62 55 C 85 88, 115 88, 138 55" fill="none" stroke={stroke} strokeWidth="2" />
            <line x1="62" y1="55" x2="138" y2="55" stroke={stroke} strokeWidth="2" />
            <circle cx="62" cy="55" r="10.5" fill="#E11D48" />
            <circle cx="138" cy="55" r="10.5" fill="#2563EB" />
          </g>
        );
      case 'phys-doppler-effect':
        return (
          <g>
            {[16, 28, 40].map((r, i) => (
              <circle key={r} cx={110 - i * 16} cy="55" r={r} fill="none" stroke={stroke} strokeWidth="1.8" />
            ))}
            <circle cx="122" cy="55" r="5.5" fill="#E11D48" />
          </g>
        );
      case 'phys-kepler-orbit':
        return (
          <g>
            <ellipse cx="104" cy="55" rx="62" ry="34" fill={soft} stroke={muted} strokeWidth="1.8" />
            <circle cx="76" cy="55" r="11" fill="#D97706" />
            <circle cx="162" cy="45" r="6" fill={stroke} />
          </g>
        );

      case 'chem-ideal-gas':
        return (
          <g>
            <rect x="44" y="24" width="112" height="62" rx="6" fill={soft} stroke={muted} strokeWidth="2" />
            <rect x="120" y="24" width="10" height="62" fill={muted} />
            <circle cx="66" cy="44" r="4.5" fill={stroke} />
            <circle cx="94" cy="64" r="4.5" fill="#E11D48" />
            <circle cx="82" cy="38" r="4.5" fill={stroke} />
            <circle cx="104" cy="48" r="4.5" fill="#D97706" />
          </g>
        );
      case 'chem-acid-base-titration':
        return (
          <g>
            <rect x="52" y="34" width="38" height="52" rx="6" fill="rgba(236,72,153,0.3)" stroke={muted} strokeWidth="2" />
            <path d="M108 82 C 136 82, 134 28, 168 24" fill="none" stroke={stroke} strokeWidth="2.8" />
            <circle cx="136" cy="54" r="4.5" fill="#E11D48" />
            <text x="150" y="92" fill={stroke} fontSize="11.5" fontWeight="700" fontFamily="monospace">pH</text>
          </g>
        );
      case 'chem-collision-kinetics':
        return (
          <g>
            <circle cx="62" cy="44" r="9.5" fill="#2563EB" />
            <circle cx="96" cy="62" r="9.5" fill="#D97706" />
            <line x1="70" y1="48" x2="88" y2="57" stroke="#E11D48" strokeWidth="2.2" strokeDasharray="3 2" />
            <circle cx="142" cy="52" r="9" fill={stroke} />
            <circle cx="154" cy="52" r="9" fill={stroke} />
          </g>
        );
      case 'chem-equilibrium-lechatelier':
        return (
          <g>
            <rect x="42" y="30" width="52" height="52" rx="8" fill="rgba(59,130,246,0.22)" stroke="#2563EB" strokeWidth="1.8" />
            <rect x="108" y="30" width="52" height="52" rx="8" fill="rgba(234,88,12,0.45)" stroke="#EA580C" strokeWidth="1.8" />
            <text x="100" y="60" textAnchor="middle" fill="var(--rp-text)" fontSize="15" fontWeight="700">⇌</text>
          </g>
        );
      case 'chem-bohr-atom':
        return (
          <g>
            <circle cx="100" cy="55" r="16" fill="none" stroke={grid} strokeWidth="1.4" />
            <circle cx="100" cy="55" r="28" fill={soft} stroke={stroke} strokeWidth="1.6" />
            <circle cx="100" cy="55" r="40" fill="none" stroke={grid} strokeWidth="1.4" />
            <circle cx="100" cy="55" r="6" fill="#E11D48" />
            <circle cx="128" cy="55" r="4.5" fill="#2563EB" />
          </g>
        );
      case 'chem-galvanic-cell':
        return (
          <g>
            <rect x="40" y="42" width="44" height="44" rx="5" fill="rgba(148,163,184,0.2)" stroke={muted} strokeWidth="1.8" />
            <rect x="116" y="42" width="44" height="44" rx="5" fill="rgba(37,99,235,0.24)" stroke={muted} strokeWidth="1.8" />
            <path d="M56 42 L56 22 L144 22 L144 42" fill="none" stroke="#D97706" strokeWidth="2.4" />
            <circle cx="100" cy="22" r="9.5" fill="var(--rp-surface)" stroke={stroke} strokeWidth="2" />
          </g>
        );
      case 'chem-bonding-polarity':
        return (
          <g>
            <ellipse cx="110" cy="55" rx="58" ry="26" fill={soft} />
            <circle cx="70" cy="55" r="14" fill={stroke} />
            <circle cx="132" cy="55" r="14" fill="#E11D48" />
          </g>
        );
      case 'chem-phase-diagram':
        return (
          <g>
            <path d="M36 82 Q 70 76, 92 58 Q 124 44, 166 28" fill="none" stroke={stroke} strokeWidth="2.5" />
            <line x1="92" y1="58" x2="108" y2="20" stroke="#7C3AED" strokeWidth="2.2" />
            <circle cx="92" cy="58" r="5.5" fill="#E11D48" />
          </g>
        );
      case 'chem-enthalpy-energy':
        return (
          <g>
            <path d="M26 42 L60 42 Q 92 14, 124 72 L174 72" fill="none" stroke={stroke} strokeWidth="2.8" />
            <line x1="148" y1="42" x2="148" y2="72" stroke="#E11D48" strokeWidth="2.2" />
          </g>
        );
      case 'chem-radioactive-decay':
        return (
          <g>
            {[0, 1, 2, 3, 4].map((c) =>
              [0, 1, 2].map((r) => (
                <circle key={`${c}-${r}`} cx={42 + c * 14} cy={36 + r * 18} r="4.5" fill={(c + r) % 2 === 0 ? stroke : grid} />
              ))
            )}
            <path d="M118 26 Q 134 74, 174 82" fill="none" stroke="#E11D48" strokeWidth="2.5" />
          </g>
        );

      case 'bio-osmosis':
        return (
          <g>
            <ellipse cx="100" cy="55" rx="44" ry="30" fill={soft} stroke={stroke} strokeWidth="2.5" />
            <line x1="34" y1="55" x2="66" y2="55" stroke="#2563EB" strokeWidth="2.4" />
            <line x1="166" y1="55" x2="134" y2="55" stroke="#2563EB" strokeWidth="2.4" />
          </g>
        );
      case 'bio-enzyme-kinetics':
        return (
          <g>
            <path d="M74 55 L98 42 A 26 26 0 1 0 98 68 Z" fill={stroke} />
            <circle cx="132" cy="55" r="9.5" fill="#D97706" />
          </g>
        );
      case 'bio-photosynthesis':
        return (
          <g>
            <ellipse cx="92" cy="64" rx="38" ry="16" transform="rotate(-20 92 64)" fill="#059669" />
            <circle cx="116" cy="36" r="4" fill="#38BDF8" />
            <circle cx="128" cy="24" r="5" fill="#38BDF8" />
            <line x1="40" y1="22" x2="74" y2="52" stroke="#FBBF24" strokeWidth="2.5" />
          </g>
        );
      case 'bio-action-potential':
        return (
          <g>
            <polyline points="24,72 64,72 78,22 92,82 114,72 176,72" fill="none" stroke={stroke} strokeWidth="2.8" />
            <line x1="24" y1="58" x2="176" y2="58" stroke="#E11D48" strokeDasharray="4 3" strokeWidth="1.4" />
          </g>
        );
      case 'bio-predator-prey':
        return (
          <g>
            <path d="M24 68 Q 58 22, 92 68 T 160 68" fill="none" stroke="#059669" strokeWidth="2.5" />
            <path d="M40 68 Q 74 34, 108 68 T 176 68" fill="none" stroke={stroke} strokeWidth="2.5" />
          </g>
        );
      case 'bio-mendel-punnett':
        return (
          <g>
            <rect x="64" y="24" width="72" height="62" fill={soft} stroke={muted} strokeWidth="1.8" />
            <line x1="100" y1="24" x2="100" y2="86" stroke={muted} strokeWidth="1.5" />
            <line x1="64" y1="55" x2="136" y2="55" stroke={muted} strokeWidth="1.5" />
            <circle cx="82" cy="40" r="7" fill="#7C3AED" />
            <circle cx="118" cy="40" r="7" fill="#7C3AED" />
            <circle cx="82" cy="70" r="7" fill="#7C3AED" />
            <circle cx="118" cy="70" r="7" fill="#D97706" />
          </g>
        );
      case 'bio-dna-transcription':
        return (
          <g>
            <path d="M28 40 Q 64 26, 100 40 T 172 40" fill="none" stroke="#2563EB" strokeWidth="2.5" />
            <path d="M28 66 Q 64 80, 100 66 T 172 66" fill="none" stroke="#059669" strokeWidth="2.5" />
            <circle cx="76" cy="54" r="5" fill={stroke} />
            <circle cx="100" cy="54" r="5" fill="#D97706" />
            <circle cx="124" cy="54" r="5" fill="#7C3AED" />
          </g>
        );
      case 'bio-epidemic-sir':
        return (
          <g>
            <path d="M24 82 Q 62 24, 104 68 T 174 80" fill="none" stroke={stroke} strokeWidth="2.6" />
            <path d="M24 28 Q 74 30, 114 76 L 174 82" fill="none" stroke="#2563EB" strokeWidth="2.2" />
            <path d="M24 84 Q 82 82, 124 34 L 174 26" fill="none" stroke="#059669" strokeWidth="2.2" />
          </g>
        );
      case 'bio-natural-selection':
        return (
          <g>
            <rect x="34" y="24" width="60" height="62" rx="6" fill="#334155" />
            <rect x="106" y="24" width="60" height="62" rx="6" fill="#E2E8F0" />
            <ellipse cx="64" cy="55" rx="11" ry="6" fill="#1E293B" stroke="#94A3B8" />
            <ellipse cx="136" cy="55" rx="11" ry="6" fill="#F8FAFC" stroke="#94A3B8" />
          </g>
        );
      case 'bio-cardiac-circulation':
        return (
          <g>
            <polyline points="20,66 48,66 56,56 64,66 72,22 80,82 88,66 106,52 122,66 180,66" fill="none" stroke="#059669" strokeWidth="2.6" />
          </g>
        );

      // Probability & Geometry (10)
      case 'pg-unit-circle':
        return (
          <g>
            <circle cx="62" cy="55" r="28" fill={soft} stroke={stroke} strokeWidth="2.2" />
            <line x1="62" y1="55" x2="82" y2="35" stroke="#E11D48" strokeWidth="2" />
            <path d="M104 55 Q 124 22, 144 55 T 182 55" fill="none" stroke="#E11D48" strokeWidth="2.4" />
          </g>
        );
      case 'pg-galton-board':
        return (
          <g>
            {[16, 30, 52, 62, 46, 26, 14].map((h, i) => (
              <rect key={i} x={42 + i * 16} y={92 - h} width="12" height={h} fill={soft} stroke={stroke} strokeWidth="1.4" />
            ))}
            <path d="M40 82 Q 100 18, 160 82" fill="none" stroke="#E11D48" strokeWidth="2.2" />
          </g>
        );
      case 'pg-monte-carlo-pi':
        return (
          <g>
            <rect x="64" y="20" width="72" height="72" fill={soft} stroke={muted} strokeWidth="1.8" />
            <path d="M64 20 A 72 72 0 0 1 136 92" fill="none" stroke={stroke} strokeWidth="2.4" />
            <circle cx="82" cy="58" r="3" fill="#059669" />
            <circle cx="102" cy="70" r="3" fill="#059669" />
            <circle cx="122" cy="34" r="3" fill="#E11D48" />
            <text x="150" y="42" fill={stroke} fontSize="14" fontWeight="700" fontFamily="monospace">π</text>
          </g>
        );
      case 'pg-pythagoras':
        return (
          <g>
            <rect x="44" y="42" width="24" height="24" fill="rgba(5,150,105,0.28)" stroke="#059669" strokeWidth="1.8" />
            <rect x="68" y="66" width="32" height="32" fill="rgba(37,99,235,0.28)" stroke="#2563EB" strokeWidth="1.8" />
            <polygon points="68,66 68,42 100,66" fill="var(--rp-surface)" stroke={stroke} strokeWidth="2" />
            <text x="122" y="50" fill={stroke} fontSize="12" fontWeight="700" fontFamily="monospace">a²+b²=c²</text>
          </g>
        );
      case 'pg-conic-sections':
        return (
          <g>
            <ellipse cx="94" cy="55" rx="48" ry="26" fill={soft} stroke={stroke} strokeWidth="2.4" />
            <circle cx="68" cy="55" r="5" fill="#E11D48" />
            <line x1="158" y1="20" x2="158" y2="90" stroke="#D97706" strokeWidth="2" strokeDasharray="4 3" />
          </g>
        );
      case 'pg-linear-regression':
        return (
          <g>
            <line x1="28" y1="84" x2="174" y2="24" stroke={stroke} strokeWidth="2.5" />
            <circle cx="48" cy="74" r="4.5" fill="#059669" />
            <circle cx="80" cy="52" r="4.5" fill="#059669" />
            <circle cx="114" cy="56" r="4.5" fill="#059669" />
            <circle cx="148" cy="30" r="4.5" fill="#059669" />
            <text x="148" y="92" fill={stroke} fontSize="12" fontWeight="700" fontFamily="monospace">R²</text>
          </g>
        );
      case 'pg-matrix-transform':
        return (
          <g>
            <polygon points="58,82 114,82 142,32 86,32" fill={soft} stroke={stroke} strokeWidth="2.2" />
            <line x1="58" y1="82" x2="114" y2="82" stroke="#059669" strokeWidth="2.8" />
            <line x1="58" y1="82" x2="86" y2="32" stroke="#E11D48" strokeWidth="2.8" />
            <text x="146" y="88" fill={stroke} fontSize="11.5" fontWeight="700" fontFamily="monospace">det</text>
          </g>
        );
      case 'pg-law-large-numbers':
        return (
          <g>
            <line x1="24" y1="55" x2="176" y2="55" stroke="#059669" strokeDasharray="4 3" strokeWidth="1.8" />
            <polyline points="24,84 44,24 68,72 96,42 126,60 156,54 176,55" fill="none" stroke={stroke} strokeWidth="2.4" />
          </g>
        );
      case 'pg-random-walk':
        return (
          <g>
            <circle cx="100" cy="55" r="34" fill={soft} stroke="#059669" strokeDasharray="4 3" strokeWidth="1.6" />
            <polyline points="100,55 112,48 108,34 126,38 118,62 84,68" fill="none" stroke={stroke} strokeWidth="2.2" />
            <circle cx="84" cy="68" r="4.5" fill="#E11D48" />
          </g>
        );
      case 'pg-bayes-visual':
        return (
          <g>
            <rect x="64" y="22" width="18" height="66" fill="#059669" opacity="0.85" />
            <rect x="82" y="22" width="54" height="16" fill="#E11D48" opacity="0.75" />
            <rect x="82" y="38" width="54" height="50" fill={soft} />
            <rect x="64" y="22" width="72" height="66" fill="none" stroke={muted} strokeWidth="1.8" />
          </g>
        );

      // Astronomy & Earth (10)
      case 'as-moon-phases':
        return (
          <g>
            <circle cx="64" cy="55" r="22" fill="#38BDF8" />
            <circle cx="140" cy="55" r="22" fill="#1E293B" stroke="#94A3B8" />
            <path d="M140 33 A 22 22 0 0 1 140 77 A 10 22 0 0 0 140 33" fill="#F8FAFC" />
          </g>
        );
      case 'as-eclipse':
        return (
          <g>
            <circle cx="42" cy="55" r="20" fill="#FBBF24" />
            <polygon points="102,47 160,55 102,63" fill="#334155" />
            <circle cx="102" cy="55" r="8" fill="#E2E8F0" />
            <circle cx="158" cy="55" r="14" fill="#38BDF8" />
          </g>
        );
      case 'as-seasons-tilt':
        return (
          <g>
            <circle cx="46" cy="55" r="18" fill="#FBBF24" />
            <circle cx="136" cy="55" r="24" fill="#2563EB" />
            <line x1="122" y1="24" x2="150" y2="86" stroke="#F8FAFC" strokeWidth="2.2" />
            <text x="156" y="34" fill="#FDE047" fontSize="11" fontWeight="700" fontFamily="monospace">23.5°</text>
          </g>
        );
      case 'as-tides':
        return (
          <g>
            <ellipse cx="94" cy="55" rx="44" ry="28" fill="rgba(56,189,248,0.35)" stroke="#38BDF8" strokeWidth="2" />
            <circle cx="94" cy="55" r="20" fill="#0F766E" />
            <circle cx="164" cy="55" r="8" fill="#E2E8F0" />
          </g>
        );
      case 'as-greenhouse':
        return (
          <g>
            <rect x="0" y="36" width="200" height="22" fill="rgba(167,139,250,0.28)" />
            <rect x="0" y="84" width="200" height="26" fill="#065F46" />
            <line x1="48" y1="12" x2="72" y2="82" stroke="#FACC15" strokeWidth="2.2" />
            <polyline points="116,82 132,44 148,82" fill="none" stroke="#FB7185" strokeWidth="2.2" />
          </g>
        );
      case 'as-coriolis':
        return (
          <g>
            <circle cx="100" cy="55" r="36" fill={soft} stroke={stroke} strokeWidth="2" />
            <path d="M100 84 Q 104 54, 126 30" fill="none" stroke="#E11D48" strokeWidth="2.6" />
            <circle cx="126" cy="30" r="4.5" fill="#E11D48" />
          </g>
        );
      case 'as-black-hole':
        return (
          <g>
            <circle cx="110" cy="55" r="18" fill="#000" stroke="#F97316" strokeWidth="3" />
            <path d="M20 34 Q 104 34, 174 52" fill="none" stroke="#38BDF8" strokeWidth="2" />
            <path d="M20 76 Q 104 76, 174 58" fill="none" stroke="#38BDF8" strokeWidth="2" />
          </g>
        );
      case 'as-hr-diagram':
        return (
          <g>
            <line x1="42" y1="22" x2="156" y2="86" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
            <circle cx="54" cy="28" r="6" fill="#60A5FA" />
            <circle cx="100" cy="55" r="7" fill="#FACC15" />
            <circle cx="148" cy="34" r="10" fill="#EF4444" />
          </g>
        );
      case 'as-solar-system':
        return (
          <g>
            <circle cx="100" cy="55" r="18" fill="none" stroke="#334155" />
            <circle cx="100" cy="55" r="34" fill="none" stroke="#334155" />
            <circle cx="100" cy="55" r="9" fill="#FBBF24" />
            <circle cx="118" cy="55" r="4.5" fill="#38BDF8" />
            <circle cx="72" cy="36" r="4.5" fill="#EF4444" />
          </g>
        );
      case 'as-seismic-waves':
        return (
          <g>
            <circle cx="100" cy="55" r="36" fill="#9A3412" />
            <circle cx="100" cy="55" r="18" fill="#F59E0B" />
            <line x1="100" y1="19" x2="132" y2="74" stroke="#38BDF8" strokeWidth="1.8" />
            <line x1="100" y1="19" x2="68" y2="74" stroke="#38BDF8" strokeWidth="1.8" />
          </g>
        );
      case 'calc-newton-raphson':
        return (
          <g>
            <path d="M26 86 Q 108 72, 166 20" fill="none" stroke={stroke} strokeWidth="2.6" />
            <line x1="146" y1="36" x2="96" y2="86" stroke="#E11D48" strokeWidth="2" />
            <circle cx="146" cy="36" r="4.5" fill="#D97706" />
            <circle cx="96" cy="86" r="4.5" fill="#E11D48" />
            <text x="136" y="90" fill={stroke} fontSize="11" fontWeight="700" fontFamily="monospace">xₙ₊₁</text>
          </g>
        );
      case 'calc-lorenz-chaos':
        return (
          <g>
            <ellipse cx="76" cy="54" rx="34" ry="26" transform="rotate(-24 76 54)" fill="none" stroke={stroke} strokeWidth="2" />
            <ellipse cx="124" cy="56" rx="34" ry="26" transform="rotate(24 124 56)" fill="none" stroke="#E11D48" strokeWidth="2" />
            <circle cx="76" cy="54" r="4" fill={stroke} />
            <circle cx="124" cy="56" r="4" fill="#E11D48" />
          </g>
        );
      case 'phys-lorentz-force':
        return (
          <g>
            <circle cx="100" cy="55" r="30" fill="none" stroke={stroke} strokeWidth="2.4" strokeDasharray="5 3" />
            <circle cx="130" cy="55" r="5.5" fill="#E11D48" />
            <line x1="130" y1="55" x2="104" y2="55" stroke="#E11D48" strokeWidth="2" />
            <text x="148" y="24" fill={stroke} fontSize="11.5" fontWeight="700" fontFamily="monospace">qv×B</text>
          </g>
        );
      case 'phys-elastic-collision':
        return (
          <g>
            <line x1="22" y1="78" x2="178" y2="78" stroke={muted} strokeWidth="2" />
            <rect x="44" y="48" width="38" height="26" rx="5" fill="#2563EB" />
            <rect x="112" y="48" width="38" height="26" rx="5" fill="#E11D48" />
            <line x1="84" y1="60" x2="108" y2="60" stroke="#D97706" strokeWidth="2.4" />
          </g>
        );
      case 'chem-molecular-vsepr':
        return (
          <g>
            <line x1="100" y1="56" x2="62" y2="78" stroke={muted} strokeWidth="3" />
            <line x1="100" y1="56" x2="138" y2="78" stroke={muted} strokeWidth="3" />
            <line x1="100" y1="56" x2="100" y2="24" stroke={muted} strokeWidth="3" />
            <circle cx="100" cy="56" r="12" fill="#E11D48" />
            <circle cx="62" cy="78" r="8" fill="#2563EB" />
            <circle cx="138" cy="78" r="8" fill="#2563EB" />
            <circle cx="100" cy="24" r="8" fill="#2563EB" />
          </g>
        );
      case 'chem-electrolysis':
        return (
          <g>
            <rect x="52" y="34" width="96" height="58" rx="6" fill={soft} stroke={stroke} strokeWidth="2" />
            <rect x="70" y="22" width="12" height="54" fill="#475569" />
            <rect x="118" y="22" width="12" height="54" fill="#D97706" />
            <circle cx="94" cy="64" r="4" fill="#2563EB" />
            <circle cx="106" cy="52" r="4" fill="#059669" />
          </g>
        );
      case 'bio-mitosis-cycle':
        return (
          <g>
            <ellipse cx="100" cy="55" rx="64" ry="30" fill={soft} stroke={stroke} strokeWidth="2.2" />
            <path d="M68 42 L78 68 M78 42 L68 68" stroke="#E11D48" strokeWidth="2.6" />
            <path d="M122 42 L132 68 M132 42 L122 68" stroke="#2563EB" strokeWidth="2.6" />
          </g>
        );
      case 'bio-hardy-weinberg':
        return (
          <g>
            <rect x="44" y="24" width="24" height="66" fill="#2563EB" />
            <rect x="88" y="24" width="24" height="44" fill="#059669" />
            <rect x="88" y="68" width="24" height="22" fill="#E11D48" />
            <rect x="132" y="24" width="24" height="66" fill="#059669" />
            <text x="150" y="20" fill={stroke} fontSize="11" fontWeight="700" fontFamily="monospace">p²+2pq</text>
          </g>
        );
      case 'pg-markov-chain':
        return (
          <g>
            <line x1="62" y1="68" x2="100" y2="28" stroke={muted} strokeWidth="1.8" />
            <line x1="100" y1="28" x2="138" y2="68" stroke={stroke} strokeWidth="2.2" />
            <line x1="138" y1="68" x2="62" y2="68" stroke={muted} strokeWidth="1.8" />
            <circle cx="100" cy="28" r="12" fill="#D97706" />
            <circle cx="62" cy="68" r="11" fill={soft} stroke={stroke} strokeWidth="2" />
            <circle cx="138" cy="68" r="11" fill={soft} stroke={stroke} strokeWidth="2" />
          </g>
        );
      case 'pg-voronoi-delaunay':
        return (
          <g>
            <polygon points="36,24 108,24 88,62 36,78" fill={soft} stroke={stroke} strokeWidth="1.8" />
            <polygon points="108,24 166,24 166,78 88,62" fill="rgba(217,119,6,0.16)" stroke={stroke} strokeWidth="1.8" />
            <circle cx="72" cy="46" r="4.5" fill={stroke} />
            <circle cx="134" cy="50" r="4.5" fill="#E11D48" />
          </g>
        );
      case 'as-exoplanet-transit':
        return (
          <g>
            <circle cx="100" cy="42" r="24" fill="#FBBF24" />
            <circle cx="94" cy="42" r="7" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.4" />
            <polyline points="26,80 70,80 80,92 120,92 130,80 174,80" fill="none" stroke="#38BDF8" strokeWidth="2.2" />
          </g>
        );
      case 'as-hubble-expansion':
        return (
          <g>
            <line x1="100" y1="55" x2="54" y2="30" stroke="#38BDF8" strokeWidth="1.8" />
            <line x1="100" y1="55" x2="150" y2="32" stroke="#FBBF24" strokeWidth="1.8" />
            <line x1="100" y1="55" x2="144" y2="82" stroke="#FB7185" strokeWidth="1.8" />
            <circle cx="100" cy="55" r="7" fill="#34D399" />
            <circle cx="54" cy="30" r="5" fill="#38BDF8" />
            <circle cx="150" cy="32" r="6" fill="#FB7185" />
          </g>
        );
      case 'cs-sorting-race':
        return (
          <g>
            {[24, 52, 34, 72, 46, 84].map((h, i) => (
              <rect key={i} x={30 + i * 24} y={92 - h} width="16" height={h} rx="3" fill={i === 3 ? '#E11D48' : soft} stroke={stroke} strokeWidth="1.5" />
            ))}
          </g>
        );
      case 'cs-binary-search':
        return (
          <g>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <rect key={i} x={24 + i * 26} y="44" width="22" height="26" rx="4" fill={i === 3 ? '#D97706' : i >= 2 ? soft : 'none'} stroke={stroke} strokeWidth="1.6" />
            ))}
            <text x="26" y="92" fill={stroke} fontSize="11.5" fontWeight="700" fontFamily="monospace">log₂ n</text>
          </g>
        );
      case 'cs-pathfinding-bfs':
        return (
          <g>
            <rect x="34" y="24" width="132" height="64" rx="6" fill={soft} stroke={grid} strokeWidth="1.4" />
            <polyline points="48,74 78,74 78,40 148,40" fill="none" stroke="#D97706" strokeWidth="3" />
            <circle cx="48" cy="74" r="6" fill="#059669" />
            <circle cx="148" cy="40" r="6" fill="#E11D48" />
          </g>
        );
      case 'cs-bst-traversal':
        return (
          <g>
            <line x1="100" y1="28" x2="62" y2="62" stroke={muted} strokeWidth="2" />
            <line x1="100" y1="28" x2="138" y2="62" stroke={muted} strokeWidth="2" />
            <circle cx="100" cy="28" r="11" fill={stroke} />
            <circle cx="62" cy="62" r="10" fill={soft} stroke={stroke} strokeWidth="2" />
            <circle cx="138" cy="62" r="10" fill="#D97706" />
          </g>
        );
      case 'cs-logic-gates':
        return (
          <g>
            <line x1="26" y1="42" x2="72" y2="42" stroke="#059669" strokeWidth="2.6" />
            <line x1="26" y1="68" x2="72" y2="68" stroke="#059669" strokeWidth="2.6" />
            <rect x="72" y="30" width="56" height="50" rx="8" fill={soft} stroke={stroke} strokeWidth="2" />
            <line x1="128" y1="55" x2="174" y2="55" stroke="#D97706" strokeWidth="2.8" />
            <text x="100" y="59" textAnchor="middle" fill={stroke} fontSize="12" fontWeight="700" fontFamily="monospace">XOR</text>
          </g>
        );
      case 'cs-perceptron':
        return (
          <g>
            <line x1="28" y1="86" x2="170" y2="24" stroke={stroke} strokeWidth="2.6" />
            <circle cx="64" cy="40" r="6" fill="#2563EB" />
            <circle cx="88" cy="30" r="6" fill="#2563EB" />
            <circle cx="122" cy="74" r="6" fill="#E11D48" />
            <circle cx="148" cy="60" r="6" fill="#E11D48" />
          </g>
        );
      case 'cs-kmeans-cluster':
        return (
          <g>
            <circle cx="62" cy="40" r="18" fill={soft} stroke="#2563EB" strokeWidth="1.5" />
            <circle cx="138" cy="44" r="18" fill="rgba(5,150,105,0.16)" stroke="#059669" strokeWidth="1.5" />
            <circle cx="96" cy="76" r="16" fill="rgba(225,29,72,0.16)" stroke="#E11D48" strokeWidth="1.5" />
            <circle cx="62" cy="40" r="4.5" fill="#2563EB" />
            <circle cx="138" cy="44" r="4.5" fill="#059669" />
            <circle cx="96" cy="76" r="4.5" fill="#E11D48" />
          </g>
        );
      case 'cs-game-of-life':
        return (
          <g>
            <rect x="64" y="30" width="22" height="22" fill={stroke} />
            <rect x="88" y="54" width="22" height="22" fill={stroke} />
            <rect x="112" y="30" width="22" height="22" fill={stroke} />
            <rect x="112" y="54" width="22" height="22" fill={stroke} />
            <rect x="88" y="76" width="22" height="16" fill={soft} stroke={stroke} strokeWidth="1.2" />
          </g>
        );
      case 'cs-hash-table':
        return (
          <g>
            {[0, 1, 2, 3].map((i) => (
              <g key={i}>
                <rect x={36 + i * 34} y="28" width="26" height="18" rx="4" fill={soft} stroke={stroke} strokeWidth="1.5" />
                <rect x={36 + i * 34} y="54" width="26" height="22" rx="4" fill={i === 1 ? '#D97706' : stroke} />
              </g>
            ))}
          </g>
        );
      case 'cs-huffman-coding':
        return (
          <g>
            <line x1="100" y1="24" x2="64" y2="54" stroke={muted} strokeWidth="2" />
            <line x1="100" y1="24" x2="136" y2="54" stroke={muted} strokeWidth="2" />
            <line x1="136" y1="54" x2="114" y2="82" stroke={muted} strokeWidth="2" />
            <line x1="136" y1="54" x2="158" y2="82" stroke={muted} strokeWidth="2" />
            <circle cx="64" cy="54" r="10" fill={stroke} />
            <circle cx="114" cy="82" r="9" fill="#059669" />
            <circle cx="158" cy="82" r="9" fill="#E11D48" />
          </g>
        );
      case 'cs-recursion-fractal':
        return (
          <g>
            <line x1="100" y1="90" x2="100" y2="56" stroke={stroke} strokeWidth="4" />
            <line x1="100" y1="56" x2="74" y2="34" stroke={stroke} strokeWidth="2.8" />
            <line x1="100" y1="56" x2="126" y2="34" stroke={stroke} strokeWidth="2.8" />
            <line x1="74" y1="34" x2="58" y2="20" stroke="#059669" strokeWidth="2" />
            <line x1="74" y1="34" x2="86" y2="20" stroke="#059669" strokeWidth="2" />
            <line x1="126" y1="34" x2="114" y2="20" stroke="#059669" strokeWidth="2" />
            <line x1="126" y1="34" x2="142" y2="20" stroke="#059669" strokeWidth="2" />
          </g>
        );
      case 'cs-fsm-traffic':
        return (
          <g>
            <circle cx="60" cy="44" r="14" fill="#10B981" />
            <circle cx="140" cy="44" r="14" fill="#F59E0B" />
            <circle cx="100" cy="80" r="14" fill="#EF4444" />
            <line x1="76" y1="44" x2="124" y2="44" stroke={muted} strokeWidth="2" />
          </g>
        );
      case 'eng-rc-circuit':
        return (
          <g>
            <path d="M28 84 C 52 34, 96 28, 174 26" fill="none" stroke={stroke} strokeWidth="2.8" />
            <line x1="68" y1="88" x2="68" y2="28" stroke="#059669" strokeWidth="1.6" strokeDasharray="4 3" />
            <text x="148" y="88" fill={stroke} fontSize="11.5" fontWeight="700" fontFamily="monospace">τ=RC</text>
          </g>
        );
      case 'eng-rlc-ac':
        return (
          <g>
            <line x1="42" y1="78" x2="102" y2="78" stroke="#059669" strokeWidth="2.4" />
            <line x1="42" y1="78" x2="42" y2="28" stroke="#2563EB" strokeWidth="2.4" />
            <line x1="42" y1="78" x2="102" y2="28" stroke="#E11D48" strokeWidth="2.8" />
            <path d="M116 55 Q 134 24, 150 55 T 180 55" fill="none" stroke={stroke} strokeWidth="2.4" />
          </g>
        );
      case 'eng-diode-rectifier':
        return (
          <g>
            <path d="M26 76 Q 58 24, 90 76 Q 122 24, 154 76" fill="none" stroke={stroke} strokeWidth="2.6" />
            <line x1="24" y1="76" x2="174" y2="76" stroke={muted} strokeWidth="1.4" />
          </g>
        );
      case 'eng-pwm-motor':
        return (
          <g>
            <polyline points="24,78 24,34 62,34 62,78 96,78 96,34 134,34 134,78 174,78" fill="none" stroke={stroke} strokeWidth="2.6" />
            <line x1="24" y1="54" x2="174" y2="54" stroke="#E11D48" strokeWidth="1.8" strokeDasharray="4 3" />
          </g>
        );
      case 'eng-pid-controller':
        return (
          <g>
            <line x1="26" y1="42" x2="174" y2="42" stroke="#059669" strokeWidth="1.8" strokeDasharray="4 3" />
            <path d="M26 84 C 52 16, 78 62, 110 38 T 174 42" fill="none" stroke={stroke} strokeWidth="2.8" />
          </g>
        );
      case 'eng-gear-train':
        return (
          <g>
            <circle cx="72" cy="54" r="24" fill={soft} stroke="#2563EB" strokeWidth="3.5" strokeDasharray="7 4" />
            <circle cx="122" cy="58" r="18" fill={soft} stroke={stroke} strokeWidth="3.5" strokeDasharray="6 4" />
            <circle cx="72" cy="54" r="6" fill="#2563EB" />
            <circle cx="122" cy="58" r="5" fill={stroke} />
          </g>
        );
      case 'eng-lever-pulley':
        return (
          <g>
            <polygon points="100,56 86,84 114,84" fill={stroke} />
            <line x1="34" y1="54" x2="166" y2="54" stroke={muted} strokeWidth="4" />
            <rect x="44" y="34" width="22" height="20" rx="3" fill="#2563EB" />
            <rect x="136" y="40" width="16" height="14" rx="3" fill="#E11D48" />
          </g>
        );
      case 'eng-bernoulli-venturi':
        return (
          <g>
            <path d="M28 32 Q 100 50, 172 32 L172 78 Q 100 60, 28 78 Z" fill={soft} stroke={stroke} strokeWidth="2" />
            <circle cx="100" cy="55" r="4.5" fill="#E11D48" />
          </g>
        );
      case 'eng-airfoil-lift':
        return (
          <g>
            <path d="M46 62 Q 94 34, 156 58 Q 100 66, 46 62 Z" fill={soft} stroke={stroke} strokeWidth="2.2" />
            <line x1="100" y1="52" x2="100" y2="20" stroke="#059669" strokeWidth="2.4" />
          </g>
        );
      case 'eng-heat-conduction':
        return (
          <g>
            <rect x="28" y="38" width="36" height="34" fill="#EF4444" />
            <rect x="64" y="38" width="36" height="34" fill="#F97316" />
            <rect x="100" y="38" width="36" height="34" fill="#FACC15" />
            <rect x="136" y="38" width="36" height="34" fill="#3B82F6" />
          </g>
        );
      case 'eng-carnot-engine':
        return (
          <g>
            <path d="M46 32 Q 90 36, 138 56 Q 152 72, 148 80 Q 100 78, 56 64 Z" fill={soft} stroke={stroke} strokeWidth="2.4" />
            <text x="148" y="28" fill={stroke} fontSize="11.5" fontWeight="700" fontFamily="monospace">P–V</text>
          </g>
        );
      case 'eng-beam-bending':
        return (
          <g>
            <path d="M28 46 Q 100 72, 172 46" fill="none" stroke={stroke} strokeWidth="4" />
            <line x1="100" y1="20" x2="100" y2="54" stroke="#E11D48" strokeWidth="2.6" />
            <polygon points="32,48 24,64 40,64" fill={muted} />
            <polygon points="168,48 160,64 176,64" fill={muted} />
          </g>
        );
      case 'qm-double-slit':
        return (
          <g>
            <rect x="78" y="20" width="6" height="22" fill="#64748B" />
            <rect x="78" y="48" width="6" height="14" fill="#64748B" />
            <rect x="78" y="68" width="6" height="22" fill="#64748B" />
            {[20, 36, 52].map((r) => (
              <circle key={r} cx="84" cy="45" r={r} fill="none" stroke="#38BDF8" strokeWidth="1.2" opacity="0.6" />
            ))}
            {[20, 36, 52].map((r) => (
              <circle key={r} cx="84" cy="65" r={r} fill="none" stroke="#38BDF8" strokeWidth="1.2" opacity="0.6" />
            ))}
            <rect x="156" y="22" width="6" height="66" fill="#34D399" />
          </g>
        );
      case 'qm-photoelectric':
        return (
          <g>
            <rect x="44" y="24" width="12" height="62" fill="#94A3B8" />
            <line x1="112" y1="16" x2="58" y2="54" stroke="#A855F7" strokeWidth="4" />
            <circle cx="96" cy="46" r="4.5" fill="#38BDF8" />
            <circle cx="128" cy="56" r="4.5" fill="#38BDF8" />
            <circle cx="154" cy="42" r="4.5" fill="#38BDF8" />
          </g>
        );
      case 'qm-wave-well':
        return (
          <g>
            <polyline points="42,22 42,88 158,88 158,22" fill="none" stroke="#60A5FA" strokeWidth="2.4" />
            <path d="M42 56 Q 71 20, 100 56 T 158 56" fill="none" stroke="#34D399" strokeWidth="2.8" />
          </g>
        );
      case 'qm-tunneling':
        return (
          <g>
            <rect x="88" y="24" width="26" height="64" fill="rgba(244,63,94,0.28)" stroke="#FB7185" strokeWidth="1.8" />
            <path d="M20 56 Q 36 28, 52 56 T 88 56 L 114 66 Q 134 54, 152 66 T 182 66" fill="none" stroke="#38BDF8" strokeWidth="2.4" />
          </g>
        );
      case 'qm-heisenberg':
        return (
          <g>
            <path d="M26 50 Q 92 50, 100 18 Q 108 50, 174 50" fill="none" stroke="#38BDF8" strokeWidth="2.4" />
            <path d="M26 92 Q 100 54, 174 92" fill="none" stroke="#F472B6" strokeWidth="2.4" />
          </g>
        );
      case 'qm-bloch-sphere':
        return (
          <g>
            <circle cx="100" cy="55" r="32" fill="none" stroke="#475569" strokeWidth="2" />
            <ellipse cx="100" cy="55" rx="32" ry="11" fill="none" stroke="#60A5FA" strokeWidth="1.3" strokeDasharray="3 3" />
            <line x1="100" y1="55" x2="122" y2="30" stroke="#38BDF8" strokeWidth="2.8" />
            <circle cx="122" cy="30" r="5" fill="#FBBF24" />
          </g>
        );
      case 'qm-time-dilation':
        return (
          <g>
            <line x1="56" y1="26" x2="56" y2="84" stroke="#38BDF8" strokeWidth="2.2" strokeDasharray="4 3" />
            <polyline points="104,26 134,84 164,26" fill="none" stroke="#FBBF24" strokeWidth="2.4" />
            <circle cx="56" cy="52" r="5" fill="#38BDF8" />
            <circle cx="134" cy="84" r="5" fill="#FBBF24" />
          </g>
        );
      case 'qm-length-contraction':
        return (
          <g>
            <rect x="34" y="26" width="132" height="20" rx="5" fill="rgba(56,189,248,0.22)" stroke="#38BDF8" strokeWidth="2" />
            <rect x="64" y="64" width="72" height="20" rx="5" fill="rgba(251,113,133,0.26)" stroke="#FB7185" strokeWidth="2" />
          </g>
        );
      case 'qm-nuclear-fission':
        return (
          <g>
            <circle cx="70" cy="55" r="14" fill="#38BDF8" />
            <circle cx="132" cy="34" r="9" fill="#F59E0B" />
            <circle cx="132" cy="76" r="9" fill="#34D399" />
            <line x1="86" y1="50" x2="120" y2="38" stroke="#F8FAFC" strokeWidth="1.8" />
            <line x1="86" y1="60" x2="120" y2="72" stroke="#F8FAFC" strokeWidth="1.8" />
          </g>
        );
      case 'qm-blackbody':
        return (
          <g>
            <path d="M26 88 Q 74 14, 174 82" fill="none" stroke="#FEF08A" strokeWidth="2.8" />
            <path d="M46 24 Q 76 68, 174 86" fill="none" stroke="#FB7185" strokeWidth="1.6" strokeDasharray="4 3" />
          </g>
        );
      case 'qm-spin-stern-gerlach':
        return (
          <g>
            <rect x="74" y="24" width="24" height="18" fill="#EF4444" />
            <rect x="74" y="68" width="24" height="18" fill="#3B82F6" />
            <path d="M28 55 Q 92 55, 162 32" fill="none" stroke="#38BDF8" strokeWidth="2.4" />
            <path d="M28 55 Q 92 55, 162 78" fill="none" stroke="#F472B6" strokeWidth="2.4" />
          </g>
        );
      case 'qm-laser-cavity':
        return (
          <g>
            <rect x="40" y="26" width="6" height="58" fill="#94A3B8" />
            <rect x="134" y="26" width="6" height="58" fill="#38BDF8" />
            <line x1="46" y1="55" x2="184" y2="55" stroke="#F43F5E" strokeWidth="5" />
            <circle cx="76" cy="42" r="4.5" fill="#FB7185" />
            <circle cx="104" cy="68" r="4.5" fill="#FB7185" />
          </g>
        );
      case 'fin-supply-demand':
        return (
          <g>
            <line x1="36" y1="24" x2="164" y2="88" stroke="#2563EB" strokeWidth="2.6" />
            <line x1="36" y1="88" x2="164" y2="24" stroke={stroke} strokeWidth="2.6" />
            <circle cx="100" cy="56" r="5.5" fill="#D97706" />
          </g>
        );
      case 'fin-compound-interest':
        return (
          <g>
            {[14, 22, 34, 52, 74].map((h, i) => (
              <rect key={i} x={34 + i * 28} y={90 - h} width="18" height={h} rx="3" fill={i === 4 ? stroke : soft} stroke={stroke} strokeWidth="1.5" />
            ))}
          </g>
        );
      case 'fin-prisoners-dilemma':
        return (
          <g>
            <rect x="52" y="24" width="46" height="32" fill={soft} stroke={stroke} strokeWidth="1.6" />
            <rect x="102" y="24" width="46" height="32" fill="none" stroke={grid} strokeWidth="1.5" />
            <rect x="52" y="60" width="46" height="32" fill="none" stroke={grid} strokeWidth="1.5" />
            <rect x="102" y="60" width="46" height="32" fill="rgba(217,119,6,0.22)" stroke="#D97706" strokeWidth="2.2" />
          </g>
        );
      case 'fin-portfolio-frontier':
        return (
          <g>
            <path d="M58 84 Q 38 56, 152 24" fill="none" stroke={stroke} strokeWidth="2.8" />
            <circle cx="88" cy="48" r="6" fill="#D97706" />
            <circle cx="152" cy="24" r="4.5" fill="#E11D48" />
          </g>
        );
      case 'fin-inflation-cpi':
        return (
          <g>
            <path d="M28 54 Q 96 48, 172 24" fill="none" stroke="#059669" strokeWidth="2.6" />
            <path d="M28 54 Q 96 68, 172 88" fill="none" stroke="#E11D48" strokeWidth="2.6" />
          </g>
        );
      case 'fin-gini-lorenz':
        return (
          <g>
            <line x1="42" y1="88" x2="158" y2="24" stroke={muted} strokeWidth="1.8" strokeDasharray="4 3" />
            <path d="M42 88 Q 124 84, 158 24" fill={soft} stroke={stroke} strokeWidth="2.6" />
          </g>
        );
      case 'fin-central-limit':
        return (
          <g>
            {[12, 26, 52, 70, 50, 26, 12].map((h, i) => (
              <rect key={i} x={30 + i * 20} y={90 - h} width="15" height={h} fill={soft} stroke={stroke} strokeWidth="1.2" />
            ))}
            <path d="M28 88 Q 100 6, 172 88" fill="none" stroke="#E11D48" strokeWidth="2.2" />
          </g>
        );
      case 'fin-ab-testing':
        return (
          <g>
            <path d="M24 88 Q 76 16, 128 88" fill="none" stroke="#2563EB" strokeWidth="2.6" />
            <path d="M72 88 Q 124 16, 176 88" fill="none" stroke={stroke} strokeWidth="2.6" />
          </g>
        );
      case 'fin-pca-2d':
        return (
          <g>
            <ellipse cx="100" cy="56" rx="64" ry="20" transform="rotate(-24 100 56)" fill={soft} stroke={grid} strokeWidth="1.4" />
            <line x1="56" y1="76" x2="144" y2="36" stroke="#E11D48" strokeWidth="2.8" />
            <line x1="92" y1="40" x2="108" y2="72" stroke="#059669" strokeWidth="2.2" />
          </g>
        );
      case 'fin-overfitting':
        return (
          <g>
            <path d="M24 72 Q 100 22, 176 72" fill="none" stroke="#059669" strokeWidth="2" strokeDasharray="4 3" />
            <path d="M24 74 C 46 22, 68 92, 94 34 S 146 86, 176 30" fill="none" stroke="#E11D48" strokeWidth="2.4" />
          </g>
        );
      case 'fin-monty-hall':
        return (
          <g>
            <rect x="34" y="26" width="36" height="58" rx="5" fill={soft} stroke="#D97706" strokeWidth="2.2" />
            <rect x="82" y="26" width="36" height="58" rx="5" fill={soft} stroke={stroke} strokeWidth="2" />
            <rect x="130" y="26" width="36" height="58" rx="5" fill="none" stroke="#E11D48" strokeWidth="1.8" strokeDasharray="4 3" />
          </g>
        );
      case 'fin-queue-theory':
        return (
          <g>
            {[42, 64, 86, 108].map((x) => (
              <circle key={x} cx={x} cy="56" r="7" fill="#2563EB" />
            ))}
            <rect x="132" y="34" width="38" height="44" rx="7" fill={stroke} />
          </g>
        );
      case 'ai-perceptron':
        return (
          <g>
            <line x1="34" y1="88" x2="166" y2="26" stroke={stroke} strokeWidth="2.6" />
            {[50, 74, 64].map((x, i) => (
              <circle key={i} cx={x} cy={36 + i * 14} r="5.5" fill={stroke} />
            ))}
            {[126, 148, 136].map((x, i) => (
              <circle key={i} cx={x} cy={62 + i * 11} r="5.5" fill="#2563EB" />
            ))}
          </g>
        );
      case 'ai-backprop':
        return (
          <g>
            <line x1="42" y1="38" x2="100" y2="30" stroke="#059669" strokeWidth="2" />
            <line x1="42" y1="74" x2="100" y2="80" stroke="#059669" strokeWidth="2" />
            <line x1="100" y1="30" x2="158" y2="56" stroke="#E11D48" strokeWidth="2.6" />
            <line x1="100" y1="80" x2="158" y2="56" stroke="#E11D48" strokeWidth="2.2" />
            <circle cx="42" cy="38" r="8" fill="#2563EB" />
            <circle cx="42" cy="74" r="8" fill="#2563EB" />
            <circle cx="100" cy="30" r="9" fill={soft} stroke={stroke} strokeWidth="2" />
            <circle cx="100" cy="80" r="9" fill={soft} stroke={stroke} strokeWidth="2" />
            <circle cx="158" cy="56" r="10" fill="#E11D48" />
          </g>
        );
      case 'ai-attention':
        return (
          <g>
            {[0, 1, 2, 3].map((r) =>
              [0, 1, 2, 3].map((c) => (
                <rect
                  key={`${r}-${c}`}
                  x={32 + c * 18}
                  y={28 + r * 15}
                  width="15"
                  height="12"
                  rx="2.5"
                  fill={stroke}
                  opacity={r === 2 && c === 1 ? 0.95 : r === c ? 0.65 : 0.16}
                />
              ))
            )}
            <path d="M124 80 Q 150 28, 174 80" fill="none" stroke="#D97706" strokeWidth="2.6" />
            <circle cx="124" cy="80" r="5" fill={stroke} />
            <circle cx="174" cy="80" r="5" fill="#D97706" />
          </g>
        );
      case 'ai-cnn-kernel':
        return (
          <g>
            <rect x="30" y="30" width="54" height="54" rx="4" fill={soft} stroke={grid} strokeWidth="1.5" />
            <rect x="42" y="40" width="26" height="26" rx="2" fill="none" stroke="#D97706" strokeWidth="2.2" />
            <line x1="90" y1="57" x2="112" y2="57" stroke={muted} strokeWidth="2" />
            <rect x="120" y="34" width="46" height="46" rx="4" fill={stroke} opacity="0.24" stroke={stroke} strokeWidth="2" />
            <rect x="134" y="48" width="14" height="14" rx="2" fill={stroke} />
          </g>
        );
      case 'ai-activations':
        return (
          <g>
            <line x1="26" y1="78" x2="174" y2="78" stroke={grid} strokeWidth="1.4" />
            <path d="M28 78 L98 78 L166 24" fill="none" stroke={stroke} strokeWidth="2.8" />
            <path d="M28 76 C 72 76, 98 54, 166 28" fill="none" stroke="#D97706" strokeWidth="2" strokeDasharray="4 3" />
          </g>
        );
      case 'ai-softmax-temp':
        return (
          <g>
            {[62, 36, 20, 12, 8].map((h, i) => (
              <rect
                key={i}
                x={30 + i * 28}
                y={90 - h}
                width="20"
                height={h}
                rx="3"
                fill={i < 2 ? stroke : soft}
                stroke={stroke}
                strokeWidth="1.4"
              />
            ))}
          </g>
        );
      case 'ai-bias-variance':
        return (
          <g>
            <path d="M24 68 Q 100 18, 176 68" fill="none" stroke="#059669" strokeWidth="2" strokeDasharray="4 3" />
            <path d="M24 72 C 52 24, 78 90, 102 36 S 148 86, 176 34" fill="none" stroke={stroke} strokeWidth="2.6" />
          </g>
        );
      case 'ai-dropout':
        return (
          <g>
            {[38, 66].map((y) => (
              <circle key={y} cx="46" cy={y} r="7" fill="#2563EB" />
            ))}
            <circle cx="100" cy="34" r="8" fill={stroke} />
            <circle cx="100" cy="60" r="8" fill="none" stroke="#E11D48" strokeWidth="2" strokeDasharray="3 2" />
            <circle cx="100" cy="86" r="8" fill={stroke} />
            <circle cx="154" cy="58" r="8" fill="#059669" />
            <line x1="53" y1="38" x2="92" y2="34" stroke={stroke} strokeWidth="1.8" />
            <line x1="108" y1="34" x2="146" y2="56" stroke={stroke} strokeWidth="1.8" />
            <line x1="108" y1="86" x2="146" y2="60" stroke={stroke} strokeWidth="1.8" />
          </g>
        );
      case 'ai-qlearning':
        return (
          <g>
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => (
                <rect
                  key={`${r}-${c}`}
                  x={52 + c * 32}
                  y={24 + r * 22}
                  width="28"
                  height="19"
                  rx="3"
                  fill={r === 0 && c === 2 ? '#059669' : r === 1 && c === 1 ? '#E11D48' : soft}
                  stroke={grid}
                  strokeWidth="1.2"
                />
              ))
            )}
            <circle cx="66" cy="78" r="6" fill="#D97706" />
          </g>
        );
      case 'ai-svm-margin':
        return (
          <g>
            <line x1="32" y1="88" x2="168" y2="26" stroke={stroke} strokeWidth="2.6" />
            <line x1="22" y1="74" x2="152" y2="16" stroke="#D97706" strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1="48" y1="98" x2="178" y2="38" stroke="#D97706" strokeWidth="1.5" strokeDasharray="4 3" />
            <circle cx="84" cy="46" r="6.5" fill="#D97706" />
            <circle cx="116" cy="66" r="6.5" fill="#D97706" />
          </g>
        );
      case 'ai-autoencoder':
        return (
          <g>
            <polygon points="34,26 92,46 92,66 34,86" fill={soft} stroke={stroke} strokeWidth="1.8" />
            <polygon points="166,26 108,46 108,66 166,86" fill={soft} stroke="#059669" strokeWidth="1.8" />
            <circle cx="100" cy="56" r="7" fill="#D97706" />
          </g>
        );
      case 'ai-diffusion':
        return (
          <g>
            {[36, 48, 42, 58, 66, 52].map((x, i) => (
              <circle key={i} cx={x} cy={32 + (i % 3) * 20} r="3.5" fill={muted} />
            ))}
            <line x1="80" y1="56" x2="108" y2="56" stroke={stroke} strokeWidth="2.2" />
            <circle cx="144" cy="56" r="24" fill="none" stroke={stroke} strokeWidth="2.6" strokeDasharray="6 3" />
            <circle cx="144" cy="56" r="11" fill="none" stroke="#059669" strokeWidth="2" />
          </g>
        );
      case 'bm-eye-optics':
        return (
          <g>
            <circle cx="128" cy="56" r="30" fill={soft} stroke={stroke} strokeWidth="2.2" />
            <line x1="28" y1="44" x2="104" y2="44" stroke="#D97706" strokeWidth="2" />
            <line x1="104" y1="44" x2="156" y2="56" stroke="#D97706" strokeWidth="2" />
            <line x1="28" y1="68" x2="104" y2="68" stroke="#D97706" strokeWidth="2" />
            <line x1="104" y1="68" x2="156" y2="56" stroke="#D97706" strokeWidth="2" />
            <circle cx="156" cy="56" r="4.5" fill="#059669" />
          </g>
        );
      case 'bm-blood-flow':
        return (
          <g>
            <line x1="26" y1="30" x2="174" y2="30" stroke="#E11D48" strokeWidth="3" />
            <line x1="26" y1="84" x2="174" y2="84" stroke="#E11D48" strokeWidth="3" />
            <path d="M72 30 Q 100 50, 128 30 Z" fill="#D97706" opacity="0.8" />
            <path d="M72 84 Q 100 64, 128 84 Z" fill="#D97706" opacity="0.8" />
            {[50, 100, 148].map((x) => (
              <ellipse key={x} cx={x} cy="57" rx="9" ry="5" fill="#E11D48" />
            ))}
          </g>
        );
      case 'bm-pharmacokinetics':
        return (
          <g>
            <rect x="26" y="40" width="148" height="28" fill="#059669" opacity="0.16" />
            <line x1="26" y1="40" x2="174" y2="40" stroke="#E11D48" strokeWidth="1.5" strokeDasharray="4 3" />
            <polyline points="28,84 44,48 64,66 80,44 102,62 118,44 142,60 158,44 174,56" fill="none" stroke={stroke} strokeWidth="2.4" />
          </g>
        );
      case 'bm-cochlea':
        return (
          <g>
            <path d="M26 56 Q 56 42, 82 56 T 134 56 T 174 56" fill="none" stroke={stroke} strokeWidth="2.6" />
            <ellipse cx="96" cy="56" rx="22" ry="26" fill={soft} stroke={stroke} strokeWidth="1.4" opacity="0.7" />
            <circle cx="96" cy="56" r="5" fill="#D97706" />
          </g>
        );
      case 'bm-pcr-cycle':
        return (
          <g>
            <line x1="30" y1="42" x2="86" y2="42" stroke={stroke} strokeWidth="3" />
            <line x1="30" y1="70" x2="86" y2="70" stroke={stroke} strokeWidth="3" />
            <line x1="30" y1="50" x2="66" y2="50" stroke="#D97706" strokeWidth="2.6" />
            <path d="M104 86 Q 140 82, 170 24" fill="none" stroke="#059669" strokeWidth="2.8" />
          </g>
        );
      case 'bm-crispr-cas9':
        return (
          <g>
            <ellipse cx="102" cy="56" rx="44" ry="28" fill={soft} stroke="#059669" strokeWidth="2" />
            <line x1="24" y1="46" x2="94" y2="46" stroke="#2563EB" strokeWidth="2.8" />
            <line x1="112" y1="46" x2="176" y2="46" stroke="#2563EB" strokeWidth="2.8" />
            <line x1="24" y1="66" x2="94" y2="66" stroke={stroke} strokeWidth="2.8" />
            <line x1="112" y1="66" x2="176" y2="66" stroke={stroke} strokeWidth="2.8" />
            <line x1="103" y1="36" x2="103" y2="76" stroke="#E11D48" strokeWidth="2" strokeDasharray="3 2" />
          </g>
        );
      case 'bm-antibiotic-res':
        return (
          <g>
            <circle cx="100" cy="56" r="34" fill={soft} stroke={grid} strokeWidth="2" />
            {[78, 92, 114].map((x, i) => (
              <ellipse key={i} cx={x} cy={46 + i * 10} rx="7" ry="3.5" fill="#2563EB" />
            ))}
            {[86, 108, 120, 96].map((x, i) => (
              <ellipse key={i} cx={x} cy={66 - (i % 2) * 20} rx="7" ry="3.5" fill="#E11D48" />
            ))}
          </g>
        );
      case 'bm-stress-strain':
        return (
          <g>
            <path d="M36 28 Q 42 56, 36 84 L58 84 Q 52 56, 58 28 Z" fill={stroke} opacity="0.8" />
            <path d="M84 86 L104 34 Q 134 22, 168 42" fill="none" stroke={stroke} strokeWidth="2.8" />
            <circle cx="168" cy="42" r="4.5" fill="#E11D48" />
          </g>
        );
      case 'bm-crystal-lattice':
        return (
          <g>
            <rect x="64" y="34" width="52" height="52" fill="none" stroke={stroke} strokeWidth="1.6" />
            <rect x="82" y="22" width="52" height="52" fill="none" stroke={grid} strokeWidth="1.5" />
            {[
              [64, 34], [116, 34], [64, 86], [116, 86], [90, 60], [134, 22], [134, 74],
            ].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r={i === 4 ? 7 : 5.2} fill={i === 4 ? '#D97706' : stroke} />
            ))}
          </g>
        );
      case 'bm-pn-junction':
        return (
          <g>
            <rect x="30" y="38" width="60" height="44" fill="#E11D48" opacity="0.2" stroke={grid} />
            <rect x="110" y="38" width="60" height="44" fill="#2563EB" opacity="0.2" stroke={grid} />
            <rect x="90" y="38" width="20" height="44" fill={soft} stroke="#D97706" strokeDasharray="3 2" />
            <circle cx="100" cy="24" r="5" fill="#059669" />
            <circle cx="86" cy="18" r="3.5" fill="#059669" opacity="0.7" />
            <circle cx="114" cy="18" r="3.5" fill="#059669" opacity="0.7" />
          </g>
        );
      case 'bm-superconductor':
        return (
          <g>
            <rect x="74" y="26" width="26" height="16" fill="#E11D48" />
            <rect x="100" y="26" width="26" height="16" fill="#2563EB" />
            <path d="M62 44 Q 44 68, 72 68" fill="none" stroke="#059669" strokeWidth="1.8" />
            <path d="M138 44 Q 156 68, 128 68" fill="none" stroke="#059669" strokeWidth="1.8" />
            <rect x="58" y="72" width="84" height="16" rx="5" fill={stroke} />
          </g>
        );
      case 'bm-polymer-crosslink':
        return (
          <g>
            <path d="M26 36 Q 60 22, 100 36 T 174 36" fill="none" stroke={stroke} strokeWidth="2.6" />
            <path d="M26 74 Q 60 88, 100 74 T 174 74" fill="none" stroke="#2563EB" strokeWidth="2.6" />
            {[64, 100, 136].map((x) => (
              <g key={x}>
                <line x1={x} y1="34" x2={x} y2="76" stroke="#D97706" strokeWidth="2.2" />
                <circle cx={x} cy="55" r="4" fill="#D97706" />
              </g>
            ))}
          </g>
        );
      default:
        return <circle cx="100" cy="55" r="24" fill={soft} stroke={stroke} strokeWidth="2" />;
    }
  };

  return (
    <svg viewBox="0 0 200 110" className="h-full w-full" aria-hidden="true" data-subject={subject}>
      {renderGraphic()}
    </svg>
  );
};
