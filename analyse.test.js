import test from "node:test";
import assert from "node:assert/strict";
import { analyse } from "./api/analyse.js";
const parse = (t) => analyse(t, "2026-12-17");
test("distinguishes delivery from callback", () => {
  const r = parse(
    "Hi, this is Aditi Verma. I need 50 black T-shirts by Friday. Budget around ₹15,000. Please call me tomorrow.",
  );
  assert.deepEqual(
    [r.name, r.qty, r.item, r.value, r.delivery, r.due],
    ["Aditi Verma", "50", "black T-shirts", 15000, "Friday", "2026-12-18"],
  );
});
test("Hinglish with a callback", () => {
  const r = parse(
    "Mujhe 25 bags chahiye. Friday tak delivery. Kal mujhe call karna.",
  );
  assert.deepEqual(
    [r.qty, r.item, r.delivery, r.due],
    ["25", "bags", "Friday", "2026-12-18"],
  );
});
test("keeps absent fields blank", () => {
  const r = parse("Is the store open?");
  assert.deepEqual(
    [r.name, r.value, r.due, r.qty, r.phone],
    ["", "", "", "", ""],
  );
});
test("classifies product issues", () =>
  assert.equal(
    parse("Broken item, please replace or refund").intent,
    "Support",
  ));
test("spoken numbers", () =>
  assert.equal(
    parse("I need fifty bags. Budget fifteen thousand").value,
    15000,
  ));
