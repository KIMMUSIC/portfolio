import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_CHESS_USERNAME,
  GAME_TYPES,
  THEMES,
  buildChessStatsUrl,
  fetchChessStatsCard,
  validateChessUsername,
} from './chessStatsApi';
import './ChessStatsPanel.css';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function LabIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 3h6" />
      <path d="M10 3v6.2L5.2 18.4A2 2 0 0 0 6.9 21h10.2a2 2 0 0 0 1.7-2.6L14 9.2V3" />
      <path d="M8.5 14h7" />
    </svg>
  );
}

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function errorTitle(type) {
  switch (type) {
    case 'invalid':
      return 'Invalid username';
    case 'not_found':
      return 'Username not found';
    case 'rate_limited':
      return 'Rate limited';
    default:
      return 'API error';
  }
}

/**
 * Reusable Chess Stats interactive panel.
 * Mount from the portfolio lab route now, or from a future desk/chess-piece click.
 */
export default function ChessStatsPanel({
  onClose,
  defaultUsername = DEFAULT_CHESS_USERNAME,
  variant = 'page',
}) {
  const headingId = useId();
  const closeRef = useRef(null);
  const objectUrlRef = useRef(null);
  const requestIdRef = useRef(0);

  const [usernameInput, setUsernameInput] = useState(defaultUsername);
  const [appliedUsername, setAppliedUsername] = useState(defaultUsername);
  const [theme, setTheme] = useState('dark');
  const [gameTypes, setGameTypes] = useState(['rapid', 'blitz', 'bullet']);
  const [showAvatar, setShowAvatar] = useState(true);
  const [showOnline, setShowOnline] = useState(true);
  const [showBestRating, setShowBestRating] = useState(true);
  const [showWinRate, setShowWinRate] = useState(true);
  const [status, setStatus] = useState({ kind: 'idle' });
  const [cardUrl, setCardUrl] = useState('');
  const [drawKey, setDrawKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(prefersReducedMotion);

  const apiUrl = useMemo(
    () =>
      buildChessStatsUrl({
        username: appliedUsername,
        theme,
        gameTypes,
        showAvatar,
        showOnline,
        showBestRating,
        showWinRate,
      }),
    [appliedUsername, theme, gameTypes, showAvatar, showOnline, showBestRating, showWinRate]
  );

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduceMotion(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!onClose) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  const loadCard = useCallback(async (url) => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setStatus({ kind: 'loading' });
    setCardUrl('');

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    try {
      const result = await fetchChessStatsCard(url);
      if (requestId !== requestIdRef.current) return;

      const blob = new Blob([result.svgText], { type: 'image/svg+xml' });
      const objectUrl = URL.createObjectURL(blob);
      objectUrlRef.current = objectUrl;
      setCardUrl(objectUrl);
      setDrawKey((key) => key + 1);

      if (!result.ok) {
        setStatus({
          kind: 'error',
          type: result.type,
          message: result.message,
        });
        return;
      }

      setStatus({ kind: 'ready' });
    } catch (error) {
      if (error && error.name === 'AbortError') return;
      if (requestId !== requestIdRef.current) return;
      setStatus({
        kind: 'error',
        type: 'network',
        message: error.message || 'Could not load the Chess Stats card.',
      });
    }
  }, []);

  useEffect(() => {
    const check = validateChessUsername(appliedUsername);
    if (!check.valid) {
      requestIdRef.current += 1;
      setStatus({ kind: 'error', type: 'invalid', message: check.error });
      setCardUrl('');
      return undefined;
    }
    loadCard(apiUrl);
    return undefined;
  }, [apiUrl, appliedUsername, loadCard]);

  const applyUsername = (event) => {
    event.preventDefault();
    const check = validateChessUsername(usernameInput);
    if (!check.valid) {
      requestIdRef.current += 1;
      setAppliedUsername(usernameInput.trim());
      setStatus({ kind: 'error', type: 'invalid', message: check.error });
      setCardUrl('');
      return;
    }
    setAppliedUsername(check.username);
    setUsernameInput(check.username);
  };

  const toggleGameType = (id) => {
    setGameTypes((current) => {
      if (current.includes(id)) {
        if (current.length === 1) return current;
        return current.filter((type) => type !== id);
      }
      return [...GAME_TYPES.map((type) => type.id).filter((type) => current.includes(type) || type === id)];
    });
  };

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(apiUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const drawing = status.kind === 'ready' && !reduceMotion;

  return (
    <div className={`chess-lab chess-lab--${variant}`} role="dialog" aria-modal="true" aria-labelledby={headingId}>
      <header className="chess-lab-bar">
        <div className="chess-lab-bar-inner">
          {onClose ? (
            <button type="button" className="chess-lab-back" onClick={onClose} ref={closeRef}>
              <BackIcon />
              Back to portfolio
            </button>
          ) : (
            <span className="chess-lab-back chess-lab-back--static" ref={closeRef} tabIndex={-1}>
              <LabIcon />
              Chess Stats
            </span>
          )}
          <div className="chess-lab-brand">
            <LabIcon />
            <span>Interactive lab</span>
          </div>
        </div>
      </header>

      <div className="chess-lab-body">
        <div className="chess-lab-intro">
          <p className="chess-lab-kicker">Featured project</p>
          <h1 id={headingId} className="chess-lab-title">Chess Stats Card</h1>
          <p className="chess-lab-lead">
            Watch a live SVG card get generated from a Chess.com username. This panel talks only to the public
            Chess Stats API — no unofficial scraping from the portfolio.
          </p>
        </div>

        <ol className="chess-lab-pipeline" aria-label="How the card is generated">
          <li>
            <span className="chess-lab-step-index">1</span>
            <strong>Chess.com profile</strong>
            <span>Public ratings and avatar</span>
          </li>
          <li>
            <span className="chess-lab-step-index">2</span>
            <strong>Vercel serverless</strong>
            <span>chess-stats-mu.vercel.app</span>
          </li>
          <li>
            <span className="chess-lab-step-index">3</span>
            <strong>SVG card</strong>
            <span>Rendered for GitHub README</span>
          </li>
        </ol>

        <div className="chess-lab-story">
          <div>
            <h2>Situation</h2>
            <p>A GitHub README cannot query Chess.com by itself, so ratings usually become a stale screenshot.</p>
          </div>
          <div>
            <h2>Decision</h2>
            <p>A Vercel function reads the public Chess.com profile and draws an SVG with themes, game types, and display flags.</p>
          </div>
          <div>
            <h2>Outcome</h2>
            <p>Drop the constructed image URL into a README. Cached cards stay current without the portfolio touching Chess.com.</p>
          </div>
        </div>

        <div className="chess-lab-workspace">
          <form className="chess-lab-controls" onSubmit={applyUsername}>
            <fieldset className="chess-lab-fieldset">
              <legend>Username</legend>
              <label className="chess-lab-field-label" htmlFor="chess-username">
                Chess.com username
              </label>
              <div className="chess-lab-username-row">
                <input
                  id="chess-username"
                  name="username"
                  type="text"
                  autoComplete="off"
                  spellCheck="false"
                  value={usernameInput}
                  onChange={(event) => setUsernameInput(event.target.value)}
                  placeholder="kimmusic1"
                />
                <button type="submit" className="chess-lab-generate">
                  Generate
                </button>
              </div>
            </fieldset>

            <fieldset className="chess-lab-fieldset">
              <legend>Theme</legend>
              <div className="chess-lab-themes" role="radiogroup" aria-label="Card theme">
                {THEMES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={theme === item.id}
                    className={`chess-lab-theme${theme === item.id ? ' is-active' : ''}`}
                    onClick={() => setTheme(item.id)}
                    style={{ '--theme-bg': item.bg, '--theme-accent': item.accent, '--theme-text': item.text }}
                  >
                    <span className="chess-lab-theme-swatch" />
                    {item.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="chess-lab-fieldset">
              <legend>Game type</legend>
              <div className="chess-lab-chips">
                {GAME_TYPES.map((item) => {
                  const active = gameTypes.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      className={`chess-lab-chip${active ? ' is-active' : ''}`}
                      onClick={() => toggleGameType(item.id)}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="chess-lab-fieldset">
              <legend>Display</legend>
              <div className="chess-lab-toggles">
                <label>
                  <input type="checkbox" checked={showAvatar} onChange={(event) => setShowAvatar(event.target.checked)} />
                  Avatar
                </label>
                <label>
                  <input type="checkbox" checked={showOnline} onChange={(event) => setShowOnline(event.target.checked)} />
                  Online status
                </label>
                <label>
                  <input type="checkbox" checked={showWinRate} onChange={(event) => setShowWinRate(event.target.checked)} />
                  Win rate
                </label>
                <label>
                  <input type="checkbox" checked={showBestRating} onChange={(event) => setShowBestRating(event.target.checked)} />
                  Best rating
                </label>
              </div>
            </fieldset>
          </form>

          <div className="chess-lab-stage-wrap">
            <div
              className={`chess-lab-stage${status.kind === 'loading' ? ' is-loading' : ''}${drawing ? ' is-drawing' : ''}${reduceMotion ? ' is-static' : ''}`}
              aria-busy={status.kind === 'loading'}
            >
              {status.kind === 'loading' && (
                <div className="chess-lab-skeleton" role="status">
                  <span className="chess-lab-skeleton-board" />
                  <p>Drawing card from the live API…</p>
                </div>
              )}

              {cardUrl && (
                <div key={drawKey} className="chess-lab-card-frame">
                  <img src={cardUrl} alt={`Chess.com stats card for ${appliedUsername}`} />
                </div>
              )}

              {status.kind === 'error' && !cardUrl && (
                <div className="chess-lab-empty">
                  <strong>{errorTitle(status.type)}</strong>
                  <p>{status.message}</p>
                </div>
              )}
            </div>

            {status.kind === 'error' && (
              <p className="chess-lab-error" role="alert">
                {errorTitle(status.type)}: {status.message}
              </p>
            )}

            <div className="chess-lab-url">
              <div className="chess-lab-url-label">
                Live API URL
                <button type="button" className="chess-lab-copy" onClick={copyUrl}>
                  {copied ? <CheckIcon /> : <CopyIcon />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <a href={apiUrl} target="_blank" rel="noopener noreferrer">
                {apiUrl}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export { LabIcon };
