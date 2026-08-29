export const CHESS_STATS_API_BASE = 'https://chess-stats-mu.vercel.app/api';
export const CHESS_STATS_LAB_HASH = '#/labs/chess-stats';
export const DEFAULT_CHESS_USERNAME = 'kimmusic1';
export const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,25}$/;

export const GAME_TYPES = [
  { id: 'rapid', label: 'Rapid' },
  { id: 'blitz', label: 'Blitz' },
  { id: 'bullet', label: 'Bullet' },
  { id: 'daily', label: 'Daily' },
];

export const THEMES = [
  { id: 'default', label: 'Default', bg: '#ffffff', accent: '#769656', text: '#333333' },
  { id: 'dark', label: 'Dark', bg: '#0d1117', accent: '#7aa874', text: '#c9d1d9' },
  { id: 'chess_green', label: 'Chess Green', bg: '#769656', accent: '#ffffff', text: '#ffffff' },
  { id: 'chess_dark', label: 'Chess Dark', bg: '#312e2b', accent: '#769656', text: '#b3b3b3' },
  { id: 'radical', label: 'Radical', bg: '#141321', accent: '#f8d847', text: '#fe428e' },
  { id: 'dracula', label: 'Dracula', bg: '#282a36', accent: '#50fa7b', text: '#ff79c6' },
  { id: 'tokyonight', label: 'Tokyo Night', bg: '#1a1b27', accent: '#7aa2f7', text: '#70a5fd' },
  { id: 'nord', label: 'Nord', bg: '#2e3440', accent: '#88c0d0', text: '#eceff4' },
];

const ERROR_MARKERS = [
  { needle: 'User Not Found', type: 'not_found' },
  { needle: 'Invalid Username', type: 'invalid' },
  { needle: 'Rate Limited', type: 'rate_limited' },
  { needle: 'API Error', type: 'api' },
];

export function isChessStatsLabHash(hash) {
  if (!hash) return false;
  const normalized = hash.split('?')[0];
  return normalized === CHESS_STATS_LAB_HASH || normalized === '#labs/chess-stats';
}

export function validateChessUsername(username) {
  const trimmed = (username || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Username is required.' };
  }
  if (!USERNAME_PATTERN.test(trimmed)) {
    return {
      valid: false,
      error: 'Username must be 3–25 characters and use only letters, numbers, and underscores.',
    };
  }
  return { valid: true, username: trimmed };
}

function decodeXmlEntities(value) {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

export function parseChessCardSvg(svgText) {
  if (!svgText || !svgText.includes('<svg')) {
    return { ok: false, type: 'api', message: 'The API did not return an SVG card.' };
  }

  const marker = ERROR_MARKERS.find(({ needle }) => svgText.includes(needle));
  if (!marker) {
    return { ok: true };
  }

  const messageMatch = svgText.match(/class="message">\s*([^<]+)/);
  const message = messageMatch
    ? decodeXmlEntities(messageMatch[1].trim())
    : marker.needle;

  return { ok: false, type: marker.type, message };
}

export function buildChessStatsUrl({
  username,
  theme = 'dark',
  gameTypes = ['rapid', 'blitz', 'bullet'],
  showAvatar = true,
  showOnline = false,
  showBestRating = false,
  showWinRate = false,
} = {}) {
  const params = new URLSearchParams();
  params.set('username', username || '');
  params.set('theme', theme);

  if (Array.isArray(gameTypes) && gameTypes.length > 0) {
    params.set('game_type', gameTypes.join(','));
  }

  params.set('show_avatar', showAvatar ? 'true' : 'false');
  params.set('show_online', showOnline ? 'true' : 'false');

  const show = [];
  if (showBestRating) show.push('best_rating');
  if (showWinRate) show.push('win_rate');
  if (show.length > 0) {
    params.set('show', show.join(','));
  }

  return `${CHESS_STATS_API_BASE}?${params.toString()}`;
}

export async function fetchChessStatsCard(url, { signal } = {}) {
  let response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (error && error.name === 'AbortError') {
      throw error;
    }
    throw new Error('Could not reach chess-stats-mu.vercel.app. Check the network and try again.');
  }

  if (!response.ok) {
    throw new Error(`The Chess Stats API returned HTTP ${response.status}.`);
  }

  const svgText = await response.text();
  const parsed = parseChessCardSvg(svgText);
  return { svgText, ...parsed };
}
