// One simple drawing per item type (see utils/itemTypes.js).
// variant "large": filled, for the banner and the pledge page (on navy).
// variant "small": navy outline, for the wish list tiles.
// Always decorative: the item's type is written next to it. An unknown type gets the box.

// Shared styles inside the large drawings
const outline = { fill: '#fff', stroke: 'var(--color-brand)', strokeWidth: 4, strokeLinejoin: 'round' }
const yellow = { stroke: 'var(--color-highlight)', strokeWidth: 10, strokeLinecap: 'round', strokeLinejoin: 'round' }
const soft = 'var(--color-accent)'
const navy = 'var(--color-primary)'

const LARGE = {
  // Bag with a bowl
  Food: (
    <>
      <path d="M84 74h132l-10 26 22 34v98a22 22 0 0 1-22 22H94a22 22 0 0 1-22-22v-98l22-34-10-26Z" fill={soft} />
      <path d="M92 100h116" {...yellow} />
      <path d="M114 180c4-20 18-30 36-30s32 10 36 30" {...outline} />
      <path d="M104 182h92c0 28-20 44-46 44s-46-16-46-44Z" {...outline} />
    </>
  ),
  // First-aid case
  'Medical & Therapy': (
    <>
      <path d="M116 92V76a16 16 0 0 1 16-16h36a16 16 0 0 1 16 16v16" {...yellow} />
      <rect x="48" y="92" width="204" height="152" rx="24" fill={soft} />
      <path d="M134 124h32v28h28v32h-28v28h-32v-28h-28v-32h28Z" {...outline} />
    </>
  ),
  // Stack of books
  Education: (
    <>
      <rect x="58" y="196" width="184" height="44" rx="10" fill={soft} />
      <path d="M86 218h64" stroke={navy} strokeWidth="5" strokeLinecap="round" />
      <rect x="76" y="148" width="160" height="44" rx="10" {...outline} />
      <path d="M206 150v40" {...yellow} strokeLinecap="butt" />
      <path d="M150 76c-18-14-42-18-66-14v66c24-4 48 0 66 14 18-14 42-18 66-14V62c-24-4-48 0-66 14Z" fill={soft} />
      <path d="M150 76v66" stroke={navy} strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  // Pack with a diaper
  'Daily Essentials': (
    <>
      <path d="M112 64c0-34 76-34 76 0" {...yellow} />
      <rect x="52" y="64" width="196" height="186" rx="22" fill={soft} />
      <path d="M52 100h196" stroke={navy} strokeWidth="3" />
      <path d="M92 140h116c0 14-10 24-24 26-4 30-20 46-34 46s-30-16-34-46c-14-2-24-12-24-26Z" {...outline} />
      <path d="M92 140v14M208 140v14" {...yellow} />
    </>
  ),
  // Standing fan
  Equipment: (
    <>
      <path d="M150 186v54M112 244h76" {...yellow} />
      <circle cx="150" cy="122" r="74" fill={soft} />
      <path
        d="M150 122c-20-14-22-40-4-52 18 8 20 32 4 52Zm0 0c22-10 46 0 48 22-16 12-38 2-48-22Zm0 0c-2 24-22 40-42 30-2-20 18-34 42-30Z"
        {...outline}
      />
      <circle cx="150" cy="122" r="9" fill={navy} />
    </>
  ),
  // Light bulb
  'Bills & Maintenance': (
    <>
      <path d="M150 50a72 72 0 0 0-42 130c10 8 14 16 14 28h56c0-12 4-20 14-28A72 72 0 0 0 150 50Z" fill={soft} />
      <path d="M130 206v-52l20 14 20-14v52" stroke={navy} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M126 226h48M134 246h32" {...yellow} />
    </>
  ),
  // Box with a heart
  Others: (
    <>
      <rect x="62" y="112" width="176" height="132" rx="16" fill={soft} />
      <rect x="50" y="78" width="200" height="44" rx="12" {...outline} />
      <path d="M150 80v40" {...yellow} strokeLinecap="butt" />
      <path d="M150 214c-22-14-34-26-34-40 0-18 24-24 34-8 10-16 34-10 34 8 0 14-12 26-34 40Z" {...outline} />
    </>
  ),
}

const SMALL = {
  Food: 'M6 24h36c0 10-7 17-18 17S6 34 6 24ZM12 24c1-7 6-11 12-11s11 4 12 11M20 18v1M26 17v1M30 20v1',
  'Medical & Therapy': 'M10 15h28a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V19a4 4 0 0 1 4-4ZM18 15v-4a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4M24 22v12M18 28h12',
  Education: 'M24 14c-5-4-11-5-18-4v26c7-1 13 0 18 4 5-4 11-5 18-4V10c-7-1-13 0-18 4ZM24 14v26',
  'Daily Essentials': 'M8 14h32c0 5-4 9-9 10-1 9-4 13-7 13s-6-4-7-13c-5-1-9-5-9-10ZM8 14v5M40 14v5',
  Equipment: 'M24 6a14 14 0 1 0 0 28 14 14 0 0 0 0-28ZM24 34v8M16 42h16M24 20c-5-3-5-8-1-10 4 2 4 6 1 10ZM24 20c5-2 9 0 9 4-3 3-7 1-9-4ZM24 20c0 5-4 8-8 6 0-4 4-7 8-6Z',
  'Bills & Maintenance': 'M18 35h12M20 41h8M24 6a13 13 0 0 0-8 23c1.5 1.3 2 3 2 6h12c0-3 .5-4.7 2-6a13 13 0 0 0-8-23Z',
  Others: 'M6 13h36v8H6ZM9 21v19h30V21M24 13v8M24 35c-4-2.5-6-4.5-6-7 0-3 4-4 6-1 2-3 6-2 6 1 0 2.5-2 4.5-6 7Z',
}

export default function ItemArt({ type, variant = 'large', className = '' }) {
  if (variant === 'small') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`text-primary ${className}`}
      >
        <path d={SMALL[type] ?? SMALL.Others} />
      </svg>
    )
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 300 300" fill="none" className={className}>
      {LARGE[type] ?? LARGE.Others}
    </svg>
  )
}
