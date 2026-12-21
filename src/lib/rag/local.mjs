const stop = new Set("the and for how can are you what your with that this does where from have about who when".split(" "));
function terms(text) {
  return text.toLowerCase().match(/[a-z0-9]{3,}/g)?.filter(w => !stop.has(w)) ?? [];
}
export function vocabulary(texts) {
  const counts = new Map();
  for (const t of texts) for (const w of new Set(terms(t))) counts.set(w, (counts.get(w) || 0)+1);
  return [...counts].sort(([a],[b]) => a.localeCompare(b)).map(([w,n]) => [w,1+Math.log((texts.length+1)/(n+1))]);
}
export function vector(text, vocab) {
  const counts = new Map();
  for (const w of terms(text)) counts.set(w,(counts.get(w)||0)+1);
  return vocab.map(([w,idf]) => counts.has(w) ? +(idf*(1+Math.log(counts.get(w)))).toFixed(5) : 0);
}
