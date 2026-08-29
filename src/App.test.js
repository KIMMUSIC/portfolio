import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from './App';

function mockCardFetch(svg = '<svg>kimmusic1 card</svg>') {
  jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: true,
    text: async () => svg,
  });
}

describe('portfolio', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    act(() => {
      window.history.pushState('', document.title, '/');
      window.dispatchEvent(new Event('hashchange'));
    });
  });

  test('keeps the existing About / Skills / Projects / Archiving page as the default', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: '이동규' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'About' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Skills' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Projects' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Archiving' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Chess Stats Card' })).toBeInTheDocument();
  });

  test('exposes Open lab on the Chess Stats card without hiding GitHub or Demo', () => {
    render(<App />);

    const card = screen.getByRole('heading', { name: 'Chess Stats Card' }).closest('.project-card');
    expect(within(card).getByRole('link', { name: /open lab/i })).toHaveAttribute('href', '#/labs/chess-stats');
    expect(within(card).getByRole('link', { name: /github/i })).toHaveAttribute('href', 'https://github.com/KIMMUSIC/chess-stats');
    expect(within(card).getByRole('link', { name: /^demo$/i })).toHaveAttribute('href', 'https://chess-stats-mu.vercel.app');
  });

  test('opens the reusable Chess Stats panel from the project card', async () => {
    mockCardFetch();
    render(<App />);

    fireEvent.click(screen.getByRole('link', { name: /open lab/i }));
    if (window.location.hash !== '#/labs/chess-stats') {
      window.location.hash = '#/labs/chess-stats';
    }

    expect(await screen.findByRole('button', { name: /back to portfolio/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Chess Stats Card' })).toBeInTheDocument();
    expect(screen.getByLabelText('Chess.com username')).toHaveValue('kimmusic1');
    expect(screen.getByRole('button', { name: 'Generate' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Dracula' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Blitz' })).toBeInTheDocument();
    expect(screen.getByText(/Live API URL/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /chess-stats-mu\.vercel\.app\/api\?username=kimmusic1/ }))
      .toBeInTheDocument();
    expect(screen.getByText('Situation')).toBeInTheDocument();
    expect(screen.getByText('Decision')).toBeInTheDocument();
    expect(screen.getByText('Outcome')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'About' })).not.toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole('img', { name: /chess.com stats card for kimmusic1/i })).toBeInTheDocument();
    });
  });

  test('updates the constructed API URL when the theme changes', async () => {
    mockCardFetch();
    window.location.hash = '#/labs/chess-stats';
    render(<App />);

    await screen.findByLabelText('Chess.com username');
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalled();
    });
    fireEvent.click(screen.getByRole('radio', { name: 'Nord' }));

    expect(screen.getByRole('link', { name: /theme=nord/ })).toBeInTheDocument();
  });

  test('shows an honest invalid-username state without fetching a malformed handle', async () => {
    mockCardFetch();
    window.location.hash = '#/labs/chess-stats';
    render(<App />);

    const input = await screen.findByLabelText('Chess.com username');
    fireEvent.change(input, { target: { value: 'ab' } });
    fireEvent.click(screen.getByRole('button', { name: 'Generate' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/Username must be 3/);
    const calledUrls = global.fetch.mock.calls.map((call) => call[0]);
    expect(calledUrls.some((url) => String(url).includes('username=ab'))).toBe(false);
  });

  test('returns to the portfolio from the lab', async () => {
    mockCardFetch();
    window.location.hash = '#/labs/chess-stats';
    render(<App />);

    fireEvent.click(await screen.findByRole('button', { name: /back to portfolio/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Projects' })).toBeInTheDocument();
    });
  });
});
