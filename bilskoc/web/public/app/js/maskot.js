// Bilskoç maskotu: kep takmış bilge baykuş
export function maskotSVG(duygu = 'normal') {
  const goz = duygu === 'mutlu'
    ? '<path d="M38,58 q8,-9 16,0" stroke="#3e2723" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M66,58 q8,-9 16,0" stroke="#3e2723" stroke-width="4" fill="none" stroke-linecap="round"/>'
    : duygu === 'dusunceli'
      ? '<circle cx="46" cy="58" r="13" fill="#fff"/><circle cx="74" cy="58" r="13" fill="#fff"/><circle cx="49" cy="55" r="6" fill="#3e2723"/><circle cx="77" cy="55" r="6" fill="#3e2723"/>'
      : '<circle cx="46" cy="58" r="13" fill="#fff"/><circle cx="74" cy="58" r="13" fill="#fff"/><circle cx="47" cy="59" r="6.5" fill="#3e2723"/><circle cx="73" cy="59" r="6.5" fill="#3e2723"/><circle cx="49" cy="56" r="2" fill="#fff"/><circle cx="75" cy="56" r="2" fill="#fff"/>';
  return `<svg viewBox="0 0 120 130" xmlns="http://www.w3.org/2000/svg" aria-label="Bilskoç baykuş">
  <ellipse cx="60" cy="122" rx="34" ry="6" fill="rgba(0,0,0,.12)"/>
  <path d="M22,70 C18,30 40,22 60,22 C80,22 102,30 98,70 C96,104 80,118 60,118 C40,118 24,104 22,70 Z" fill="#7e57c2"/>
  <path d="M36,80 C36,64 46,58 60,58 C74,58 84,64 84,80 C84,100 74,112 60,112 C46,112 36,100 36,80 Z" fill="#d1c4e9"/>
  <path d="M46,86 q4,4 8,0 M58,92 q4,4 8,0 M50,100 q4,4 8,0" stroke="#9575cd" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <path d="M22,62 C10,78 14,98 28,104 C30,90 30,76 22,62 Z" fill="#5e35b1"/>
  <path d="M98,62 C110,78 106,98 92,104 C90,90 90,76 98,62 Z" fill="#5e35b1"/>
  <circle cx="46" cy="58" r="17" fill="#ffca28"/><circle cx="74" cy="58" r="17" fill="#ffca28"/>
  ${goz}
  <path d="M55,70 L65,70 L60,79 Z" fill="#ff8f00"/>
  <path d="M50,116 l-4,6 M56,117 l0,6 M64,117 l0,6 M70,116 l4,6" stroke="#ff8f00" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M28,26 L60,12 L92,26 L60,40 Z" fill="#263238"/>
  <rect x="44" y="28" width="32" height="10" rx="2" fill="#263238"/>
  <path d="M90,27 L90,44" stroke="#ffca28" stroke-width="3"/><circle cx="90" cy="46" r="4" fill="#ffca28"/>
</svg>`;
}

export function ikonSVG() {
  return maskotSVG('mutlu');
}
