import React, { useState, useMemo, useRef, useEffect } from "react";

/* ------------------------------------------------------------------ */
/*  ALQUILA360 — AI Rental Market Research Prototype (Santo Domingo)  */
/*  Illustrative demo dataset. Not live-scraped data.                 */
/* ------------------------------------------------------------------ */

const FONT_IMPORT = `@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600;9..144,700&family=Manrope:wght@400;500;600;700;800&display=swap');`;

const NEIGHBORHOODS = [
  { name: "Piantini", lat: 18.4772, lng: -69.9385, tier: 1 },
  { name: "Naco", lat: 18.4715, lng: -69.9345, tier: 1 },
  { name: "Bella Vista", lat: 18.4574, lng: -69.9502, tier: 1 },
  { name: "Los Cacicazgos", lat: 18.4685, lng: -69.9395, tier: 1 },
  { name: "Evaristo Morales", lat: 18.4745, lng: -69.9280, tier: 2 },
  { name: "Gazcue", lat: 18.4715, lng: -69.9048, tier: 2 },
  { name: "Serrallés", lat: 18.4620, lng: -69.9410, tier: 2 },
  { name: "Mirador Norte", lat: 18.4880, lng: -69.9550, tier: 3 },
];

const PROPERTY_TYPES = ["Apartment", "Penthouse", "House", "Villa", "Office", "Commercial", "Other"];

const SOURCES = ["Corotos", "Supercasas", "Encuentra24", "Remax DR (listing page)", "Century21 DR (listing page)"];

const AGENTS = ["Ana Read Realty", "Caribe Prime Properties", "DR Home Group", "Malecón Realty", "Piantini Properties Co.", null];

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return function () {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hashStr(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h) || 1;
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function median(arr) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/* --- Generate an illustrative, internally-consistent listing set --- */
function generateListings(address, radiusKm) {
  const seed = hashStr(address.toLowerCase().trim() || "santo domingo");
  const rnd = seededRandom(seed);
  const centerLat = 18.4720 + (rnd() - 0.5) * 0.01;
  const centerLng = -69.9380 + (rnd() - 0.5) * 0.01;

  const count = Math.round(18 + rnd() * 34); // 18-52 raw listings before de-dup
  const raw = [];

  for (let i = 0; i < count; i++) {
    const nb = NEIGHBORHOODS[Math.floor(rnd() * NEIGHBORHOODS.length)];
    const tierMult = nb.tier === 1 ? 1.35 : nb.tier === 2 ? 1.0 : 0.72;
    const type = PROPERTY_TYPES[Math.floor(rnd() * (PROPERTY_TYPES.length - 1))]; // bias away from "Other"
    const lat = nb.lat + (rnd() - 0.5) * (radiusKm / 90);
    const lng = nb.lng + (rnd() - 0.5) * (radiusKm / 90);
    const distance = haversineKm(centerLat, centerLng, lat, lng);
    if (distance > radiusKm * 1.02) continue;

    let baseSqm, basePricePerSqm, beds, baths;
    if (type === "Apartment") { baseSqm = 70 + rnd() * 110; basePricePerSqm = 11 + rnd() * 7; beds = 1 + Math.floor(rnd() * 3); baths = 1 + Math.floor(rnd() * 2); }
    else if (type === "Penthouse") { baseSqm = 180 + rnd() * 180; basePricePerSqm = 15 + rnd() * 9; beds = 3 + Math.floor(rnd() * 2); baths = 3 + Math.floor(rnd() * 2); }
    else if (type === "House") { baseSqm = 150 + rnd() * 150; basePricePerSqm = 9 + rnd() * 6; beds = 2 + Math.floor(rnd() * 3); baths = 2 + Math.floor(rnd() * 2); }
    else if (type === "Villa") { baseSqm = 300 + rnd() * 300; basePricePerSqm = 12 + rnd() * 8; beds = 4 + Math.floor(rnd() * 3); baths = 4 + Math.floor(rnd() * 2); }
    else if (type === "Office") { baseSqm = 60 + rnd() * 200; basePricePerSqm = 10 + rnd() * 6; beds = 0; baths = 1 + Math.floor(rnd() * 2); }
    else { baseSqm = 80 + rnd() * 250; basePricePerSqm = 8 + rnd() * 6; beds = 0; baths = 1 + Math.floor(rnd() * 2); }

    const sqm = Math.round(baseSqm);
    const pricePerSqm = basePricePerSqm * tierMult;
    const price = Math.round((sqm * pricePerSqm) / 10) * 10;

    const numSources = rnd() < 0.28 ? (rnd() < 0.3 ? 3 : 2) : 1;
    const shuffledSources = [...SOURCES].sort(() => rnd() - 0.5).slice(0, numSources);
    const verified = rnd() > 0.12;
    const daysAgo = Math.floor(rnd() * 21);
    const foundDate = new Date(Date.now() - daysAgo * 86400000);

    raw.push({
      id: `L${i}-${seed}`,
      neighborhood: nb.name,
      lat, lng,
      distance: Math.round(distance * 100) / 100,
      type,
      price,
      currency: "USD",
      sqm,
      pricePerSqm: Math.round(pricePerSqm * 100) / 100,
      beds, baths,
      parking: rnd() > 0.35,
      pool: rnd() > 0.55,
      furnished: rnd() > 0.5,
      oceanView: nb.name === "Bella Vista" ? rnd() > 0.6 : rnd() > 0.9,
      agent: AGENTS[Math.floor(rnd() * AGENTS.length)],
      sources: shuffledSources,
      verified,
      status: rnd() > 0.9 ? "POSSIBLY EXPIRED" : "ACTIVE",
      foundDate,
      lastVerified: new Date(foundDate.getTime() + Math.floor(rnd() * daysAgo) * 86400000),
    });
  }
  return { listings: raw, center: { lat: centerLat, lng: centerLng } };
}

function fmtMoney(n) {
  return "$" + Math.round(n).toLocaleString("en-US");
}
function fmtDate(d) {
  return d.toLocaleDateString("es-DO", { day: "2-digit", month: "short", year: "numeric" });
}

/* ------------------------------ UI atoms ----------------------------- */

const RADIUS_OPTIONS = [0.5, 1, 2, 5, 10];

function Chip({ active, onClick, children }) {
  return (
    <button onClick={onClick} className="chip" data-active={active}>
      {children}
    </button>
  );
}

function StatBlock({ label, value, sub }) {
  return (
    <div className="statblock">
      <div className="statblock-value">{value}</div>
      <div className="statblock-label">{label}</div>
      {sub && <div className="statblock-sub">{sub}</div>}
    </div>
  );
}

/* ------------------------------- App ---------------------------------- */

export default function App() {
  const [view, setView] = useState("home");
  const [tab, setTab] = useState("list");
  const [address, setAddress] = useState("Av. Abraham Lincoln, Santo Domingo");
  const [radius, setRadius] = useState(2);
  const [propType, setPropType] = useState("Apartment");
  const [minRent, setMinRent] = useState("");
  const [maxRent, setMaxRent] = useState("");
  const [beds, setBeds] = useState("Any");
  const [furnished, setFurnished] = useState("Any");

  const [dataset, setDataset] = useState(null);
  const [selectedListing, setSelectedListing] = useState(null);
  const [calcPrice, setCalcPrice] = useState(320000);
  const [calcVacancy, setCalcVacancy] = useState(6);
  const [calcOpex, setCalcOpex] = useState(18);

  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef(null);

  function runSearch() {
    const result = generateListings(address, radius);
    setDataset(result);
    setSelectedListing(null);
    setChatMessages([]);
    setView("results");
    setTab("list");
  }

  const filtered = useMemo(() => {
    if (!dataset) return [];
    return dataset.listings.filter((l) => {
      if (propType !== "Any" && l.type !== propType) return false;
      if (minRent && l.price < Number(minRent)) return false;
      if (maxRent && l.price > Number(maxRent)) return false;
      if (beds !== "Any") {
        const bMin = Number(beds);
        if (l.beds < bMin) return false;
      }
      if (furnished !== "Any" && (furnished === "Furnished") !== l.furnished) return false;
      return true;
    });
  }, [dataset, propType, minRent, maxRent, beds, furnished]);

  const stats = useMemo(() => {
    if (!filtered.length) return null;
    const prices = filtered.map((l) => l.price);
    const perSqm = filtered.map((l) => l.pricePerSqm);
    const byType = {};
    filtered.forEach((l) => {
      byType[l.type] = (byType[l.type] || 0) + 1;
    });
    return {
      count: filtered.length,
      min: Math.min(...prices),
      max: Math.max(...prices),
      avg: prices.reduce((a, b) => a + b, 0) / prices.length,
      median: median(prices),
      avgPerSqm: perSqm.reduce((a, b) => a + b, 0) / perSqm.length,
      medianPerSqm: median(perSqm),
      byType,
    };
  }, [filtered]);

  const estimate = useMemo(() => {
    if (!stats) return null;
    const low = stats.median * 0.94;
    const high = stats.median * 1.09;
    return { low, high, mid: stats.median };
  }, [stats]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, chatLoading]);

  async function sendChat() {
    if (!chatInput.trim() || !dataset) return;
    const question = chatInput.trim();
    const newMsgs = [...chatMessages, { role: "user", text: question }];
    setChatMessages(newMsgs);
    setChatInput("");
    setChatLoading(true);

    const compact = filtered.slice(0, 60).map((l) => ({
      id: l.id, type: l.type, neighborhood: l.neighborhood, price: l.price, sqm: l.sqm,
      pricePerSqm: l.pricePerSqm, beds: l.beds, baths: l.baths, distance_km: l.distance,
      parking: l.parking, pool: l.pool, furnished: l.furnished, oceanView: l.oceanView,
      sources: l.sources, verified: l.verified, status: l.status,
    }));

    const system = `You are the AI research assistant inside Alquila360, a rental-market research tool for Santo Domingo. Answer ONLY using the JSON listings dataset provided below — never invent listings, prices or addresses that are not in it. If the dataset can't answer the question, say so plainly ("NO RELIABLE DATA FOUND" for that question). Be concise, use USD, cite neighborhood + price/m² where relevant. This dataset is illustrative demo data, not live scraped data — you may mention that once if relevant, briefly.

DATASET (${compact.length} listings, search: "${address}", radius ${radius}km):
${JSON.stringify(compact)}`;

    try {
      // Calls our own Netlify Function (netlify/functions/chat.js), which holds
      // the real Anthropic API key server-side and forwards the request.
      const response = await fetch("/.netlify/functions/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ system, question }),
      });
      if (!response.ok) throw new Error(`Function returned ${response.status}`);
      const data = await response.json();
      const answer = data.answer || "No response.";
      setChatMessages((m) => [...m, { role: "assistant", text: answer }]);
    } catch (e) {
      setChatMessages((m) => [...m, { role: "assistant", text: "The assistant couldn't be reached. Please check that ANTHROPIC_API_KEY is set in your Netlify environment variables, then try again." }]);
    } finally {
      setChatLoading(false);
    }
  }

  return (
    <div className="app">
      <style>{`
        ${FONT_IMPORT}
        :root {
          --ink: #14231f;
          --paper: #f6f4ee;
          --panel: #ffffff;
          --teal: #0d3b3a;
          --teal-2: #14544f;
          --coral: #e0673f;
          --gold: #c99a3d;
          --line: #e2ddd0;
          --muted: #6b6459;
          --radius: 14px;
        }
        * { box-sizing: border-box; }
        .app {
          font-family: 'Manrope', sans-serif;
          background: var(--paper);
          color: var(--ink);
          min-height: 100%;
          width: 100%;
        }
        h1, h2, h3, .display { font-family: 'Fraunces', serif; }
        .topbar {
          display: flex; align-items: center; justify-content: space-between;
          padding: 18px 22px; background: var(--teal); color: #f6f4ee;
        }
        .brand { display: flex; align-items: baseline; gap: 8px; }
        .brand .mark { font-family:'Fraunces',serif; font-weight:700; font-size: 21px; letter-spacing: -0.02em; }
        .brand .tag { font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #c9d6d2; }
        .badge-demo {
          font-size: 10px; letter-spacing: 0.06em; text-transform: uppercase;
          background: rgba(224,103,63,0.18); color: #ffb595; border: 1px solid rgba(224,103,63,0.4);
          padding: 4px 9px; border-radius: 20px;
        }
        .container { max-width: 980px; margin: 0 auto; padding: 26px 18px 60px; }
        .hero { text-align: left; margin-bottom: 22px; }
        .hero h1 { font-size: 30px; font-weight: 600; margin: 0 0 6px; letter-spacing: -0.01em; }
        .hero p { color: var(--muted); margin: 0; font-size: 14.5px; max-width: 520px; }
        .card {
          background: var(--panel); border: 1px solid var(--line); border-radius: var(--radius);
          padding: 20px;
        }
        .field-label { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--teal-2); margin-bottom: 8px; display:block; }
        input[type=text], input[type=number], select {
          width: 100%; padding: 11px 12px; border: 1.5px solid var(--line); border-radius: 9px;
          font-family: 'Manrope', sans-serif; font-size: 14.5px; background: #fff; color: var(--ink);
        }
        input:focus, select:focus, button:focus-visible { outline: 2px solid var(--coral); outline-offset: 1px; }
        .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        .row-gap { margin-top: 16px; }
        .chip-row { display: flex; flex-wrap: wrap; gap: 8px; }
        .chip {
          border: 1.5px solid var(--line); background: #fff; padding: 8px 14px; border-radius: 999px;
          font-size: 13.5px; font-weight: 600; cursor: pointer; color: var(--ink); font-family: 'Manrope', sans-serif;
        }
        .chip[data-active="true"] { background: var(--teal); border-color: var(--teal); color: #fff; }
        .btn-primary {
          background: var(--coral); color: #fff; border: none; padding: 14px 22px; border-radius: 10px;
          font-weight: 700; font-size: 15px; cursor: pointer; width: 100%; font-family:'Manrope',sans-serif;
          letter-spacing: 0.01em;
        }
        .btn-primary:hover { background: #c85a34; }
        .btn-secondary {
          background: transparent; border: 1.5px solid var(--teal); color: var(--teal); padding: 8px 16px;
          border-radius: 8px; font-weight: 700; cursor: pointer; font-size: 13px; font-family:'Manrope',sans-serif;
        }
        .tabs { display: flex; gap: 4px; border-bottom: 1.5px solid var(--line); margin: 22px 0 18px; }
        .tab-btn {
          background: none; border: none; padding: 10px 4px; margin-right: 22px; font-size: 14px; font-weight: 700;
          color: var(--muted); cursor: pointer; border-bottom: 2.5px solid transparent; font-family:'Manrope',sans-serif;
        }
        .tab-btn[data-active="true"] { color: var(--teal); border-bottom-color: var(--coral); }
        .listing-card {
          background: var(--panel); border: 1px solid var(--line); border-radius: var(--radius);
          padding: 16px; margin-bottom: 12px; cursor: pointer; transition: border-color .15s;
        }
        .listing-card:hover { border-color: var(--teal-2); }
        .listing-top { display:flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
        .listing-price { font-family:'Fraunces',serif; font-size: 22px; font-weight: 600; color: var(--teal); }
        .listing-type { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--coral); font-weight: 700; }
        .listing-meta { display:flex; gap: 14px; margin-top: 8px; font-size: 13px; color: var(--muted); flex-wrap: wrap; }
        .pill { font-size: 10.5px; padding: 3px 8px; border-radius: 6px; font-weight: 700; letter-spacing:0.03em; }
        .pill-verified { background: #e4efe6; color: #23623a; }
        .pill-unverified { background: #f6e9dc; color: #93551a; }
        .pill-sources { background: #eceff5; color: var(--teal-2); }
        .pill-expired { background: #f5e3e0; color: #9c3b2a; }
        .source-list { margin-top: 10px; font-size: 12.5px; color: var(--muted); border-top: 1px dashed var(--line); padding-top: 10px; }
        .source-list a { color: var(--teal-2); text-decoration: none; font-weight: 600; }
        .statgrid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
        .statblock { background: var(--panel); border: 1px solid var(--line); border-radius: 12px; padding: 14px; }
        .statblock-value { font-family:'Fraunces',serif; font-size: 21px; font-weight: 600; color: var(--teal); }
        .statblock-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); margin-top: 2px; }
        .statblock-sub { font-size: 11px; color: var(--coral); margin-top: 2px; }
        .typebar-row { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; font-size: 13px; }
        .typebar-track { flex: 1; height: 8px; background: #ece8dd; border-radius: 5px; overflow: hidden; }
        .typebar-fill { height: 100%; background: var(--teal-2); }
        .map-wrap { background: var(--panel); border: 1px solid var(--line); border-radius: var(--radius); padding: 10px; }
        .estimate-banner {
          background: var(--teal); color: #fff; border-radius: var(--radius); padding: 22px; margin-bottom: 18px;
        }
        .estimate-range { font-family:'Fraunces',serif; font-size: 30px; font-weight: 600; }
        .estimate-mid { color: #ffb595; font-weight: 700; font-size: 14px; margin-top: 4px; }
        .disclaimer { font-size: 11.5px; color: var(--muted); margin-top: 10px; line-height: 1.5; }
        .chat-box { background: var(--panel); border: 1px solid var(--line); border-radius: var(--radius); display:flex; flex-direction:column; height: 460px; }
        .chat-scroll { flex:1; overflow-y: auto; padding: 16px; }
        .chat-msg { margin-bottom: 12px; max-width: 85%; padding: 10px 13px; border-radius: 10px; font-size: 13.5px; line-height: 1.5; white-space: pre-wrap; }
        .chat-user { background: var(--teal); color: #fff; margin-left: auto; }
        .chat-assistant { background: #f0ede3; color: var(--ink); }
        .chat-input-row { display:flex; gap: 8px; border-top: 1px solid var(--line); padding: 10px; }
        .chat-input-row input { flex:1; }
        .empty-note { font-size: 13px; color: var(--muted); padding: 30px 0; text-align:center; }
        .suggest-row { display:flex; flex-wrap:wrap; gap:6px; margin-top: 10px; }
        .suggest-chip { font-size: 11.5px; padding: 6px 10px; border-radius: 8px; background: #eceff5; color: var(--teal-2); border: none; cursor: pointer; font-weight:600; }
        .detail-panel { background: var(--panel); border: 1px solid var(--line); border-radius: var(--radius); padding: 18px; margin-top: 14px; }
        .kv-grid { display:grid; grid-template-columns: 1fr 1fr; gap: 8px 20px; font-size: 13.5px; margin-top: 10px; }
        .kv-grid div span { color: var(--muted); }
        .close-x { background:none; border:none; cursor:pointer; color: var(--muted); font-size: 13px; font-weight: 700; }
        .calc-result-row { display:flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px dashed var(--line); font-size: 14px; }
        .calc-result-row:last-child { border-bottom:none; font-weight: 800; color: var(--teal); font-size: 16px;}
        @media (max-width: 640px) {
          .statgrid { grid-template-columns: repeat(2,1fr); }
          .grid2 { grid-template-columns: 1fr; }
        }
      `}</style>

      <div className="topbar">
        <div className="brand">
          <span className="mark">Alquila360</span>
          <span className="tag">Rental Market Intelligence · RD</span>
        </div>
        <span className="badge-demo">Demo dataset</span>
      </div>

      <div className="container">
        {view === "home" && (
          <>
            <div className="hero">
              <h1>Enter an address. See the entire rental market around it.</h1>
              <p>Search radius, comparable listings, market medians, and an AI rent estimate — built for Santo Domingo.</p>
            </div>

            <div className="card">
              <label className="field-label">Address or location</label>
              <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="e.g. Av. Abraham Lincoln, Santo Domingo" />

              <div className="row-gap">
                <label className="field-label">Search radius</label>
                <div className="chip-row">
                  {RADIUS_OPTIONS.map((r) => (
                    <Chip key={r} active={radius === r} onClick={() => setRadius(r)}>
                      {r < 1 ? `${r * 1000} m` : `${r} km`}
                    </Chip>
                  ))}
                </div>
              </div>

              <div className="row-gap">
                <label className="field-label">Property type</label>
                <div className="chip-row">
                  {PROPERTY_TYPES.map((t) => (
                    <Chip key={t} active={propType === t} onClick={() => setPropType(t)}>{t}</Chip>
                  ))}
                </div>
              </div>

              <div className="row-gap grid2">
                <div>
                  <label className="field-label">Min rent (USD)</label>
                  <input type="number" value={minRent} onChange={(e) => setMinRent(e.target.value)} placeholder="No minimum" />
                </div>
                <div>
                  <label className="field-label">Max rent (USD)</label>
                  <input type="number" value={maxRent} onChange={(e) => setMaxRent(e.target.value)} placeholder="No maximum" />
                </div>
              </div>

              <div className="row-gap grid2">
                <div>
                  <label className="field-label">Bedrooms</label>
                  <select value={beds} onChange={(e) => setBeds(e.target.value)}>
                    <option>Any</option><option value="1">1+</option><option value="2">2+</option><option value="3">3+</option><option value="4">4+</option>
                  </select>
                </div>
                <div>
                  <label className="field-label">Furnished</label>
                  <select value={furnished} onChange={(e) => setFurnished(e.target.value)}>
                    <option>Any</option><option>Furnished</option><option>Unfurnished</option>
                  </select>
                </div>
              </div>

              <div className="row-gap">
                <button className="btn-primary" onClick={runSearch}>Search rental market</button>
              </div>
              <div className="disclaimer">
                This prototype runs on illustrative demo listings for design and logic testing — not live-scraped data. Every result still carries a source, a found date, and a verification flag, matching the data model a production scraper pipeline would populate.
              </div>
            </div>
          </>
        )}

        {view === "results" && dataset && (
          <>
            <button className="btn-secondary" onClick={() => setView("home")}>← New search</button>
            <div className="hero row-gap">
              <h2 style={{ fontSize: 22, margin: "14px 0 4px" }}>{address}</h2>
              <p>{radius < 1 ? `${radius * 1000} m` : `${radius} km`} radius · {stats ? stats.count : 0} matching listings · {propType}</p>
            </div>

            <div className="tabs">
              {["list", "map", "analysis", "estimate", "calculator", "chat"].map((t) => (
                <button key={t} className="tab-btn" data-active={tab === t} onClick={() => setTab(t)}>
                  {{ list: "Listings", map: "Map", analysis: "Market analysis", estimate: "AI estimate", calculator: "Investment calc", chat: "Ask the AI" }[t]}
                </button>
              ))}
            </div>

            {tab === "list" && (
              <div>
                {!filtered.length && <div className="empty-note">NO RELIABLE DATA FOUND for this combination of filters. Try widening the radius or filters.</div>}
                {filtered.map((l) => (
                  <div key={l.id} className="listing-card" onClick={() => setSelectedListing(l)}>
                    <div className="listing-top">
                      <div>
                        <div className="listing-type">{l.type} · {l.neighborhood}</div>
                        <div className="listing-price">{fmtMoney(l.price)}/mo</div>
                      </div>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
                        {l.status === "POSSIBLY EXPIRED" && <span className="pill pill-expired">POSSIBLY EXPIRED</span>}
                        <span className={"pill " + (l.verified ? "pill-verified" : "pill-unverified")}>{l.verified ? "VERIFIED" : "UNVERIFIED"}</span>
                        {l.sources.length > 1 && <span className="pill pill-sources">Found on {l.sources.length} sites</span>}
                      </div>
                    </div>
                    <div className="listing-meta">
                      <span>{l.sqm} m²</span>
                      <span>{fmtMoney(l.pricePerSqm)}/m²</span>
                      {l.beds > 0 && <span>{l.beds} bd</span>}
                      <span>{l.baths} ba</span>
                      <span>{l.distance} km away</span>
                      {l.parking && <span>Parking</span>}
                      {l.pool && <span>Pool</span>}
                      {l.oceanView && <span>Ocean view</span>}
                    </div>
                    <div className="source-list">
                      Sources: {l.sources.join(", ")} · found {fmtDate(l.foundDate)} · last verified {fmtDate(l.lastVerified)}
                    </div>
                  </div>
                ))}

                {selectedListing && (
                  <div className="detail-panel">
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <h3 style={{ margin: 0, fontSize: 18 }}>{selectedListing.type} · {selectedListing.neighborhood}</h3>
                      <button className="close-x" onClick={() => setSelectedListing(null)}>CLOSE ✕</button>
                    </div>
                    <div className="kv-grid">
                      <div><span>Rent: </span>{fmtMoney(selectedListing.price)}/mo</div>
                      <div><span>Size: </span>{selectedListing.sqm} m²</div>
                      <div><span>Price/m²: </span>{fmtMoney(selectedListing.pricePerSqm)}</div>
                      <div><span>Distance: </span>{selectedListing.distance} km</div>
                      <div><span>Bedrooms: </span>{selectedListing.beds}</div>
                      <div><span>Bathrooms: </span>{selectedListing.baths}</div>
                      <div><span>Agent: </span>{selectedListing.agent || "Not listed"}</div>
                      <div><span>Status: </span>{selectedListing.status}</div>
                    </div>
                    <div className="source-list">
                      Original sources: {selectedListing.sources.join(" · ")}<br />
                      (Demo mode — no live outbound listing URL. In production each source name links to the original listing URL captured at crawl time.)
                    </div>
                  </div>
                )}
              </div>
            )}

            {tab === "map" && (
              <MapView dataset={dataset} listings={filtered} radius={radius} onSelect={setSelectedListing} selected={selectedListing} />
            )}

            {tab === "analysis" && (
              stats ? (
                <div>
                  <div className="statgrid">
                    <StatBlock label="Active listings" value={stats.count} />
                    <StatBlock label="Median rent" value={fmtMoney(stats.median)} />
                    <StatBlock label="Median rent/m²" value={fmtMoney(stats.medianPerSqm)} />
                    <StatBlock label="Range" value={`${fmtMoney(stats.min)}–${fmtMoney(stats.max)}`} />
                    <StatBlock label="Average rent" value={fmtMoney(stats.avg)} />
                    <StatBlock label="Average rent/m²" value={fmtMoney(stats.avgPerSqm)} />
                  </div>
                  <div className="card">
                    <label className="field-label">Breakdown by property type</label>
                    {Object.entries(stats.byType).sort((a, b) => b[1] - a[1]).map(([t, c]) => (
                      <div className="typebar-row" key={t}>
                        <div style={{ width: 100 }}>{t}</div>
                        <div className="typebar-track"><div className="typebar-fill" style={{ width: `${(c / stats.count) * 100}%` }} /></div>
                        <div style={{ width: 30, textAlign: "right", color: "var(--muted)" }}>{c}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : <div className="empty-note">No listings to analyze — adjust filters.</div>
            )}

            {tab === "estimate" && (
              estimate ? (
                <div>
                  <div className="estimate-banner">
                    <div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: "0.06em", opacity: 0.8 }}>Estimated market rent</div>
                    <div className="estimate-range">{fmtMoney(estimate.low)} – {fmtMoney(estimate.high)}</div>
                    <div className="estimate-mid">Most likely: {fmtMoney(estimate.mid)}/month</div>
                  </div>
                  <div className="card">
                    <label className="field-label">Based on {filtered.length} comparable listings</label>
                    <p style={{ fontSize: 13.5, color: "var(--muted)", margin: "6px 0 0" }}>
                      Range derived from the median ± spread of comparable {propType.toLowerCase()} listings within {radius < 1 ? radius * 1000 + "m" : radius + "km"} of {address}. This is a statistical estimate from comparable listings, not a guaranteed rental price or professional appraisal.
                    </p>
                  </div>
                </div>
              ) : <div className="empty-note">Not enough comparable listings for an estimate.</div>
            )}

            {tab === "calculator" && (
              <div className="card">
                <label className="field-label">Purchase price (USD)</label>
                <input type="number" value={calcPrice} onChange={(e) => setCalcPrice(Number(e.target.value))} />
                <div className="row-gap grid2">
                  <div>
                    <label className="field-label">Estimated vacancy (%)</label>
                    <input type="number" value={calcVacancy} onChange={(e) => setCalcVacancy(Number(e.target.value))} />
                  </div>
                  <div>
                    <label className="field-label">Operating expenses (% of gross)</label>
                    <input type="number" value={calcOpex} onChange={(e) => setCalcOpex(Number(e.target.value))} />
                  </div>
                </div>
                {(() => {
                  const monthlyRent = estimate ? estimate.mid : 0;
                  const grossAnnual = monthlyRent * 12;
                  const afterVacancy = grossAnnual * (1 - calcVacancy / 100);
                  const opexAmt = afterVacancy * (calcOpex / 100);
                  const netIncome = afterVacancy - opexAmt;
                  const grossYield = calcPrice ? (grossAnnual / calcPrice) * 100 : 0;
                  const netYield = calcPrice ? (netIncome / calcPrice) * 100 : 0;
                  return (
                    <div className="row-gap">
                      <div className="calc-result-row"><span>Annual gross rent (est.)</span><span>{fmtMoney(grossAnnual)}</span></div>
                      <div className="calc-result-row"><span>After vacancy</span><span>{fmtMoney(afterVacancy)}</span></div>
                      <div className="calc-result-row"><span>Operating expenses</span><span>-{fmtMoney(opexAmt)}</span></div>
                      <div className="calc-result-row"><span>Net rental income</span><span>{fmtMoney(netIncome)}</span></div>
                      <div className="calc-result-row"><span>Gross yield</span><span>{grossYield.toFixed(2)}%</span></div>
                      <div className="calc-result-row"><span>Net yield</span><span>{netYield.toFixed(2)}%</span></div>
                    </div>
                  );
                })()}
                <div className="disclaimer">Rent input is the AI estimate's "most likely" figure for the current search & filters. Adjust filters on the Listings tab to change the comparable set feeding this number.</div>
              </div>
            )}

            {tab === "chat" && (
              <div className="chat-box">
                <div className="chat-scroll">
                  {!chatMessages.length && (
                    <div className="empty-note">
                      Ask about the {filtered.length} listings currently matching your filters.
                      <div className="suggest-row">
                        {["Which apartment has the lowest rent per m²?", "Give me the 5 best rental opportunities.", "Which listings are below the local median?", "Any penthouses under $3,000?"].map((q) => (
                          <button key={q} className="suggest-chip" onClick={() => setChatInput(q)}>{q}</button>
                        ))}
                      </div>
                    </div>
                  )}
                  {chatMessages.map((m, i) => (
                    <div key={i} className={"chat-msg " + (m.role === "user" ? "chat-user" : "chat-assistant")}>{m.text}</div>
                  ))}
                  {chatLoading && <div className="chat-msg chat-assistant">Thinking…</div>}
                  <div ref={chatEndRef} />
                </div>
                <div className="chat-input-row">
                  <input type="text" value={chatInput} onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && sendChat()} placeholder="Ask about this market…" />
                  <button className="btn-secondary" onClick={sendChat} disabled={chatLoading}>Send</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ------------------------------ Map view -------------------------------- */

function MapView({ dataset, listings, radius, onSelect, selected }) {
  const size = 560;
  const cx = size / 2, cy = size / 2;
  const maxKm = radius;
  const typeColor = {
    Apartment: "#0d3b3a", Penthouse: "#c99a3d", House: "#e0673f",
    Villa: "#7a4fb0", Office: "#2f6fb0", Commercial: "#2f6fb0", Other: "#6b6459",
  };

  function project(l) {
    const bearing = Math.atan2(l.lng - dataset.center.lng, l.lat - dataset.center.lat);
    const r = (Math.min(l.distance, maxKm) / maxKm) * (size / 2 - 24);
    return { x: cx + r * Math.sin(bearing), y: cy - r * Math.cos(bearing) };
  }

  return (
    <div className="map-wrap">
      <svg viewBox={`0 0 ${size} ${size}`} width="100%" style={{ maxHeight: 560 }}>
        <circle cx={cx} cy={cy} r={size / 2 - 24} fill="#eef2ef" stroke="#d7dfd9" />
        <circle cx={cx} cy={cy} r={(size / 2 - 24) * 0.66} fill="none" stroke="#d7dfd9" strokeDasharray="4 4" />
        <circle cx={cx} cy={cy} r={(size / 2 - 24) * 0.33} fill="none" stroke="#d7dfd9" strokeDasharray="4 4" />
        <circle cx={cx} cy={cy} r={6} fill="#e0673f" stroke="#fff" strokeWidth="2" />
        {listings.map((l) => {
          const p = project(l);
          const active = selected && selected.id === l.id;
          return (
            <g key={l.id} onClick={() => onSelect(l)} style={{ cursor: "pointer" }}>
              <circle cx={p.x} cy={p.y} r={active ? 9 : 6.5} fill={typeColor[l.type] || "#6b6459"} opacity={active ? 1 : 0.85} stroke="#fff" strokeWidth="1.5" />
            </g>
          );
        })}
      </svg>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 14, padding: "6px 10px 2px", fontSize: 12 }}>
        {Object.entries(typeColor).map(([t, c]) => (
          <div key={t} style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <span style={{ width: 9, height: 9, borderRadius: 9, background: c, display: "inline-block" }} />{t}
          </div>
        ))}
      </div>
      <div className="disclaimer" style={{ padding: "0 10px 10px" }}>
        Radial schematic centered on the searched address (dashed rings mark ⅓ and ⅔ of the radius) — a production build would render this on a real map (e.g. Google Maps / Mapbox) using each listing's geocoded coordinates.
      </div>
    </div>
  );
}
