export function calcExperience(doj?: string): string {
  if (!doj) return '0.00';
  try {
    const d = new Date(doj);
    const today = new Date();
    let years = today.getFullYear() - d.getFullYear();
    let months = today.getMonth() - d.getMonth();
    if (months < 0) { years -= 1; months += 12; }
    return `${years}.${String(months).padStart(2, '0')}`;
  } catch { return '0.00'; }
}

export function addExp(e1?: string, e2?: string): string {
  const parse = (e?: string) => {
    if (!e || e === 'none') return 0;
    const parts = String(e).split('.');
    const y = parseInt(parts[0] || '0');
    const m = parseInt(parts[1] || '0');
    return y * 12 + m;
  };
  const total = parse(e1) + parse(e2);
  return `${Math.floor(total / 12)}.${String(total % 12).padStart(2, '0')}`;
}

export function fmtDate(d?: string): string {
  if (!d) return '';
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const m = String(d).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[3]}/${months[parseInt(m[2])-1]}/${m[1]}`;
  return d;
}

export function snapToMonday(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  const dow = d.getDay();
  d.setDate(d.getDate() + (dow === 0 ? -6 : 1 - dow));
  const dd = String(d.getDate()).padStart(2, '0');
  const mon = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()];
  const yy = String(d.getFullYear()).slice(-2);
  return `${dd}-${mon}-${yy}`;
}

export function weekStrToDate(w: string): string {
  const mo: Record<string,string> = {Jan:'01',Feb:'02',Mar:'03',Apr:'04',May:'05',Jun:'06',Jul:'07',Aug:'08',Sep:'09',Oct:'10',Nov:'11',Dec:'12'};
  const [dd, mon, yy] = w.split('-');
  return `20${yy}-${mo[mon]}-${dd}`;
}

export function diffDays(d1?: string, d2?: string): number | null {
  if (!d1 || !d2) return null;
  const a = new Date(d1), b = new Date(d2);
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

export function generateWeeks(start: Date, end: Date): string[] {
  const out: string[] = [];
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  let d = new Date(start);
  while (d <= end) {
    const dd = String(d.getDate()).padStart(2,'0');
    const mon = months[d.getMonth()];
    const yy = String(d.getFullYear()).slice(-2);
    out.push(`${dd}-${mon}-${yy}`);
    d.setDate(d.getDate() + 7);
  }
  return out;
}

export const WEEKS: string[] = generateWeeks(new Date(2019,11,16), new Date(2040,11,31));

export function weekIndex(w: string): number {
  return WEEKS.indexOf(w);
}
