import { isSupabaseConfigured, supabase } from './supabase.js';

const PLAYER_NAME_KEY = 'kachi_impact_player_name';
const CLIENT_ID_KEY = 'kachi_impact_client_id';
const TABLE = 'impact_leaderboard_runs';

export function isLeaderboardEnabled() {
  return isSupabaseConfigured && Boolean(supabase);
}

export function sanitizePlayerName(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 20);
}

export function getSavedPlayerName() {
  try {
    return sanitizePlayerName(localStorage.getItem(PLAYER_NAME_KEY) || '');
  } catch {
    return '';
  }
}

export function savePlayerName(raw) {
  const clean = sanitizePlayerName(raw);
  try {
    if (clean) localStorage.setItem(PLAYER_NAME_KEY, clean);
    else localStorage.removeItem(PLAYER_NAME_KEY);
  } catch {
    // Ignore storage errors
  }
  return clean;
}

export function getClientId() {
  try {
    let existing = localStorage.getItem(CLIENT_ID_KEY);
    if (existing && existing.length <= 64) return existing;
    existing =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `ki_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(CLIENT_ID_KEY, existing);
    return existing;
  } catch {
    return null;
  }
}

export async function fetchTopScores(limit = 10) {
  if (!isLeaderboardEnabled()) {
    return { rows: [], error: 'Leaderboard is not configured.' };
  }

  const { data, error } = await supabase
    .from(TABLE)
    .select('id, player_name, score, stage, kills, parts, client_id, created_at')
    .order('score', { ascending: false })
    .order('created_at', { ascending: true })
    .limit(limit);

  if (error) {
    return { rows: [], error: error.message || 'Could not load leaderboard.' };
  }
  return { rows: data || [], error: null };
}

export async function fetchRecentRuns(limit = 10) {
  if (!isLeaderboardEnabled()) {
    return { rows: [], error: 'Leaderboard is not configured.' };
  }
  const clientId = getClientId();
  if (!clientId) return { rows: [], error: null };

  const { data, error } = await supabase
    .from(TABLE)
    .select('id, player_name, score, stage, kills, parts, client_id, created_at')
    .eq('client_id', clientId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    return { rows: [], error: error.message || 'Could not load sortie history.' };
  }
  return { rows: data || [], error: null };
}

export async function submitSortieScore({ playerName, score, stage, kills, parts }) {
  if (!isLeaderboardEnabled()) {
    return { entry: null, rank: null, error: 'Leaderboard is not configured.' };
  }

  const cleanName = sanitizePlayerName(playerName);
  if (!cleanName) {
    return { entry: null, rank: null, error: 'Enter a pilot callsign first.' };
  }

  const safeScore = Math.max(0, Math.min(100000000, Math.floor(Number(score) || 0)));
  const safeStage = Math.max(1, Math.min(999, Math.floor(Number(stage) || 1)));
  const safeKills = Math.max(0, Math.min(1000000, Math.floor(Number(kills) || 0)));
  const safeParts = Math.max(0, Math.min(100000, Math.floor(Number(parts) || 0)));

  if (safeScore <= 0) {
    return { entry: null, rank: null, error: 'Score must be greater than 0 to post.' };
  }

  savePlayerName(cleanName);
  const clientId = getClientId();

  const { data, error } = await supabase
    .from(TABLE)
    .insert({
      player_name: cleanName,
      score: safeScore,
      stage: safeStage,
      kills: safeKills,
      parts: safeParts,
      client_id: clientId
    })
    .select('id, player_name, score, stage, kills, parts, client_id, created_at')
    .single();

  if (error) {
    return { entry: null, rank: null, error: error.message || 'Could not save sortie.' };
  }

  let rank = null;
  try {
    const { count: higherCount } = await supabase
      .from(TABLE)
      .select('id', { count: 'exact', head: true })
      .gt('score', safeScore);

    const { count: earlierTieCount } = await supabase
      .from(TABLE)
      .select('id', { count: 'exact', head: true })
      .eq('score', safeScore)
      .lt('id', data.id);

    if (typeof higherCount === 'number') {
      rank = higherCount + (typeof earlierTieCount === 'number' ? earlierTieCount : 0) + 1;
    }
  } catch {
    // Non-fatal
  }

  return { entry: data, rank, error: null };
}
