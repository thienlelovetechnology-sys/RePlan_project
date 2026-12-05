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
