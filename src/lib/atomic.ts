/** Read-only access to the public Atomic Red Team index (documentation only — nothing is executed). */
const BASE = "https://raw.githubusercontent.com/redcanaryco/atomic-red-team/master/atomics";

export interface AtomicTest {
  number: number;
  name: string;
  executor: string;
}

export interface Technique {
  id: string;
  name: string;
  tactics: string[];
  tests: AtomicTest[];
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.length > 1) rows.push(row);
      row = [];
    } else field += c;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

export async function fetchCatalog(): Promise<Technique[]> {
  const res = await fetch(`${BASE}/Indexes/Indexes-CSV/index.csv`);
  if (!res.ok) throw new Error(`Atomic Red Team index returned ${res.status}`);
  const rows = parseCsv(await res.text()).slice(1);
  const map = new Map<string, Technique>();
  for (const r of rows) {
    const [tactic = "", id = "", name = "", num = "", testName = "", , executor = ""] = r;
    if (!id) continue;
    let t = map.get(id);
    if (!t) {
      t = { id, name, tactics: [], tests: [] };
      map.set(id, t);
    }
    if (tactic && !t.tactics.includes(tactic)) t.tactics.push(tactic);
    const n = Number(num);
    if (!t.tests.some((x) => x.number === n)) t.tests.push({ number: n, name: testName, executor });
  }
  return [...map.values()].sort((a, b) => a.id.localeCompare(b.id));
}

/** Pulls the ATT&CK description paragraph from the technique's public doc page. */
export async function fetchDescription(id: string): Promise<string> {
  const res = await fetch(`${BASE}/${id}/${id}.md`);
  if (!res.ok) throw new Error(`Description unavailable (${res.status})`);
  const md = await res.text();
  const start = md.indexOf("## Description from ATT&CK");
  const end = md.indexOf("[Source]", start);
  if (start < 0) return "No description published for this technique.";
  return md
    .slice(start + "## Description from ATT&CK".length, end > 0 ? end : undefined)
    .split("\n")
    .map((l) => l.replace(/^>\s?/, ""))
    .join("\n")
    .replace(/\(Citation:[^)]*\)/g, "")
    .replace(/<\/?code>/g, "`")
    .trim();
}

/**
 * Blue Team rules that exist today (traffic_monitor.py): port_scan, syn_flood, risky_port.
 * Only techniques that genuinely map to one of them are listed; everything else is "no rule".
 */
export function expectedBlueTeamSignal(techniqueId: string): string | null {
  if (techniqueId === "T1046") return "port_scan — Network Service Discovery is port scanning.";
  if (techniqueId.startsWith("T1498")) return "syn_flood — network denial-of-service floods.";
  return null;
}

export function isPrivateLabAddress(value: string): boolean {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(value.trim());
  if (!m) return false;
  const [a, b, c, d] = m.slice(1).map(Number) as [number, number, number, number];
  if ([a, b, c, d].some((n) => n > 255)) return false;
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}
