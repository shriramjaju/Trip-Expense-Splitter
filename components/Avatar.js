const TONES = [
  ['#dbe8ff', '#2459c7'],
  ['#d9f4e5', '#157a49'],
  ['#ffe9c7', '#9a5b00'],
  ['#fde0e6', '#b3243f'],
  ['#e8defa', '#5b3aa8'],
  ['#d6f2f4', '#0f6b73'],
];

// Same name -> same soft colour every time.
function toneFor(name) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) % TONES.length;
  return TONES[hash];
}

export default function Avatar({ name }) {
  const [background, color] = toneFor(name);
  return (
    <span className="avatar" style={{ background, color }}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
}