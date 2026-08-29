import {
  CHESS_STATS_API_BASE,
  buildChessStatsUrl,
  fetchChessStatsCard,
  isChessStatsLabHash,
  parseChessCardSvg,
  validateChessUsername,
} from './chessStatsApi';

describe('validateChessUsername', () => {
  test('accepts the default Chess.com handle', () => {
    expect(validateChessUsername('kimmusic1')).toEqual({
      valid: true,
      username: 'kimmusic1',
    });
  });

  test('rejects empty and malformed names without calling the API', () => {
    expect(validateChessUsername('')).toEqual({
      valid: false,
      error: 'Username is required.',
    });
    expect(validateChessUsername('ab').valid).toBe(false);
    expect(validateChessUsername('not a name').valid).toBe(false);
  });
});

describe('buildChessStatsUrl', () => {
  test('builds a live API URL with theme, game types, and display flags', () => {
    const url = buildChessStatsUrl({
      username: 'kimmusic1',
      theme: 'dracula',
      gameTypes: ['blitz', 'bullet'],
      showAvatar: true,
      showOnline: true,
      showBestRating: true,
      showWinRate: true,
    });

    expect(url.startsWith(`${CHESS_STATS_API_BASE}?`)).toBe(true);
    expect(url).toContain('username=kimmusic1');
    expect(url).toContain('theme=dracula');
    expect(url).toContain('game_type=blitz%2Cbullet');
    expect(url).toContain('show_avatar=true');
    expect(url).toContain('show_online=true');
    expect(url).toContain('show=best_rating%2Cwin_rate');
  });

  test('omits the show param when extended stats are off', () => {
    const url = buildChessStatsUrl({
      username: 'hikaru',
      showAvatar: false,
      showOnline: false,
      showBestRating: false,
      showWinRate: false,
    });

    expect(url).toContain('show_avatar=false');
    expect(url).not.toContain('show=');
  });
});

describe('parseChessCardSvg', () => {
  test('detects a successful card', () => {
    expect(parseChessCardSvg('<svg width="350" height="195"></svg>')).toEqual({ ok: true });
  });

  test('detects user-not-found and invalid-username error cards', () => {
    expect(parseChessCardSvg('<svg><text class="title">User Not Found</text><text class="message">User &quot;zzz&quot; not found on Chess.com</text></svg>'))
      .toEqual({
        ok: false,
        type: 'not_found',
        message: 'User "zzz" not found on Chess.com',
      });

    expect(parseChessCardSvg('<svg><text class="title">Invalid Username</text><text class="message">Username must be 3-25 characters</text></svg>'))
      .toEqual({
        ok: false,
        type: 'invalid',
        message: 'Username must be 3-25 characters',
      });
  });
});

describe('isChessStatsLabHash', () => {
  test('matches the dedicated lab hash', () => {
    expect(isChessStatsLabHash('#/labs/chess-stats')).toBe(true);
    expect(isChessStatsLabHash('#/labs/chess-stats?x=1')).toBe(true);
    expect(isChessStatsLabHash('')).toBe(false);
    expect(isChessStatsLabHash('#projects')).toBe(false);
  });
});

describe('fetchChessStatsCard', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('returns parsed SVG from the public API', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      text: async () => '<svg>card</svg>',
    });

    const result = await fetchChessStatsCard('https://chess-stats-mu.vercel.app/api?username=kimmusic1');
    expect(result).toEqual({ svgText: '<svg>card</svg>', ok: true });
  });

  test('surfaces network failures honestly', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(fetchChessStatsCard('https://chess-stats-mu.vercel.app/api?username=kimmusic1'))
      .rejects
      .toThrow('Could not reach chess-stats-mu.vercel.app');
  });
});
