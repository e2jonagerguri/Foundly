import { Platform } from 'react-native';

/**
 * Computers: one keyboard focus ring for everything you can Tab to (links, chips, tabs, map buttons),
 * in the brand colour instead of the browser's black outline. Mouse clicks don't show it.
 */
if (Platform.OS === 'web' && typeof document !== 'undefined' && !document.getElementById('foundly-focus')) {
  const style = document.createElement('style');
  style.id = 'foundly-focus';
  style.textContent = `
    [tabindex]:focus { outline: none; }
    [tabindex]:focus-visible, a:focus-visible, button:focus-visible {
      outline: 2px solid #28706A;
      outline-offset: 2px;
    }
    input:focus-visible, textarea:focus-visible { outline: none; }
    ::selection { background: rgba(40, 112, 106, 0.2); }
    /* slimmer scrollbars on Windows */
    * { scrollbar-width: thin; scrollbar-color: rgba(43, 47, 54, 0.25) transparent; }
  `;
  document.head.appendChild(style);
}
