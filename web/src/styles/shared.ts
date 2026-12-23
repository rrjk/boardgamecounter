import { css } from 'lit';

/** Colours (from the club logo) and base styles, shared by all pages. */
export const sharedStyles = css`
  :host {
    --blue: #1b7abd;
    --blue-strong: #0070c0;
    --ink: #10324a;
    display: block;
    color: var(--ink);
    font-family: system-ui, sans-serif;
  }
`;
