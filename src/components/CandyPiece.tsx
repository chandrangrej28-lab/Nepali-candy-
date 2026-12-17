import React from 'react';
import type { CandyKind, CandySpecial } from '../game/types';

interface CandyPieceProps {
  kind: CandyKind;
  special?: CandySpecial;
  sizeClass?: string;
}

export const CandyPiece: React.FC<CandyPieceProps> = ({
  kind,
  special = 'none',
  sizeClass = 'w-9 h-9 sm:w-11 sm:h-11',
}) => {
  return (
    <div className={`relative flex items-center justify-center ${sizeClass} pointer-events-none select-none`}>
      <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]" aria-hidden="true">
        {kind === 'ladoo' && (
          <g>
            <circle cx="32" cy="32" r="24" fill="#B45309" stroke="#1E1024" strokeWidth="3.5" />
            <circle cx="32" cy="32" r="20" fill="#F59E0B" />
            <circle cx="25" cy="24" r="7" fill="#FCD34D" opacity="0.65" />
            <circle cx="24" cy="36" r="2.6" fill="#D97706" />
            <circle cx="36" cy="24" r="2.4" fill="#D97706" />
            <circle cx="39" cy="38" r="2.8" fill="#D97706" />
            <circle cx="31" cy="31" r="2.4" fill="#B45309" />
            <ellipse cx="32" cy="18" rx="4.5" ry="2.5" fill="#16A34A" stroke="#14532D" strokeWidth="1.2" />
          </g>
        )}

        {kind === 'jalebi' && (
          <g>
            <circle cx="32" cy="32" r="23" fill="#9A3412" stroke="#1E1024" strokeWidth="3.5" />
            <circle cx="32" cy="32" r="19" fill="#EA580C" />
            <path
              d="M32 18c8 0 14 6 14 14s-6 14-14 14-14-6-14-14c0-5.5 4.5-10 10-10s10 4.5 10 10c0 3.8-3.2 7-7 7s-6-2.8-6-6"
              fill="none"
              stroke="#FED7AA"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            <path
              d="M32 18c8 0 14 6 14 14"
              fill="none"
              stroke="#FFF7ED"
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.8"
            />
          </g>
        )}

        {kind === 'barfi' && (
          <g>
            <polygon
              points="32,7 57,32 32,57 7,32"
              fill="#065F46"
              stroke="#1E1024"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <polygon
              points="32,12 52,32 32,52 12,32"
              fill="#10B981"
              strokeLinejoin="round"
            />
            <polygon points="32,16 44,28 32,32 20,28" fill="#6EE7B7" opacity="0.55" />
            <line x1="22" y1="26" x2="42" y2="38" stroke="#ECFDF5" strokeWidth="2.5" strokeLinecap="round" opacity="0.75" />
            <circle cx="32" cy="32" r="3.5" fill="#FDE68A" />
          </g>
        )}

        {kind === 'peda' && (
          <g>
            <rect
              x="11"
              y="11"
              width="42"
              height="42"
              rx="14"
              fill="#C2410C"
              stroke="#1E1024"
              strokeWidth="3.5"
            />
            <rect x="14" y="14" width="36" height="36" rx="11" fill="#FDE68A" />
            <circle cx="32" cy="32" r="10" fill="#F59E0B" opacity="0.45" />
            <circle cx="32" cy="32" r="5" fill="#DC2626" />
            <path d="M20 20h10" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" opacity="0.75" />
          </g>
        )}

        {kind === 'rasgulla' && (
          <g>
            <path
              d="M32 8 L52 24 L44 52 L20 52 L12 24 Z"
              fill="#9F1239"
              stroke="#1E1024"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <path
              d="M32 13 L47 26 L41 48 L23 48 L17 26 Z"
              fill="#F43F5E"
              strokeLinejoin="round"
            />
            <path d="M32 15 L44 26 L32 33 L20 26 Z" fill="#FDA4AF" opacity="0.65" />
            <circle cx="32" cy="35" r="3" fill="#FFF1F2" opacity="0.85" />
          </g>
        )}

        {kind === 'choc_mithai' && (
          <g>
            <polygon
              points="32,8 53,20 53,44 32,56 11,44 11,20"
              fill="#4C1D95"
              stroke="#1E1024"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <polygon
              points="32,12 49,22 49,42 32,52 15,42 15,22"
              fill="#8B5CF6"
              strokeLinejoin="round"
            />
            <polygon points="32,15 46,23 32,31 18,23" fill="#DDD6FE" opacity="0.5" />
            <path d="M21 38 L43 26" stroke="#FBBF24" strokeWidth="3" strokeLinecap="round" />
          </g>
        )}

        {special === 'striped_h' && (
          <g>
            <rect x="8" y="25" width="48" height="4" rx="2" fill="#FEF08A" stroke="#1E1024" strokeWidth="1" />
            <rect x="8" y="35" width="48" height="4" rx="2" fill="#FEF08A" stroke="#1E1024" strokeWidth="1" />
          </g>
        )}

        {special === 'striped_v' && (
          <g>
            <rect x="25" y="8" width="4" height="48" rx="2" fill="#FEF08A" stroke="#1E1024" strokeWidth="1" />
            <rect x="35" y="8" width="4" height="48" rx="2" fill="#FEF08A" stroke="#1E1024" strokeWidth="1" />
          </g>
        )}

        {special === 'bomb' && (
          <g>
            <circle cx="32" cy="32" r="27" fill="none" stroke="#FEF08A" strokeWidth="2.8" strokeDasharray="5 4" />
            <polygon
              points="32,16 35,27 46,27 37,34 40,45 32,38 24,45 27,34 18,27 29,27"
              fill="#FEF08A"
              stroke="#1E1024"
              strokeWidth="1.5"
            />
          </g>
        )}
      </svg>
    </div>
  );
};
