import type { Addon } from '../../shared/catalog';

/** Small illustrations for add-ons until real photos are supplied. */
export default function AddonArt({ art, className = '' }: { art: Addon['art']; className?: string }) {
  const common = { viewBox: '0 0 120 120', className, 'aria-hidden': true as const };
  switch (art) {
    case 'chocolate':
      return (
        <svg {...common}>
          {[30, 60, 90].map((x) => (
            <g key={x}>
              <path d={`M${x - 17} 72 L${x - 13} 92 H${x + 13} L${x + 17} 72Z`} fill="#6b3f22" />
              <path d={`M${x - 17} 72 l4 -3 l4 3 l4 -3 l4 3 l4 -3 l4 3 l4 -3 l4 3`} fill="none" stroke="#8a5530" strokeWidth="1.5" />
              <circle cx={x} cy="60" r="15" fill="#c8a04f" />
              <circle cx={x} cy="60" r="15" fill="none" stroke="#a5813a" strokeWidth="1.5" />
              <ellipse cx={x - 5} cy="54" rx="4" ry="3" fill="#fff3c9" opacity="0.7" />
            </g>
          ))}
        </svg>
      );
    case 'bear':
      return (
        <svg {...common}>
          <circle cx="38" cy="30" r="12" fill="#d9b994" />
          <circle cx="82" cy="30" r="12" fill="#d9b994" />
          <circle cx="38" cy="30" r="6" fill="#efd9bf" />
          <circle cx="82" cy="30" r="6" fill="#efd9bf" />
          <ellipse cx="60" cy="90" rx="30" ry="24" fill="#d9b994" />
          <circle cx="60" cy="50" r="27" fill="#e3c6a3" />
          <ellipse cx="60" cy="60" rx="11" ry="8" fill="#f3e3cf" />
          <circle cx="50" cy="46" r="3" fill="#3b2a22" />
          <circle cx="70" cy="46" r="3" fill="#3b2a22" />
          <ellipse cx="60" cy="56" rx="4" ry="3" fill="#3b2a22" />
          <path d="M44 78 L60 86 L76 78 L76 90 L60 84 L44 90Z" fill="#8d1a21" />
        </svg>
      );
    case 'balloon':
      return (
        <svg {...common}>
          <path d="M60 100 C56 90 66 84 60 74" fill="none" stroke="#b8925a" strokeWidth="1.5" />
          <path d="M60 74 C40 58 20 44 22 28 C24 14 42 10 52 18 C56 21 58 24 60 28 C62 24 64 21 68 18 C78 10 96 14 98 28 C100 44 80 58 60 74Z" fill="#c2303b" />
          <path d="M34 26 C36 20 42 18 46 20" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
        </svg>
      );
    case 'lights':
      return (
        <svg {...common}>
          <path d="M8 40 C30 70 50 20 70 50 C86 74 100 40 114 56" fill="none" stroke="#7a6a5a" strokeWidth="1.5" />
          {[
            [16, 50],
            [32, 56],
            [48, 38],
            [64, 44],
            [80, 62],
            [96, 50],
            [108, 52],
          ].map(([x, y]) => (
            <g key={x}>
              <circle cx={x} cy={y} r="9" fill="#ffd77a" opacity="0.25" />
              <circle cx={x} cy={y} r="4" fill="#ffcf5c" />
            </g>
          ))}
        </svg>
      );
    case 'ribbon':
      return (
        <svg {...common}>
          <path d="M58 60 C46 40 18 36 18 52 C18 66 44 66 58 60Z" fill="#8d1a21" />
          <path d="M62 60 C74 40 102 36 102 52 C102 66 76 66 62 60Z" fill="#a8333b" />
          <path d="M56 62 L40 104 L50 98 L54 108 L62 64Z" fill="#7a1520" />
          <path d="M64 62 L80 104 L70 98 L66 108 L58 64Z" fill="#8d1a21" />
          <ellipse cx="60" cy="60" rx="8" ry="7" fill="#5f0f16" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="18" y="34" width="84" height="56" fill="#f6efe4" stroke="#b8925a" strokeWidth="1.5" />
          <path d="M18 34 L60 66 L102 34" fill="none" stroke="#b8925a" strokeWidth="1.5" />
          <circle cx="60" cy="66" r="8" fill="#8d1a21" />
        </svg>
      );
  }
}
