// A product's photo, or a drawn illustration in the company's colours until they upload one.

type Props = { base: string; product: { id: number; name: string; image_id: number | null }; className?: string };

export function ProductImage({ base, product, className = "" }: Props) {
  if (product.image_id) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={`product-img ${className}`} src={`${base}/img/${product.image_id}`} alt={product.name} loading="lazy" />;
  }
  const n = product.name.toLowerCase();
  const kind = /assault|obstacle|slide|course|run/.test(n) ? "course" : /soft play|ball|toddler|baby/.test(n) ? "soft" : "castle";
  return (
    <div className={`product-img product-ill ${className}`} role="img" aria-label={`${product.name} (illustration)`}>
      <svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" aria-hidden>
        <defs>
          <linearGradient id={`sky${product.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="ill-sky-top" />
            <stop offset="1" className="ill-sky-bottom" />
          </linearGradient>
        </defs>
        <rect width="400" height="260" fill={`url(#sky${product.id})`} />
        <circle cx="335" cy="52" r="22" className="ill-sun" />
        <ellipse cx="200" cy="244" rx="190" ry="22" className="ill-ground" />
        {kind === "castle" && <Castle />}
        {kind === "course" && <Course />}
        {kind === "soft" && <Soft />}
      </svg>
    </div>
  );
}

function Castle() {
  return (
    <g>
      {[78, 132, 268, 322].map((x, i) => (
        <g key={x}>
          <rect x={x - 18} y={i % 3 === 0 ? 70 : 92} width="36" height="150" rx="10" className={i % 2 ? "ill-a" : "ill-b"} />
          <path d={`M${x - 22} ${i % 3 === 0 ? 74 : 96} Q${x} ${i % 3 === 0 ? 30 : 52} ${x + 22} ${i % 3 === 0 ? 74 : 96} Z`} className="ill-c" />
        </g>
      ))}
      <rect x="100" y="120" width="200" height="110" rx="18" className="ill-a" />
      {[110, 150, 190, 230, 270].map((x, i) => (
        <rect key={x} x={x} y="120" width="20" height="110" className={i % 2 ? "ill-b" : "ill-a"} opacity="0.55" />
      ))}
      <path d="M170 230 V188 a30 30 0 0 1 60 0 V230 Z" className="ill-door" />
      <path d="M96 128 Q200 160 304 128" className="ill-line" fill="none" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <path key={i} d={`M${112 + i * 28} ${136 + Math.sin(i / 2) * 6} l10 18 l10 -18 Z`} className={i % 2 ? "ill-c" : "ill-b"} />
      ))}
    </g>
  );
}

function Course() {
  return (
    <g>
      <rect x="30" y="150" width="340" height="80" rx="22" className="ill-a" />
      {[56, 112, 168, 224, 280].map((x, i) => (
        <rect key={x} x={x} y={i % 2 ? 110 : 95} width="26" height="70" rx="13" className={i % 2 ? "ill-b" : "ill-c"} />
      ))}
      <rect x="318" y="62" width="46" height="100" rx="14" className="ill-b" />
      <path d="M314 66 Q341 30 368 66 Z" className="ill-c" />
      <path d="M318 120 Q285 125 262 150" className="ill-line" fill="none" />
      <path d="M50 170 H350" className="ill-line" />
      <circle cx="90" cy="196" r="14" className="ill-door" />
      <circle cx="310" cy="196" r="14" className="ill-door" />
    </g>
  );
}

function Soft() {
  return (
    <g>
      <rect x="60" y="150" width="280" height="80" rx="16" className="ill-a" />
      {Array.from({ length: 18 }).map((_, i) => (
        <circle key={i} cx={82 + (i % 9) * 30} cy={168 + Math.floor(i / 9) * 26 + (i % 2) * 6} r="11" className={["ill-b", "ill-c", "ill-sun"][i % 3]} />
      ))}
      <rect x="85" y="96" width="62" height="50" rx="12" className="ill-b" />
      <path d="M250 146 l34 -60 l34 60 Z" className="ill-c" />
      <rect x="170" y="112" width="44" height="34" rx="17" className="ill-sun" />
    </g>
  );
}
