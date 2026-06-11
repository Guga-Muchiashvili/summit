// ============================================================
// services/calendar.ts — in-app scheduled events (DB) + Google overlay + auto-push
// ============================================================
import { config, googleActive } from '../config.js';
import { mondayOf, dateKey } from '../periods.js';
import type { DB, CalEvent, Category, ScheduledEvent } from '../types.js';

const SCOPES = ['https://www.googleapis.com/auth/calendar.events', 'openid', 'email'].join(' ');

export function calendarStatus(db: DB) {
  return {
    connected: db.calendarConn.mode === 'google' ? !!db.calendarConn.tokens : false,
    mode: db.calendarConn.mode,
    email: db.calendarConn.email ?? null,
    googleAvailable: googleActive(),
  };
}

export function authUrl(): string | null {
  if (!googleActive()) return null;
  const params = new URLSearchParams({
    client_id: config.google.clientId,
    redirect_uri: config.google.redirectUri,
    response_type: 'code', scope: SCOPES, access_type: 'offline', prompt: 'consent',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function handleCallback(db: DB, code: string): Promise<void> {
  const body = new URLSearchParams({
    code, client_id: config.google.clientId, client_secret: config.google.clientSecret,
    redirect_uri: config.google.redirectUri, grant_type: 'authorization_code',
  });
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body,
  });
  if (!res.ok) throw new Error(`token exchange ${res.status}`);
  const data: any = await res.json();
  db.calendarConn.tokens = {
    access_token: data.access_token, refresh_token: data.refresh_token,
    expiry: Date.now() + (data.expires_in ?? 3600) * 1000,
  };
  db.calendarConn.mode = 'google';
  db.calendarConn.connected = true;
  try {
    const ui = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { authorization: `Bearer ${data.access_token}` } });
    if (ui.ok) { const u: any = await ui.json(); db.calendarConn.email = u.email; }
  } catch { /* ignore */ }
}

export function disconnect(db: DB): void {
  db.calendarConn = { connected: true, mode: 'demo', email: undefined, tokens: null };
}

async function ensureToken(db: DB): Promise<string | null> {
  const t = db.calendarConn.tokens;
  if (!t) return null;
  if (Date.now() < t.expiry - 60000) return t.access_token;
  if (!t.refresh_token) return t.access_token;
  const body = new URLSearchParams({
    client_id: config.google.clientId, client_secret: config.google.clientSecret,
    refresh_token: t.refresh_token, grant_type: 'refresh_token',
  });
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body,
  });
  if (!res.ok) return t.access_token;
  const data: any = await res.json();
  t.access_token = data.access_token;
  t.expiry = Date.now() + (data.expires_in ?? 3600) * 1000;
  return t.access_token;
}

function guessCat(summary: string): Category {
  const s = summary.toLowerCase();
  if (/(run|გარბენ|ვარჯიშ|სირბ|gym|დარბაზ|ცურვ|იოგა)/.test(s)) return 'physical';
  if (/(ლექცია|lecture|სწავლ|study|გაკვეთ)/.test(s)) return 'study';
  if (/(კითხვ|read|წიგნ)/.test(s)) return 'reading';
  if (/(სამუშაო|work|meeting|შეხვედრ|project)/.test(s)) return 'work';
  return 'work';
}

/** This week's events as CalEvent[] (in-app DB events + Google overlay). */
export async function listEvents(db: DB, baseDate = new Date()): Promise<CalEvent[]> {
  const monday = mondayOf(baseDate);
  const sunday = new Date(monday); sunday.setDate(monday.getDate() + 7);
  const mondayKey = dateKey(monday);

  // in-app events for this week
  const out: CalEvent[] = [];
  const pushedIds = new Set<string>();
  for (const e of db.events) {
    const d = new Date(e.date + 'T00:00:00');
    if (d < monday || d >= sunday) continue;
    const day = Math.floor((d.getTime() - new Date(mondayKey + 'T00:00:00').getTime()) / 86400000);
    if (day < 0 || day > 6) continue;
    out.push({ id: e.id, day, start: e.start, dur: e.dur, title: e.title, cat: e.cat, done: false, source: 'app' });
    if (e.googleEventId) pushedIds.add(e.googleEventId);
  }

  // Google overlay
  if (db.calendarConn.mode === 'google' && db.calendarConn.tokens) {
    const token = await ensureToken(db);
    if (token) {
      const url = new URL('https://www.googleapis.com/calendar/v3/calendars/primary/events');
      url.searchParams.set('timeMin', monday.toISOString());
      url.searchParams.set('timeMax', sunday.toISOString());
      url.searchParams.set('singleEvents', 'true');
      url.searchParams.set('orderBy', 'startTime');
      url.searchParams.set('maxResults', '100');
      const res = await fetch(url.toString(), { headers: { authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data: any = await res.json();
        for (const ev of data.items ?? []) {
          if (!ev.start?.dateTime) continue;
          if (pushedIds.has(ev.id)) continue; // already shown as app event
          const start = new Date(ev.start.dateTime);
          const end = new Date(ev.end?.dateTime ?? ev.start.dateTime);
          const day = Math.floor((start.getTime() - monday.getTime()) / 86400000);
          if (day < 0 || day > 6) continue;
          out.push({
            id: ev.id, day, start: start.getHours() + start.getMinutes() / 60,
            dur: Math.max(0.25, (end.getTime() - start.getTime()) / 3600000),
            title: ev.summary ?? '(უსათაურო)', cat: guessCat(ev.summary ?? ''), done: false, source: 'google',
          });
        }
      }
    }
  }
  return out;
}

/** Create one Google event from a scheduled block. Returns event id or null. */
async function createGoogleEvent(token: string, e: ScheduledEvent): Promise<string | null> {
  const start = new Date(e.date + 'T00:00:00');
  start.setHours(Math.floor(e.start), Math.round((e.start % 1) * 60), 0, 0);
  const end = new Date(start.getTime() + e.dur * 3600000);
  const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ summary: e.title, start: { dateTime: start.toISOString() }, end: { dateTime: end.toISOString() } }),
  });
  if (!res.ok) return null;
  const data: any = await res.json();
  return data.id ?? null;
}

/** Delete an event from Google Calendar (best-effort). */
export async function deleteGoogleEvent(db: DB, googleEventId: string): Promise<void> {
  if (db.calendarConn.mode !== 'google' || !db.calendarConn.tokens) return;
  const token = await ensureToken(db);
  if (!token) return;
  try {
    await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(googleEventId)}`, {
      method: 'DELETE', headers: { authorization: `Bearer ${token}` },
    });
  } catch { /* ignore */ }
}

/** Auto-push not-yet-synced future events to Google. Mutates db (googleEventId). */
export async function syncEventsToGoogle(db: DB): Promise<number> {
  if (db.calendarConn.mode !== 'google' || !db.calendarConn.tokens) return 0;
  const token = await ensureToken(db);
  if (!token) return 0;
  const today = dateKey();
  let pushed = 0;
  for (const e of db.events) {
    if (e.googleEventId) continue;
    if (e.date < today) continue;
    const id = await createGoogleEvent(token, e);
    if (id) { e.googleEventId = id; pushed++; }
  }
  return pushed;
}
