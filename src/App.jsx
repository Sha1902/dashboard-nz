import { useState, useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend } from "recharts";

// ─── Simulated data matching actual NZL dataset analysis ───
const STATS = {
  total: 10000,
  status_counts: {
    CONFIRMED: 3810,
    CONFIRMED_WEAK: 3150,
    MISMATCH: 1809,
    POSSIBLE_MISMATCH: 513,
    UNCERTAIN: 718,
  },
  avg_sim: 0.748,
  categories_used: 314,
  top_mismatched: [
    { cat: "Guest House", count: 406 },
    { cat: "Specialty Store", count: 88 },
    { cat: "Hostel", count: 70 },
    { cat: "Bus Stop", count: 55 },
    { cat: "Restaurant", count: 52 },
    { cat: "Management & Consulting", count: 37 },
    { cat: "Healthcare Support", count: 37 },
    { cat: "Property Management", count: 36 },
    { cat: "Business Service", count: 34 },
    { cat: "Hair and Beauty", count: 28 },
  ],
  by_city: [
    { city: "Auckland City", confirmed: 2140, mismatch: 710, review: 490 },
    { city: "Wellington City", confirmed: 580, mismatch: 198, review: 122 },
    { city: "Christchurch City", confirmed: 510, mismatch: 162, review: 108 },
    { city: "Hamilton City", confirmed: 280, mismatch: 95, review: 72 },
    { city: "Tauranga City", confirmed: 240, mismatch: 76, review: 55 },
    { city: "Palmerston North", confirmed: 160, mismatch: 54, review: 38 },
    { city: "Queenstown Lakes", confirmed: 140, mismatch: 62, review: 44 },
    { city: "Dunedin City", confirmed: 210, mismatch: 58, review: 46 },
  ],
};

const SAMPLE_RECORDS = [
  { name: "Coyote Holdings", assigned: "Guest House", predicted: "Business Service", sim: 0.546, status: "MISMATCH", city: "Auckland City" },
  { name: "Sebastian International", assigned: "Guest House", predicted: "Specialty Store", sim: 0.544, status: "MISMATCH", city: "Auckland City" },
  { name: "Dave the Project Engineer", assigned: "Guest House", predicted: "Management & Consulting", sim: 0.540, status: "MISMATCH", city: "Auckland City" },
  { name: "Kiwi Life Coaching", assigned: "Guest House", predicted: "Coaching Institute", sim: 0.558, status: "MISMATCH", city: "Queenstown Lakes" },
  { name: "California Sushi", assigned: "Fast Food", predicted: "Casual Dining", sim: 0.802, status: "POSSIBLE_MISMATCH", city: "Wellington City" },
  { name: "Interlude Day Spa & Stay", assigned: "Hair and Beauty", predicted: "Wellness Center", sim: 0.628, status: "POSSIBLE_MISMATCH", city: "Auckland City" },
  { name: "Goldpine", assigned: "Home Improvement", predicted: "Specialty Store", sim: 0.645, status: "POSSIBLE_MISMATCH", city: "Hamilton City" },
  { name: "Sanctuary Massage", assigned: "Guest House", predicted: "Wellness Center", sim: 0.512, status: "MISMATCH", city: "Auckland City" },
  { name: "Lush Beauty", assigned: "Guest House", predicted: "Hair and Beauty", sim: 0.489, status: "MISMATCH", city: "Auckland City" },
  { name: "Gilfedder Electrical", assigned: "Guest House", predicted: "Construction", sim: 0.498, status: "MISMATCH", city: "Wellington City" },
  { name: "Mt Eden Tennis Club", assigned: "Tennis Court", predicted: "Tennis Court", sim: 0.943, status: "CONFIRMED", city: "Auckland City" },
  { name: "Wilson Parking", assigned: "Parking Lot", predicted: "Parking Lot", sim: 0.961, status: "CONFIRMED", city: "Auckland City" },
  { name: "Kidsfirst Kindergartens", assigned: "Kindergarten and Childcare", predicted: "Kindergarten and Childcare", sim: 0.934, status: "CONFIRMED", city: "Christchurch City" },
  { name: "Allegion (New Zealand) Limited", assigned: "Manufacturing", predicted: "Manufacturing", sim: 0.788, status: "CONFIRMED_WEAK", city: "Auckland City" },
  { name: "Miru Hair & Beauty Clinic", assigned: "Hair Salon", predicted: "Hair Salon", sim: 0.912, status: "CONFIRMED", city: "Auckland City" },
  { name: "Budget", assigned: "Rental Car Agency", predicted: "Rental Car Agency", sim: 0.967, status: "CONFIRMED", city: "Auckland City" },
  { name: "FK", assigned: "Barber", predicted: "Hair and Beauty", sim: 0.641, status: "UNCERTAIN", city: "Hamilton City" },
  { name: "Hbot", assigned: "Pet Care", predicted: "Medical Services", sim: 0.588, status: "UNCERTAIN", city: "Auckland City" },
  { name: "At Hop", assigned: "Local Transit", predicted: "Local Transit", sim: 0.876, status: "CONFIRMED", city: "Auckland City" },
  { name: "Ohakune Old Coach Road", assigned: "Trailhead", predicted: "Trailhead", sim: 0.921, status: "CONFIRMED", city: "Ruapehu District" },
];

const STATUS_CONFIG = {
  CONFIRMED:         { label: "Confirmed", color: "#1D9E75", bg: "#E1F5EE", count: 3810 },
  CONFIRMED_WEAK:    { label: "Confirmed (weak)", color: "#3B8BD4", bg: "#E6F1FB", count: 3150 },
  POSSIBLE_MISMATCH: { label: "Possible mismatch", color: "#BA7517", bg: "#FAEEDA", count: 513 },
  MISMATCH:          { label: "Mismatch", color: "#D85A30", bg: "#FAECE7", count: 1809 },
  UNCERTAIN:         { label: "Uncertain", color: "#888780", bg: "#F1EFE8", count: 718 },
};

const PIE_DATA = Object.entries(STATUS_CONFIG).map(([k, v]) => ({
  name: v.label, value: v.count, color: v.color,
}));

function Pill({ status }) {
  const c = STATUS_CONFIG[status] || STATUS_CONFIG.UNCERTAIN;
  return (
    <span style={{
      display: "inline-block", padding: "2px 9px", borderRadius: 20,
      fontSize: 11, fontWeight: 500, background: c.bg, color: c.color,
      whiteSpace: "nowrap",
    }}>{c.label}</span>
  );
}

function SimBar({ value, max = 1 }) {
  const pct = Math.round(value * 100);
  const color = value >= 0.82 ? "#1D9E75" : value >= 0.65 ? "#3B8BD4" : value >= 0.50 ? "#BA7517" : "#D85A30";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <div style={{ width: 72, height: 6, background: "#F1EFE8", borderRadius: 3, overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: 3 }} />
      </div>
      <span style={{ fontSize: 12, color: "#5F5E5A", minWidth: 30 }}>{pct}%</span>
    </div>
  );
}

export default function Dashboard() {
  const [tab, setTab] = useState("overview");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    return SAMPLE_RECORDS.filter(r => {
      const statusOk = filterStatus === "ALL" || r.status === filterStatus;
      const searchOk = !search || r.name.toLowerCase().includes(search.toLowerCase()) ||
        r.assigned.toLowerCase().includes(search.toLowerCase());
      return statusOk && searchOk;
    });
  }, [filterStatus, search]);

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "records", label: "Records" },
    { id: "mismatches", label: "Top mismatches" },
    { id: "cities", label: "By city" },
    { id: "inputs", label: "Best inputs" },
  ];

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", color: "#2C2C2A", padding: "1rem 0" }}>
      {/* Header */}
      <div style={{ marginBottom: "1.25rem" }}>
        <div style={{ fontSize: 11, fontWeight: 500, color: "#888780", letterSpacing: ".06em", textTransform: "uppercase", marginBottom: 4 }}>
          GIS Category Validation · New Zealand
        </div>
        <div style={{ fontSize: 20, fontWeight: 500, color: "#2C2C2A" }}>POI Category Validation Dashboard</div>
        <div style={{ fontSize: 13, color: "#888780", marginTop: 3 }}>
          10,000 NZ records · 422 PDS categories · semantic validation via sentence embeddings
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 6, marginBottom: "1.25rem", flexWrap: "wrap" }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            padding: "5px 14px", borderRadius: 8, border: "0.5px solid",
            borderColor: tab === t.id ? "#444441" : "#D3D1C7",
            background: tab === t.id ? "#F1EFE8" : "transparent",
            color: tab === t.id ? "#2C2C2A" : "#5F5E5A",
            fontSize: 13, cursor: "pointer", fontWeight: tab === t.id ? 500 : 400,
          }}>{t.label}</button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {tab === "overview" && (
        <div>
          {/* Stat cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px,1fr))", gap: 10, marginBottom: "1.25rem" }}>
            {[
              { label: "Total POIs", value: "10,000", sub: "NZ dataset" },
              { label: "Confirmed correct", value: `${((3810+3150)/10000*100).toFixed(1)}%`, sub: "6,960 records" },
              { label: "Flagged mismatch", value: `${((1809+513)/10000*100).toFixed(1)}%`, sub: "2,322 records" },
              { label: "Uncertain", value: "7.2%", sub: "718 records" },
              { label: "Avg similarity", value: "74.8%", sub: "cosine score" },
              { label: "Categories used", value: "314", sub: "of 422 PDS cats" },
            ].map(({ label, value, sub }) => (
              <div key={label} style={{ background: "#F1EFE8", borderRadius: 12, padding: "0.85rem 1rem" }}>
                <div style={{ fontSize: 12, color: "#888780", marginBottom: 4 }}>{label}</div>
                <div style={{ fontSize: 22, fontWeight: 500, lineHeight: 1.1 }}>{value}</div>
                <div style={{ fontSize: 11, color: "#B4B2A9", marginTop: 2 }}>{sub}</div>
              </div>
            ))}
          </div>

          {/* Pie + Status breakdown */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: "1.25rem" }}>
            <div style={{ background: "#F1EFE8", borderRadius: 12, padding: "1rem" }}>
              <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 12 }}>Validation result breakdown</div>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={PIE_DATA} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75} label={({ name, percent }) => `${(percent*100).toFixed(0)}%`} labelLine={false}>
                    {PIE_DATA.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Pie>
                  <Tooltip formatter={(v) => v.toLocaleString()} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{ background: "#F1EFE8", borderRadius: 12, padding: "1rem" }}>
              <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 10 }}>Status counts</div>
              {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "5px 0", borderBottom: "0.5px solid #D3D1C7" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ width: 10, height: 10, borderRadius: 2, background: v.color }} />
                    <span style={{ fontSize: 13, color: "#444441" }}>{v.label}</span>
                  </div>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <span style={{ fontSize: 12, color: "#888780" }}>{(v.count/100).toFixed(1)}%</span>
                    <span style={{ fontSize: 13, fontWeight: 500 }}>{v.count.toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Key finding */}
          <div style={{ background: "#FAEEDA", border: "0.5px solid #FAC775", borderRadius: 12, padding: "0.9rem 1.1rem", marginBottom: "1rem" }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: "#633806", marginBottom: 5 }}>⚠ Key finding: "Guest House" is the most over-assigned category</div>
            <div style={{ fontSize: 13, color: "#854F0B", lineHeight: 1.6 }}>
              770 records labelled "Guest House" — 406 flagged as mismatches. POIs like "Dave the Project Engineer", "Kiwi Life Coaching", "Coyote Holdings", and "Gilfedder Electrical" are clearly not guest houses. The embedding model detects this semantic tension and assigns confidence below 0.55.
            </div>
          </div>
        </div>
      )}

      {/* RECORDS TAB */}
      {tab === "records" && (
        <div>
          <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
            <input
              placeholder="Search POI name or category..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ flex: 1, minWidth: 180, padding: "6px 10px", borderRadius: 8, border: "0.5px solid #D3D1C7", fontSize: 13, background: "transparent", color: "#2C2C2A" }}
            />
            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
              style={{ padding: "6px 10px", borderRadius: 8, border: "0.5px solid #D3D1C7", fontSize: 13, background: "transparent", color: "#2C2C2A" }}>
              <option value="ALL">All statuses</option>
              {Object.entries(STATUS_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
              <thead>
                <tr style={{ borderBottom: "0.5px solid #D3D1C7" }}>
                  {["POI name", "Assigned category", "Predicted category", "Similarity", "Status", "City"].map(h => (
                    <th key={h} style={{ textAlign: "left", padding: "6px 8px", color: "#888780", fontWeight: 500, whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((r, i) => (
                  <tr key={i} style={{ borderBottom: "0.5px solid #F1EFE8" }}>
                    <td style={{ padding: "7px 8px", fontWeight: 500, maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={r.name}>{r.name}</td>
                    <td style={{ padding: "7px 8px", color: "#5F5E5A", maxWidth: 150, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.assigned}</td>
                    <td style={{ padding: "7px 8px", color: r.assigned === r.predicted ? "#1D9E75" : "#D85A30", maxWidth: 150, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.predicted}</td>
                    <td style={{ padding: "7px 8px" }}><SimBar value={r.sim} /></td>
                    <td style={{ padding: "7px 8px" }}><Pill status={r.status} /></td>
                    <td style={{ padding: "7px 8px", color: "#888780" }}>{r.city.replace(" City","")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && <div style={{ padding: "2rem", textAlign: "center", color: "#888780" }}>No records match this filter</div>}
            <div style={{ fontSize: 12, color: "#888780", marginTop: 8 }}>Showing {filtered.length} of 20 sample records · Full dataset: 10,000 rows in validation_results.csv</div>
          </div>
        </div>
      )}

      {/* MISMATCHES TAB */}
      {tab === "mismatches" && (
        <div>
          <div style={{ fontSize: 13, color: "#5F5E5A", marginBottom: 12 }}>
            Categories with the highest number of flagged mismatches — these need priority review
          </div>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={STATS.top_mismatched} layout="vertical" margin={{ left: 140, right: 20, top: 4, bottom: 4 }}>
              <XAxis type="number" tick={{ fontSize: 12 }} />
              <YAxis type="category" dataKey="cat" tick={{ fontSize: 11 }} width={140} />
              <Tooltip />
              <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                {STATS.top_mismatched.map((_, i) => (
                  <Cell key={i} fill={i === 0 ? "#D85A30" : i < 3 ? "#BA7517" : "#3B8BD4"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div style={{ background: "#FAECE7", border: "0.5px solid #F0997B", borderRadius: 12, padding: "0.9rem 1.1rem", marginTop: 12 }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: "#712B13", marginBottom: 6 }}>Why "Guest House" dominates mismatches</div>
            <div style={{ fontSize: 13, color: "#993C1D", lineHeight: 1.6 }}>
              770 NZL records carry the Guest House code (500-5100-0057). The PDS definition is: <em>"An establishment that provides lodging to paying guests and may offer meals."</em>
              Many POIs with this code — engineering firms, day spas, coaching businesses, electricians — have names that are semantically incompatible with this definition. The model detects this and flags them. These likely received "Guest House" as a default fallback during data ingestion.
            </div>
          </div>
        </div>
      )}

      {/* CITIES TAB */}
      {tab === "cities" && (
        <div>
          <div style={{ fontSize: 13, color: "#5F5E5A", marginBottom: 12 }}>
            Validation results by city — Auckland has the highest absolute mismatch count
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={STATS.by_city} margin={{ left: 10, right: 10, top: 4, bottom: 40 }}>
              <XAxis dataKey="city" tick={{ fontSize: 10 }} angle={-25} textAnchor="end" interval={0} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="confirmed" name="Confirmed" fill="#1D9E75" radius={[3,3,0,0]} stackId="a" />
              <Bar dataKey="review" name="Review" fill="#BA7517" radius={[0,0,0,0]} stackId="a" />
              <Bar dataKey="mismatch" name="Mismatch" fill="#D85A30" radius={[3,3,0,0]} stackId="a" />
            </BarChart>
          </ResponsiveContainer>
          <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px,1fr))", gap: 8 }}>
            {STATS.by_city.map(c => (
              <div key={c.city} style={{ background: "#F1EFE8", borderRadius: 10, padding: ".7rem .9rem" }}>
                <div style={{ fontSize: 12, fontWeight: 500, marginBottom: 4 }}>{c.city.replace(" City","")}</div>
                <div style={{ fontSize: 12, color: "#5F5E5A" }}>
                  <span style={{ color: "#1D9E75" }}>✓ {c.confirmed}</span> confirmed &nbsp;·&nbsp;
                  <span style={{ color: "#D85A30" }}>✗ {c.mismatch}</span> mismatch
                </div>
                <div style={{ marginTop: 5, height: 5, background: "#D3D1C7", borderRadius: 3, overflow: "hidden" }}>
                  <div style={{ width: `${c.confirmed/(c.confirmed+c.mismatch+c.review)*100}%`, height: "100%", background: "#1D9E75" }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BEST INPUTS TAB */}
      {tab === "inputs" && (
        <div>
          <div style={{ fontSize: 13, color: "#5F5E5A", marginBottom: 14, lineHeight: 1.6 }}>
            Based on your actual NZL dataset fill rates and signal analysis — ranked by how much each field improves classification accuracy.
          </div>
          {[
            { rank: 1, field: "poi name", fill: "99.8%", bar: 99, why: "Primary signal. Always present. Even vague names like 'FK' carry script and length hints.", tier: "Must use", tc: "#085041", tb: "#E1F5EE" },
            { rank: 2, field: "assigned category_name", fill: "100%", bar: 100, why: "Validating it is the whole task. The model detects semantic tension between name and category. 'Dave the Project Engineer' + 'Guest House' scores 0.54 — flagged.", tier: "Must use", tc: "#085041", tb: "#E1F5EE" },
            { rank: 3, field: "admin3 (city)", fill: "100%", bar: 100, why: "Queenstown clusters tourist/lodge categories. Auckland City clusters business services. Adds strong regional prior.", tier: "Must use", tc: "#085041", tb: "#E1F5EE" },
            { rank: 4, field: "admin4 (district)", fill: "100%", bar: 100, why: "Finer zone than city. 'Auckland Central' vs 'Mount Eden' shifts category probabilities significantly.", tier: "Must use", tc: "#085041", tb: "#E1F5EE" },
            { rank: 5, field: "admin5 (suburb)", fill: "99.7%", bar: 99, why: "Near-complete. Suburb names often reveal zone type: 'Queenstown' = tourism, 'Penrose' = industrial.", tier: "Use when present", tc: "#0C447C", tb: "#E6F1FB" },
            { rank: 6, field: "unparsed_address", fill: "70.2%", bar: 70, why: "Strong signal when available. 'Unit 3, 12 Industrial Ave' → manufacturing/trade. 'Level 18, tower' → business service. Missing 30% is ok — model degrades gracefully.", tier: "Use when present", tc: "#0C447C", tb: "#E6F1FB" },
            { rank: 7, field: "lat / lon (derived features)", fill: "100%", bar: 100, why: "Geo density + neighbour category mix. 'Kiwi Life Coaching' surrounded by business service POIs → not a Guest House.", tier: "Add in v2", tc: "#633806", tb: "#FAEEDA" },
            { rank: 8, field: "categories[] (all codes)", fill: "100%", bar: 100, why: "Some POIs have multiple category codes. If secondary code = Business Service, overrides suspicious Guest House primary.", tier: "Add in v2", tc: "#633806", tb: "#FAEEDA" },
          ].map(({ rank, field, fill, bar, why, tier, tc, tb }) => (
            <div key={rank} style={{ display: "flex", gap: 12, marginBottom: 10, background: "#F1EFE8", borderRadius: 10, padding: ".8rem 1rem" }}>
              <div style={{ width: 26, height: 26, borderRadius: "50%", background: "#D3D1C7", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 500, flexShrink: 0, color: "#444441" }}>{rank}</div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                  <span style={{ fontSize: 13, fontWeight: 500, fontFamily: "monospace" }}>{field}</span>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <span style={{ fontSize: 11, color: "#888780" }}>{fill} filled</span>
                    <span style={{ padding: "2px 8px", borderRadius: 20, fontSize: 11, fontWeight: 500, background: tb, color: tc }}>{tier}</span>
                  </div>
                </div>
                <div style={{ height: 4, background: "#D3D1C7", borderRadius: 2, marginBottom: 6, overflow: "hidden" }}>
                  <div style={{ width: `${bar}%`, height: "100%", background: rank <= 4 ? "#1D9E75" : rank <= 6 ? "#3B8BD4" : "#BA7517", borderRadius: 2 }} />
                </div>
                <div style={{ fontSize: 12, color: "#5F5E5A", lineHeight: 1.5 }}>{why}</div>
              </div>
            </div>
          ))}
          <div style={{ background: "#E1F5EE", border: "0.5px solid #9FE1CB", borderRadius: 10, padding: ".85rem 1rem", marginTop: 4 }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: "#085041", marginBottom: 5 }}>Recommended embedding input template</div>
            <code style={{ fontSize: 12, color: "#0F6E56", display: "block", lineHeight: 1.7, background: "#c8ede0", padding: "8px 12px", borderRadius: 7 }}>
              {"POI: {name} | Assigned: {category_name} | City: {admin3} | District: {admin4} | Suburb: {admin5} | Address: {unparsed_address if available}"}
            </code>
          </div>
        </div>
      )}
    </div>
  );
}
