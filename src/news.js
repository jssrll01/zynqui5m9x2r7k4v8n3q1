import { supabase } from './supabase';

const pick = (o, ks) => { for (const k of ks) { const v = o && o[k]; if (v !== undefined && v !== null && v !== '') return v; } return undefined; };
const slugify = (s) => String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const missing = (e) => e && (e.code === '42P01' || e.code === 'PGRST205' || /does not exist|could not find the table/i.test(e.message || ''));
let cache = null;

async function loadCats() {
  try {
    const { data, error } = await supabase.from('announcement_categories').select('*');
    if (error || !data) return new Map();
    return new Map(data.map((c) => { const name = c.name || c.title || 'General'; return [String(c.id), { name, slug: c.slug || slugify(name) }]; }));
  } catch { return new Map(); }
}

function norm(x, cats) {
  let pub = true;
  if (typeof x.is_published === 'boolean') pub = x.is_published;
  else if (typeof x.published === 'boolean') pub = x.published;
  else if (typeof x.status === 'string') pub = !/draft|hidden|archiv|unpublish|private/i.test(x.status);
  const date = pick(x, ['published_at', 'publish_at', 'created_at', 'date']) || null;
  const cid = pick(x, ['category_id', 'announcement_category_id', 'cat_id']);
  let cat = cid !== undefined ? cats.get(String(cid)) || null : null;
  if (!cat) { const c = pick(x, ['category', 'category_name', 'tag', 'type']); if (typeof c === 'string') cat = { name: c, slug: slugify(c) }; }
  const title = pick(x, ['title', 'headline', 'name', 'subject']) || 'Untitled';
  return {
    id: String(x.id ?? (date || '') + title),
    title,
    body: String(pick(x, ['body', 'content', 'message', 'text', 'description', 'details']) || ''),
    pinned: !!(x.pinned || x.is_pinned || x.featured),
    date, cat, pub,
  };
}

export async function fetchNews(force) {
  if (cache && !force) return cache;
  let rows = null, err = null;
  for (const t of ['announcements', 'news']) {
    const { data, error } = await supabase.from(t).select('*').limit(300);
    if (!error) { rows = data || []; err = null; break; }
    if (!err) err = error;
    if (!missing(error)) break;
  }
  if (rows === null) throw err || new Error('Could not load news');
  const cats = await loadCats();
  const now = Date.now();
  const t = (d) => (d ? Date.parse(d) || 0 : 0);
  cache = rows.map((r) => norm(r, cats))
    .filter((n) => n.pub && (!n.date || !t(n.date) || t(n.date) <= now))
    .sort((a, b) => (b.pinned - a.pinned) || (t(b.date) - t(a.date)));
  return cache;
}
