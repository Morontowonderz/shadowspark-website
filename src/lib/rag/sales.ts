import entries from "../../../knowledge/sales.json";

export function normalizeQuestion(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
const answers = new Map(entries.flatMap(entry =>
  [entry.question, entry.alternate].map(q => [normalizeQuestion(q), entry] as const)
));

export function salesAnswer(query: string) {
  const key = normalizeQuestion(query);
  const match = answers.get(key);
  if (match) return match.answer + "\n\n" + match.source;
  if (/\b(refunds?|refunded|refunds?able|reimburse\w*|money back|cancel\w*|chargeback\w*|suspension|nonpayment|missed payment|payment status|bank details|account number)\b/.test(key)) {
    return "I cannot verify these terms or payment details here. Please contact the team.\n\nhttps://shadowspark-tech.com/contact";
  }
  return null;
}
