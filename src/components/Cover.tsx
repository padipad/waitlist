// Abstract, original book-cover-style art (no third-party artwork). Swap for licensed covers later.
const PALETTES = [
  ["#252525", "#E4A32F", "#E87835"],
  ["#477A55", "#F5EFE3", "#E4A32F"],
  ["#E87835", "#252525", "#FFFDF7"],
  ["#F5EFE3", "#477A55", "#E87835"],
];
export function Cover({ index, genre }: { index: number; genre: string }) {
  const [bg, a, b] = PALETTES[index % PALETTES.length];
  const dark = ["#252525", "#477A55", "#E87835"].includes(bg);
  return (
    <figure className="cover m-0">
      <svg viewBox="0 0 200 280" className="w-full rounded-xl shadow-md" role="img" aria-label={`Abstract ${genre} cover artwork`}>
        <rect width="200" height="280" fill={bg} />
        {index % 4 === 0 && (<><circle cx="100" cy="105" r="52" fill={a} /><circle cx="100" cy="105" r="30" fill={bg} /><path d="M0 200 Q50 160 100 200 T200 200 V280 H0Z" fill={b} /></>)}
        {index % 4 === 1 && (<><path d="M0 60 L100 0 L200 60 L100 120Z" fill={a} /><path d="M0 130 L100 70 L200 130 L100 190Z" fill={b} opacity=".85" /></>)}
        {index % 4 === 2 && (<><rect x="30" y="30" width="140" height="140" fill="none" stroke={a} strokeWidth="6" /><rect x="55" y="55" width="90" height="90" fill={b} /><circle cx="100" cy="100" r="20" fill={bg} /></>)}
        {index % 4 === 3 && (<>{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M0 ${40 + i * 28} Q50 ${15 + i * 28} 100 ${40 + i * 28} T200 ${40 + i * 28}`} fill="none" stroke={i % 2 ? a : b} strokeWidth="8" />)}</>)}
        <text x="100" y="236" textAnchor="middle" fontFamily="Georgia, serif" fontSize="15" fontWeight="700" fill={dark ? "#FFFDF7" : "#252525"}>{genre}</text>
        <text x="100" y="258" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="9" letterSpacing="2" fill={dark ? "#FFFDF7" : "#252525"} opacity=".8">COMING SOON</text>
      </svg>
    </figure>
  );
}
