import { LitElement, css, html } from 'lit';
import { customElement } from 'lit/decorators.js';
import logoUrl from '../assets/logo.png';
import { sharedStyles } from '../styles/shared';

/** Placeholder page to prove the setup works; the real page is step 4. */
@customElement('game-page')
export class GamePage extends LitElement {
  static styles = [
    sharedStyles,
    css`
      main {
        padding: 2rem 1.5rem;
        text-align: center;
      }
      img {
        width: 8rem;
        height: 8rem;
      }
    `,
  ];

  render() {
    return html`
      <main>
        <img src=${logoUrl} alt="The Silicon Meeples" />
        <h1>Setup works</h1>
      </main>
    `;
  }
}
