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
  if (/\b(refunds?|refunded|refunds?able|reimburse\w*|money back|cancel\w*|chargeback\w*|suspension|nonpayment|payments?|paid|transfers?|receipts?|deposits?|settled|sent money|bank details|account number)\b/.test(key)) {
    return "I cannot verify these terms or payment details here. Please contact the team.\n\nhttps://shadowspark-tech.com/contact";
  }
  const contact = "https://shadowspark-tech.com/contact";
  const audit = "https://shadowspark-tech.com/#revenue-concierge";
  if (/\b(guarantee\w*|promise\w*|more revenue|double|clients?|testimonials?|case studies)\b/.test(key)) {
    return "I cannot guarantee results or verify client claims here. We can discuss how to measure a pilot.\n\n" + contact;
  }
  if (/\b(prices?|pricing|costs?|how much|fees?|quotes?|charges?|rates?|naira|ngn|dollars?)\b/.test(key) || /[₦$]/.test(query)) {
    return "Pricing depends on scope. Ask for a written quote covering setup, usage and support.\n\n" + contact;
  }
  if (/\b(human|person|agent|someone|handoff|hand over|speak to|talk to)\b/.test(key)) {
    return "To reach a person, use the contact page. This chat has not sent a request to staff.\n\n" + contact;
  }
  if (/\b(restaurants?|kitchen|takeaway|food orders?)\b/.test(key)) {
    return "A WhatsApp pilot could collect menu items, quantities and pickup times. Orders stay pending until kitchen staff accept them. Request an audit to discuss your menu.\n\n" + audit;
  }
  if (/\b(whatsapp|whats app|audit|smes?)\b/.test(key)) {
    return "We can discuss routine enquiries and when staff should take over. Request an audit on the demo page and describe one workflow. A request does not confirm a booking.\n\n" + audit;
  }
  return null;
}
