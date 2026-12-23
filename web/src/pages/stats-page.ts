import { LitElement, css, html, nothing } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { getStats } from '../api/client';
import type { Period, PeriodRef, Stats } from '../api/types';
import logoUrl from '../assets/logo.png';
import { sharedStyles } from '../styles/shared';

/** localStorage key under which the member code is remembered. */
const CODE_KEY = 'memberCode';

const PERIODS: [Period, string][] = [
  ['week', 'Week'],
  ['month', 'Month'],
  ['year', 'Year'],
  ['all', 'All time'],
];

/**
 * Reads or writes the remembered member code. Storage can be blocked by the
 * browser, in which case the code simply is not remembered.
 *
 * @param value - New code, "" to forget it, or omit to only read.
 * @returns The remembered code, or "".
 */
function rememberedCode(value?: string): string {
  try {
    if (value !== undefined) localStorage.setItem(CODE_KEY, value);
    return localStorage.getItem(CODE_KEY) ?? '';
  } catch {
    return value ?? '';
  }
}

/**
 * Formats an ISO date such as "2026-12-21" as "21 Dec 2026".
 *
 * @param iso - Date as yyyy-mm-dd.
 * @returns The readable date.
 */
function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Members-only overview of plays per owned game in a week, month, year or
 * all time.
 *
 * @element stats-page
 */
@customElement('stats-page')
export class StatsPage extends LitElement {
  @state() private code = rememberedCode();
  @state() private period: Period = 'week';
  @state() private stats?: Stats;
  @state() private message = '';
  @state() private sortByName = false;

  /** Number of the latest request, so that late, older replies are ignored. */
  private request = 0;

  static styles = [
    sharedStyles,
    css`
      main {
        max-width: 48rem;
        margin: 0 auto;
        padding: 1.5rem;
      }
      header,
      nav,
      form {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.75rem;
        margin-bottom: 1rem;
      }
      header img {
        width: 3.5rem;
      }
      button,
      input {
        font: inherit;
        padding: 0.5rem 1rem;
        border: 2px solid var(--blue);
        border-radius: 0.5rem;
      }
      button {
        background: #fff;
        color: var(--ink);
        cursor: pointer;
      }
      button[aria-pressed='true'] {
        background: var(--blue-strong);
        color: #fff;
      }
      button:disabled {
        opacity: 0.4;
        cursor: default;
      }
      table {
        width: 100%;
        border-collapse: collapse;
      }
      th,
      td {
        text-align: left;
        padding: 0.5rem;
        border-bottom: 1px solid #d5e4f0;
      }
      th button {
        border: 0;
        padding: 0;
        font-weight: 700;
      }
      .count {
        width: 3rem;
        text-align: right;
        font-variant-numeric: tabular-nums;
      }
      .bar {
        width: 40%;
      }
      .bar div {
        height: 1rem;
        background: var(--blue);
      }
    `,
  ];

  /** Lit lifecycle hook: loads the current week if a code is remembered. */
  connectedCallback() {
    super.connectedCallback();
    if (this.code) void this.load();
  }

  /**
   * Fetches the statistics for the selected kind of period.
   *
   * @param ref - Which period; omit for the current one.
   * @returns Resolves when the state has been updated.
   */
  private async load(ref?: PeriodRef) {
    const request = ++this.request;
    this.message = 'Loading…';
    const result = await getStats(this.code, this.period, ref);
    if (request !== this.request) return;
    if (result.kind === 'ok') {
      this.stats = result.stats;
      this.message = '';
      rememberedCode(this.code);
    } else if (result.kind === 'denied') {
      // Forget the code, which brings back the code form.
      this.code = rememberedCode('');
      this.stats = undefined;
      this.message = 'That code is not correct.';
    } else {
      this.stats = undefined;
      this.message = 'Couldn’t load the statistics. Please try again.';
    }
  }

  /**
   * Handles the code form.
   *
   * @param event - The form's submit event.
   */
  private submitCode(event: SubmitEvent) {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    this.code = String(new FormData(form).get('code')).trim();
    if (this.code) void this.load();
  }

  /**
   * Switches to the current period of another kind.
   *
   * @param period - Kind of period.
   */
  private choose(period: Period) {
    this.period = period;
    this.stats = undefined;
    void this.load();
  }

  /** @returns The arrows and title of the shown period. */
  private renderPeriod({
    period,
    year,
    number,
    from,
    to,
    previous,
    next,
  }: Stats) {
    if (!from || !to) return nothing;
    const title =
      period === 'week'
        ? `Week ${number}, ${year}`
        : period === 'month'
          ? new Date(from).toLocaleDateString('en-GB', {
              month: 'long',
              year: 'numeric',
              timeZone: 'UTC',
            })
          : `${year}`;
    return html`
      <nav>
        <button
          aria-label="Previous period"
          @click=${() => this.load(previous)}
        >
          ‹
        </button>
        <button
          aria-label="Next period"
          ?disabled=${!next}
          @click=${() => next && this.load(next)}
        >
          ›
        </button>
        <strong>${title}</strong> ${formatDate(from)} to ${formatDate(to)}
      </nav>
    `;
  }

  /** @returns The sortable table of games with a bar per row. */
  private renderTable({ games }: Stats) {
    const rows = [...games].sort((a, b) =>
      this.sortByName
        ? a.name.localeCompare(b.name)
        : b.plays - a.plays || a.name.localeCompare(b.name),
    );
    const max = Math.max(1, ...games.map(g => g.plays));
    const total = games.reduce((sum, g) => sum + g.plays, 0);
    return html`
      <table>
        <thead>
          <tr>
            <th aria-sort=${this.sortByName ? 'ascending' : 'none'}>
              <button @click=${() => (this.sortByName = true)}>Game</button>
            </th>
            <th
              class="count"
              aria-sort=${this.sortByName ? 'none' : 'descending'}
            >
              <button @click=${() => (this.sortByName = false)}>Plays</button>
            </th>
            <th class="bar"></th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(
            g => html`
              <tr>
                <td>${g.name}</td>
                <td class="count">${g.plays}</td>
                <td class="bar">
                  <div style="width: ${(100 * g.plays) / max}%"></div>
                </td>
              </tr>
            `,
          )}
        </tbody>
      </table>
      <p>Total plays: ${total}</p>
    `;
  }

  /**
   * Lit lifecycle hook: shows the code form, or the statistics.
   *
   * @returns The page template.
   */
  render() {
    return html`
      <main>
        <header>
          <img src=${logoUrl} alt="The Silicon Meeples" />
          <h1>Play statistics</h1>
        </header>
        ${
          this.code
            ? html`<nav>
                ${PERIODS.map(
                  ([value, label]) =>
                    html`<button
                      aria-pressed=${this.period === value}
                      @click=${() => this.choose(value)}
                    >
                      ${label}
                    </button>`,
                )}
              </nav>`
            : html`<form @submit=${this.submitCode}>
                <label for="code">Member code</label>
                <input id="code" name="code" type="password" required />
                <button>Show statistics</button>
              </form>`
        }
        <p role="status">${this.message}</p>
        ${
          this.stats
            ? [this.renderPeriod(this.stats), this.renderTable(this.stats)]
            : nothing
        }
      </main>
    `;
  }
}
