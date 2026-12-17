import React, { useState as state, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  AudioLines,
  LayoutDashboard,
  Inbox,
  CalendarClock,
  Kanban,
  Users,
  Plus,
  Mic,
  Upload,
  Text,
  Search,
  X,
  ChevronRight,
  ArrowUpRight,
  IndianRupee,
  CircleCheck,
  Copy,
  Trash2,
  Sparkles,
  Square,
  Menu,
  Download,
  House,
  ArrowRight,
  MessageSquare,
  FlaskConical,
} from "lucide-react";
import { date, start, update, samples } from "./db";
import "@fontsource-variable/inter";
import "./style.css";
const statuses = ["New", "Contacted", "Quoted", "Won", "Lost"],
  nav = ["Overview", "Enquiries", "Pipeline", "Follow-ups", "Customers"],
  icons = [LayoutDashboard, Inbox, Kanban, CalendarClock, Users];
const money = (v) => "₹" + Number(v).toLocaleString("en-IN");
const label = (d) =>
  !d
    ? "Unscheduled"
    : d === date()
      ? "Today"
      : d === date(1)
        ? "Tomorrow"
        : new Date(d + "T12:00").toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: d.slice(0, 4) !== date().slice(0, 4) ? "numeric" : undefined,
          });
const initials = (s) =>
  s
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
const sample =
  "Hi, this is Aditi Verma. I need 50 black T-shirts by Friday. Budget around ₹15,000. Please call me tomorrow.";
function Capture({ mode, review, close }) {
  const [tab, T] = state(mode),
    [text, S] = state(""),
    [busy, B] = state(""),
    [record, R] = state(false),
    [lang, L] = state("english"),
    [error, E] = state(""),
    rec = useRef(),
    input = useRef(),
    active = useRef(true);
  useEffect(
    () => () => {
      active.current = false;
      rec.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );
  async function audio(f) {
    if (!f) return;
    B("Opening Whisper…");
    E("");
    try {
      const { transcribe } = await import("./speech");
      S(await transcribe(f, lang, B));
    } catch (e) {
      E(e.message + " You can enter the transcript below.");
    } finally {
      B("");
    }
  }
  async function mic() {
    if (record) {
      rec.current.stop();
      R(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!active.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const r = (rec.current = new MediaRecorder(stream)),
        chunks = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (active.current) {
          R(false);
          audio(new Blob(chunks, { type: r.mimeType }));
        }
      };
      r.start();
      R(true);
      setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, 89000);
    } catch {
      E("Microphone unavailable. Allow microphone access or upload a file.");
    }
  }
  async function run() {
    B("Analysing…");
    E("");
    try {
      let res = await fetch("/api/analyse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, today: date() }),
      });
      if (!res.ok) throw Error();
      if (active.current)
        review({
          ...(await res.json()),
          status: "New",
          source: tab === 2 ? "Text" : "Voice",
        });
    } catch {
      E("Analysis unavailable. Retry or enter details manually.");
    } finally {
      B("");
    }
  }
  return (
    <>
      <h2>New enquiry</h2>
      <div className="tabs">
        {["Record", "Upload", "Paste text"].map((x, i) => (
          <button
            key={x}
            disabled={record || !!busy}
            className={tab === i ? "active" : ""}
            onClick={() => T(i)}
          >
            {x}
          </button>
        ))}
      </div>
      {tab !== 2 && (
        <div className="zone">
          <select
            aria-label="Speech language"
            disabled={record || !!busy}
            value={lang}
            onChange={(e) => L(e.target.value)}
          >
            <option value="english">English</option>
            <option value="hindi">Hindi / Hinglish</option>
          </select>
          <input
            hidden
            type="file"
            accept="audio/*"
            ref={input}
            onChange={(e) => audio(e.target.files[0])}
          />
          <button
            className="green"
            disabled={!!busy}
            onClick={tab ? () => input.current.click() : mic}
          >
            {tab ? <Upload /> : record ? <Square /> : <Mic />}
            {tab
              ? "Choose audio"
              : record
                ? "Stop recording"
                : "Start recording"}
          </button>
          <small>
            Up to 90 seconds · Whisper downloads on first use. Audio stays on
            this device.
          </small>
        </div>
      )}
      <div className="between">
        <b>{tab === 2 ? "Customer message" : "Transcript"}</b>
        <button disabled={!!busy || record} onClick={() => S(sample)}>
          Try example
        </button>
      </div>
      <textarea
        maxLength={5000}
        placeholder="Type or paste the customer’s words…"
        value={text}
        onChange={(e) => S(e.target.value)}
      />
      <p>
        Analysis sends this text to the server. Use messages you have permission
        to process.
      </p>
      {error && <p className="red">{error}</p>}
      <div className="between">
        <button
          disabled={!!busy || record}
          onClick={() =>
            review({ status: "New", text, source: "Text", intent: "Other" })
          }
        >
          Enter manually
        </button>
        <button
          className="green"
          onClick={run}
          disabled={!text.trim() || !!busy || record}
        >
          <Sparkles />
          {busy || "Analyse enquiry"}
        </button>
      </div>
    </>
  );
}
function Edit({ row, save }) {
  const [r, set] = state(row),
    [hi, H] = state(false),
    [copied, C] = state(false),
    [reply, Q] = state(null);
  const field = (key, title, type = "text") => (
    <label>
      {title}
      <input
        type={type}
        min="0"
        step={key === "value" ? "0.01" : "1"}
        required={key === "name"}
        pattern={key === "name" ? ".*\\S.*" : undefined}
        value={r[key] ?? ""}
        onChange={(e) => set({ ...r, [key]: e.target.value })}
      />
    </label>
  );
  const subject = [r.qty, r.item].filter(Boolean).join(" ") || "your request";
  const draft = hi
    ? "Namaste " +
      (r.name || "") +
      "! " +
      subject +
      " ke liye dhanyavaad. " +
      (r.intent === "Support"
        ? "Hum issue check karenge."
        : "Main availability aur price check karunga.") +
      (r.due ? " " + r.due + " ko contact karunga." : "")
    : "Hi " +
      (r.name || "there") +
      ", thanks for reaching out about " +
      subject +
      ". " +
      (r.intent === "Support"
        ? "I’ll investigate the issue."
        : "I’ll check availability and pricing" +
          (r.delivery ? " for delivery by " + r.delivery : "") +
          ".") +
      (r.due ? " I’ll follow up on " + r.due + "." : "");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(r);
      }}
    >
      <h2>{r.id ? "Enquiry details" : "Review enquiry"}</h2>
      <p>
        Check the details before saving. Missing information can stay blank.
      </p>
      <div className="fields">
        {field("name", "Customer *")}
        {field("phone", "Phone", "tel")}
        {field("item", "Product or service")}
        {field("qty", "Quantity", "number")}
        {field("value", "Total budget (₹)", "number")}
        {field("delivery", "Requested delivery")}
        {field("due", "Next follow-up", "date")}
        <label>
          Status
          <select
            value={r.status}
            onChange={(e) => set({ ...r, status: e.target.value })}
          >
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        {field("intent", "Intent")}
        <label>
          Per unit
          <output>{r.qty > 0 && r.value ? money(r.value / r.qty) : "—"}</output>
        </label>
      </div>
      <details>
        <summary>Original message</summary>
        <p>{r.text || "No message"}</p>
      </details>
      <div className="between">
        <b>Suggested reply</b>
        <button
          type="button"
          onClick={() => {
            H(!hi);
            Q(null);
          }}
        >
          {hi ? "Use English" : "Use Hinglish"}
        </button>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(reply ?? draft);
            C(true);
            setTimeout(() => C(false), 1600);
          }}
        >
          <Copy />
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <textarea value={reply ?? draft} onChange={(e) => Q(e.target.value)} />
      <div className="between">
        {r.id ? (
          <button
            className="red"
            type="button"
            onClick={() => confirm("Delete this enquiry?") && save(r, true)}
          >
            <Trash2 />
            Delete
          </button>
        ) : (
          <span />
        )}
        <button className="green">
          Save enquiry <ArrowRight />
        </button>
      </div>
    </form>
  );
}
function App() {
  const [rows, set] = state([]),
    [page, P] = state(0),
    [modal, M] = state(null),
    [query, Q] = state(""),
    [filter, F] = state("All"),
    [menu, U] = state(false),
    [demo, D] = state(false),
    [ready, A] = state(false),
    [error, E] = state("");
  const real = useRef([]);
  useEffect(() => {
    start()
      .then((x) => {
        real.current = x;
        set(x);
        A(true);
      })
      .catch((e) =>
        E(
          "Storage unavailable. Close other BolDesk tabs or enable browser storage. " +
            e.message,
        ),
      );
  }, []);
  useEffect(() => {
    const esc = (e) => {
      if (e.key === "Escape") {
        M(null);
        U(false);
      }
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  function go(i) {
    P(i);
    Q("");
    F("All");
    U(false);
  }
  function toggle() {
    set(demo ? real.current : samples());
    D(!demo);
    go(0);
  }
  async function save(r, remove = false) {
    const row = { ...r, id: r.id || crypto.randomUUID(), name: r.name.trim() };
    try {
      if (!demo) await update(row, remove);
      let next = rows.filter((x) => x.id !== row.id);
      if (!remove) next.unshift(row);
      if (!demo) real.current = next;
      set(next);
      M(null);
      E("");
    } catch (e) {
      alert("Could not save. " + e.message);
    }
  }
  const open = rows.filter((r) => !["Won", "Lost"].includes(r.status)),
    due = open.filter((r) => r.due).sort((a, b) => a.due.localeCompare(b.due));
  const sum = (list) =>
    money(list.reduce((s, r) => s + Number(r.value || 0), 0));
  const visible = (page === 3 ? due : rows).filter(
    (r) =>
      (filter === "All" || r.status === filter) &&
      [r.name, r.item, r.phone, r.text]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const avatar = (r) => (
    <span className={"avatar a" + (r.name.charCodeAt(0) % 4)}>
      {initials(r.name)}
    </span>
  );
  const pill = (r) => (
    <span className={"pill p" + statuses.indexOf(r.status)}>{r.status}</span>
  );
  function exportData() {
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" }),
    );
    a.download = "BolDesk-" + date() + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const capture = (i) => M({ mode: i });
  return (
    <>
      <aside className={menu ? "shown" : ""}>
        <div className="brand">
          <i>
            <AudioLines />
          </i>
          BolDesk
        </div>
        <small>WORKSPACE</small>
        {nav.map((n, i) => {
          let Icon = icons[i];
          return (
            <button
              key={n}
              className={i === page ? "active" : ""}
              onClick={() => go(i)}
            >
              <Icon />
              {n}
              {i === 3 && due.length > 0 && <em>{due.length}</em>}
            </button>
          );
        })}
        <div className="foot">
          <button disabled={!ready} onClick={toggle}>
            <FlaskConical />
            {demo ? "Leave demo" : "Explore demo"}
          </button>
          <button disabled={!rows.length} onClick={exportData}>
            <Download />
            Export data
          </button>
          <hr />
          <div className="profile">
            <i className="avatar">BD</i>
            <div>
              <b>{demo ? "Demo" : "My business"}</b>
              <small>{demo ? "Temporary data" : "Saved on this device"}</small>
            </div>
          </div>
        </div>
      </aside>
      <main>
        <header>
          <button className="mobile" onClick={() => U(!menu)}>
            <Menu />
          </button>
          <House />
          <ChevronRight />
          {nav[page]}
          <button
            className="green"
            disabled={!ready}
            onClick={() => capture(2)}
          >
            <Plus />
            New enquiry
          </button>
        </header>
        <article>
          {demo && (
            <div className="notice">
              Demo workspace · Changes are temporary{" "}
              <button onClick={toggle}>Exit demo</button>
            </div>
          )}
          {error && <p className="red">{error}</p>}
          <div className="between title">
            <h1>{page ? nav[page] : "Business overview"}</h1>
            <span>
              <CalendarClock />
              {new Date().toLocaleDateString("en-IN", {
                weekday: "short",
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
          </div>
          {!page && (
            <>
              <section className="hero">
                <div className="wave">
                  {Array.from({ length: 105 }, (_, i) => (
                    <i
                      key={i}
                      style={{
                        height:
                          6 +
                          Math.pow(Math.sin(i * 0.085), 2) *
                            112 *
                            (0.56 + 0.44 * Math.sin(i * 3.1 + 0.3)) *
                            (0.6 + 0.4 * Math.sin(i * 0.18)) +
                          "px",
                      }}
                    />
                  ))}
                </div>
                <div className="eyebrow">
                  <Sparkles /> AI CAPTURE
                </div>
                <h2>Turn voice notes into enquiries</h2>
                <p>Record a message, upload audio or paste a customer chat.</p>
                <div className="actions">
                  <button disabled={!ready} onClick={() => capture(0)}>
                    <Mic />
                    Record voice
                  </button>
                  <button disabled={!ready} onClick={() => capture(1)}>
                    <Upload />
                    Upload audio
                  </button>
                  <button disabled={!ready} onClick={() => capture(2)}>
                    <Text />
                    Paste text
                  </button>
                </div>
              </section>
              <div className="stats">
                {[
                  [Inbox, "All enquiries", rows.length, 1],
                  [IndianRupee, "Open pipeline", sum(open), 2],
                  [
                    CalendarClock,
                    "Due or overdue",
                    due.filter((r) => r.due <= date()).length,
                    3,
                  ],
                  [
                    CircleCheck,
                    "Won value",
                    sum(rows.filter((r) => r.status === "Won")),
                    2,
                  ],
                ].map(([Icon, n, v, i], j) => (
                  <button key={n} onClick={() => go(i)}>
                    <i className={"a" + j}>
                      <Icon />
                    </i>
                    <div>
                      <small>{n}</small>
                      <strong>{v}</strong>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
          {page !== 0 && (
            <div className="tools">
              <Search />
              <input
                aria-label="Search enquiries"
                placeholder="Search name, phone or message"
                value={query}
                onChange={(e) => Q(e.target.value)}
              />
              {page !== 2 && (
                <select
                  aria-label="Filter status"
                  value={filter}
                  onChange={(e) => F(e.target.value)}
                >
                  {[
                    "All",
                    ...(page === 3 ? statuses.slice(0, 3) : statuses),
                  ].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              )}
            </div>
          )}
          {page === 2 ? (
            <div className="board">
              {statuses.map((s) => {
                let group = visible.filter((x) => x.status === s);
                return (
                  <section key={s}>
                    <b>
                      {s} · {group.length}
                    </b>
                    <p>{sum(group)}</p>
                    {group.map((r) => (
                      <button key={r.id} onClick={() => M(r)}>
                        {r.name}
                        <small>{r.item}</small>
                        {money(r.value)}
                      </button>
                    ))}
                  </section>
                );
              })}
            </div>
          ) : page === 4 ? (
            <div className="panel">
              {[...new Set(visible.map((x) => x.phone || x.name))].map((k) => {
                const g = visible.filter((x) => (x.phone || x.name) === k);
                return (
                  <details key={k}>
                    <summary>
                      {g[0].name} · {g[0].phone} · {g.length} enquiries
                    </summary>
                    {g.map((x) => (
                      <button key={x.id} onClick={() => M(x)}>
                        {x.item || "Details"} · {money(x.value)}
                        {pill(x)}
                      </button>
                    ))}
                  </details>
                );
              })}
              {!visible.length && <p>No matching customers</p>}
            </div>
          ) : (
            <section className="panel">
              <div className="between">
                <h3>
                  {!page
                    ? "Recent enquiries"
                    : page === 3
                      ? "Upcoming and overdue"
                      : "All enquiries"}
                </h3>
                {!page && (
                  <button onClick={() => go(1)}>
                    View all <ArrowUpRight />
                  </button>
                )}
              </div>
              {visible.length ? (
                <>
                  <div className="row headings">
                    {[
                      "Customer",
                      "Requirement",
                      "Budget",
                      "Status",
                      "Follow-up",
                    ].map((n) => (
                      <span key={n}>{n}</span>
                    ))}
                  </div>
                  {visible.slice(0, page ? undefined : 5).map((r) => (
                    <button className="row" key={r.id} onClick={() => M(r)}>
                      <span>
                        {avatar(r)}
                        <b>{r.name}</b>
                      </span>
                      <span>
                        {r.source === "Voice" ? (
                          <AudioLines />
                        ) : (
                          <MessageSquare />
                        )}
                        {r.item || r.intent}
                      </span>
                      <b>{r.value ? money(r.value) : "—"}</b>
                      {pill(r)}
                      <span
                        className={
                          r.due && r.due < date() && open.includes(r)
                            ? "red"
                            : ""
                        }
                      >
                        {open.includes(r) ? label(r.due) : "—"}
                      </span>
                      <ChevronRight />
                    </button>
                  ))}
                </>
              ) : (
                <div className="empty">
                  <AudioLines />
                  <h3>
                    {!ready
                      ? "Opening database…"
                      : page
                        ? "Nothing to show yet"
                        : "Capture your first enquiry"}
                  </h3>
                  {!page && ready && (
                    <>
                      <p>
                        Start above or explore a workspace with sample
                        customers.
                      </p>
                      <button className="green" onClick={toggle}>
                        Explore demo <ArrowRight />
                      </button>
                    </>
                  )}
                </div>
              )}
            </section>
          )}
        </article>
      </main>
      {modal && (
        <div className="overlay">
          <section role="dialog" aria-modal="true">
            <button
              className="close"
              aria-label="Close"
              onClick={() => M(null)}
            >
              <X />
            </button>
            {modal.mode != null ? (
              <Capture mode={modal.mode} review={M} />
            ) : (
              <Edit row={modal} save={save} />
            )}
          </section>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
