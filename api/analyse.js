// Multinomial naive Bayes. Training examples are deliberately small and auditable.
const examples = {
  Quote: [
    "price cost how much rate budget quote quotation estimate kitna daam rupees bulk discount pricing",
    "can you share a quote for pieces total budget",
  ],
  Support: [
    "broken refund damaged return missing replace complaint wrong issue defective kharab cancel problem exchange",
    "my order is late need help repair",
  ],
  Order: [
    "order buy book place confirm deliver chahiye need want send purchase quantity pieces delivery kal",
    "i want to order please book for me",
  ],
  Question: [
    "available availability timing hours address open when where kya details information location catalogue stock colours sizes sample",
  ],
};
const words = (s) => s.toLowerCase().match(/[\p{L}\p{M}]+/gu) || [];
const data = Object.entries(examples).map(([label, s]) => [
  label,
  words(s.join(" ")),
]);
const vocab = new Set(data.flatMap((x) => x[1]));
function intent(s) {
  const tokens = words(s).filter((w) => vocab.has(w));
  if (!tokens.length) return "Other";
  return data
    .map(([label, bag]) => [
      label,
      tokens.reduce(
        (score, w) =>
          score +
          Math.log(
            (1 + bag.filter((t) => t === w).length) / (bag.length + vocab.size),
          ),
        0,
      ),
    ])
    .sort((a, b) => b[1] - a[1])[0][0];
}
export function analyse(text, today) {
  const original = text;
  const numbers =
    "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety".split(
      " ",
    );
  text = text
    .replace(/\b[a-z]+\b/gi, (word) => {
      const i = numbers.indexOf(word.toLowerCase());
      return i < 0 ? word : i < 20 ? i : (i - 18) * 10;
    })
    .replace(/(\d+) thousand/gi, "$1000")
    .replace(/(\d+) hundred/gi, "$100");
  const match = (r) => text.match(r)?.[1]?.trim() || "";
  const amount =
    match(
      /(?:₹|rs\.?|inr|budget(?: is| of| around| hai)?|price of)\s*[:₹]?\s*([\d,]+(?:\.\d+)?\s*[kK]?)/i,
    ) || match(/([\d,]+)\s*(?:rupees|रुपये)/i);
  const value = amount
    ? Number(amount.replace(/[,\s]/g, "").replace(/k$/i, "")) *
      (/k$/i.test(amount) ? 1000 : 1)
    : "";
  const name = match(
    /(?:my name is|this is|i am|i'm|customer:|naam)\s+([a-z]+(?: [A-Z][a-z]+)?)(?=[,.!\s]|$)/i,
  ).replace(/ (from|and|here|i|calling|speaking)$/i, "");
  const phone = match(/(?:^|\D)((?:\+?91[- ]?)?[6-9]\d{4}[- ]?\d{5})\b/);
  const qty =
    match(/(?:need|want|order|send|for|mujhe|book|चाहिए)\s+(\d{1,5})\b/i) ||
    match(
      /\b(\d{1,5})\s+(?:pcs|pieces|units|black|white|shirts|t-shirts|boxes|copies|sets|packs|kg)\b/i,
    );
  const item = match(
    /(?:need|want|order|send|for|mujhe|book)\s+\d+\s+([^.,!?\n]{2,60})/i,
  ).split(
    /\s+(?:by|before|for|chahiye|budget|worth|at|tomorrow|on|please|with|under|₹)(?=\s|$)\s*/i,
  )[0];
  const when =
    match(
      /(?:call|follow[ -]?up|contact|ring|phone|callback|reply|remind|कॉल)[^.!?,]{0,24}?\b(today|tomorrow|kal|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
    ) || match(/\b(kal|today|tomorrow)\b[^,.!?]{0,20}(?:call|contact|phone)/i);
  let due = "";
  if (when) {
    let d = new Date(today + "T00:00:00Z"),
      i = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"].indexOf(
        when.toLowerCase().slice(0, 3),
      );
    d.setUTCDate(
      d.getUTCDate() +
        (i >= 0
          ? (i - d.getUTCDay() + 7) % 7 || 7
          : /today/i.test(when)
            ? 0
            : 1),
    );
    due = d.toISOString().slice(0, 10);
  }
  return {
    name,
    phone,
    qty,
    item,
    value,
    due,
    text: original,
    intent: intent(text),
    delivery:
      match(
        /(?:by|before|delivery on|deliver on)\s+(tomorrow|today|\w+day|\d+[ /-]\w+)/i,
      ) || match(/(\w+day) tak/i),
  };
}
export default function handler(req, res) {
  res.setHeader("Content-Type", "application/json");
  const { text, today } = req.body || {};
  if (
    req.method !== "POST" ||
    typeof text !== "string" ||
    !text.trim() ||
    text.length > 5000 ||
    !/^\d{4}-\d\d-\d\d$/.test(today) ||
    !Number.isFinite(Date.parse(today))
  )
    return res.writeHead(400).end("{}");
  res.end(JSON.stringify(analyse(text, today)));
}
