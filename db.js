import { PGlite } from "@electric-sql/pglite";
export function date(n = 0) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
const sample = [
  ["Ananya Mehta", "Custom tote bags", 120, 18000, "New", 0, "Quote"],
  ["Rohan Kapoor", "Printed T-shirts", 80, 24000, "Contacted", 1, "Order"],
  ["Sara Khan", "Wedding invitations", 250, 12500, "Quoted", 0, "Quote"],
  ["Vikram Shah", "Coffee mugs", 100, 16000, "Won", -1, "Order"],
  ["Nisha Rao", "Corporate gift sets", 35, 31500, "New", 2, "Question"],
  ["Kabir Singh", "Hoodies", 30, 21000, "Quoted", -1, "Order"],
  ["Pari Joshi", "Sticker sheets", 150, 4500, "Won", -3, "Order"],
  ["Ishaan Das", "Business cards", 500, 2500, "Contacted", 4, "Quote"],
];
export function samples() {
  return sample.map(([name, item, qty, value, status, n, intent], i) => ({
    id: crypto.randomUUID(),
    name,
    item,
    qty,
    value,
    status,
    due: date(n),
    intent,
    source: i % 2 ? "Text" : "Voice",
    text:
      "Hi, this is " +
      name +
      ". I need " +
      qty +
      " " +
      item +
      ". My budget is ₹" +
      value +
      ". Please confirm availability.",
    sample: true,
  }));
}
let db;
export async function start() {
  db = new PGlite("idb://boldesk-v1");
  await db.exec(
    "create table if not exists enquiries(id text primary key, data jsonb, updated timestamptz default now())",
  );
  return (
    await db.query("select data from enquiries order by updated desc")
  ).rows.map((x) => x.data);
}
export async function update(row, remove) {
  if (remove) await db.query("delete from enquiries where id=$1", [row.id]);
  else
    await db.query(
      "insert into enquiries(id,data) values($1,$2) on conflict(id) do update set data=excluded.data, updated=now()",
      [row.id, JSON.stringify(row)],
    );
}
