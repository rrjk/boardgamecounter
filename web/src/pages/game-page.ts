import { LitElement, css, html, nothing } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { getGame, recordPlay } from '../api/client';
import logoUrl from '../assets/logo.png';
import { sharedStyles } from '../styles/shared';

/** Every state the page can be in. */
type View =
  | 'loading'
  | 'ready'
  | 'counting'
  | 'counted'
  | 'already'
  | 'notOwned'
  | 'invalid'
  | 'loadError'
  | 'playError';

/** Status text per state. `ready` and `counting` only need the button. */
const MESSAGES: Partial<Record<View, string>> = {
  loading: 'Loading game…',
  counted: 'Play counted. You can close this page.',
  already: 'Already counted in the last 5 minutes. You can close this page.',
  notOwned: 'The club no longer owns this game, so plays aren’t counted.',
  invalid: 'This link doesn’t work. Scan the QR code on the game box again.',
  loadError: 'Couldn’t reach the server. Check your connection and try again.',
  playError: 'The play may not have been counted. Please try again.',
};

/**
 * The page behind a game's QR code: shows the game and counts a play.
 * Reads `game` and `key` from the address.
 *
 * @element game-page
 */
@customElement('game-page')
export class GamePage extends LitElement {
  // Changing a @state() property redraws the page.
  @state() private view: View = 'loading';
  @state() private name = '';

  // Values from the QR link; empty strings lead to the "invalid link" state.
  private readonly params = new URLSearchParams(location.search);
  private readonly game = this.params.get('game') ?? '';
  private readonly key = this.params.get('key') ?? '';

  /** Phone-first layout: game in the middle, button at the bottom. */
  static styles = [
    sharedStyles,
    css`
      main {
        box-sizing: border-box;
        min-height: 100vh;
        min-height: 100dvh; /* excludes the phone's browser bars */
        max-width: 30rem;
        margin: 0 auto;
        padding: 1.5rem 1.5rem calc(1.5rem + env(safe-area-inset-bottom));
        display: flex;
        flex-direction: column;
        text-align: center;
      }
      .game {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
      }
      img {
        width: 9rem;
        height: 9rem;
      }
      h1 {
        font-size: 2.25rem;
        line-height: 1.15;
        overflow-wrap: anywhere;
      }
      p {
        font-size: 1.15rem;
        line-height: 1.5;
      }
      .done {
        color: var(--blue-strong);
        font-weight: 700;
      }
      button {
        width: 100%;
        min-height: 5rem;
        border: 0;
        border-radius: 1rem;
        background: var(--blue-strong);
        color: #fff;
        font: inherit;
        font-size: 1.5rem;
        font-weight: 700;
        touch-action: manipulation;
      }
      button:disabled {
        opacity: 0.6;
      }
      button:focus-visible {
        outline: 4px solid var(--ink);
        outline-offset: 3px;
      }
    `,
  ];

  /** Lit lifecycle hook: starts loading when the element is added to the page. */
  connectedCallback() {
    super.connectedCallback();
    void this.load();
  }

  /**
   * Fetches the game and moves to the matching state. Also used to retry.
   *
   * @returns Resolves when the state has been updated.
   */
  private async load() {
    this.view = 'loading';
    const result = await getGame(this.game, this.key);
    if (result.kind === 'ok') {
      this.name = result.game.name;
      document.title = `${this.name}: count a play`;
      this.view = result.game.owned ? 'ready' : 'notOwned';
    } else {
      this.view = result.kind === 'invalid' ? 'invalid' : 'loadError';
    }
  }

  /**
   * Records a play. The button is replaced by a disabled one meanwhile, which
   * prevents double taps.
   *
   * @returns Resolves when the state has been updated.
   */
  private async count() {
    this.view = 'counting';
    const outcome = await recordPlay(Number(this.game), this.key);
    this.view = outcome === 'error' ? 'playError' : outcome;
  }

  /**
   * @returns The button for the current state, or `nothing` if there is no
   *   action to take.
   */
  private renderButton() {
    switch (this.view) {
      case 'ready':
        return html`<button @click=${this.count}>Count a play</button>`;
      case 'counting':
        return html`<button disabled>Counting…</button>`;
      case 'loadError':
        return html`<button @click=${this.load}>Try again</button>`;
      case 'playError':
        return html`<button @click=${this.count}>Try again</button>`;
      default:
        return nothing;
    }
  }

  /**
   * Lit lifecycle hook: draws the page from the current state.
   *
   * @returns The page template.
   */
  render() {
    // role="status" below makes screen readers announce text changes.
    const done = this.view === 'counted' || this.view === 'already';
    return html`
      <main>
        <div class="game">
          <img src=${logoUrl} alt="The Silicon Meeples" />
          ${this.name ? html`<h1>${this.name}</h1>` : nothing}
          <p role="status" class=${done ? 'done' : ''}>
            ${MESSAGES[this.view] ?? ''}
          </p>
        </div>
        ${this.renderButton()}
      </main>
    `;
  }
}
