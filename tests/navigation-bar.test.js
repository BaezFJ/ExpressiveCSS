// CSS-only Navigation bar. Assert the compiled sheet emits both layouts
// and that the app bar selectors skip this class.

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../dist/css/expressive.css', import.meta.url), 'utf8');

describe('Navigation bar', () => {
  test('emits .navigation-bar and the horizontal variant', () => {
    assert.match(css, /\.navigation-bar\s*\{/);
    assert.match(css, /\.navigation-bar\.horizontal\s*\{/);
  });

  test('selected destinations use a secondary-container pill', () => {
    assert.match(
      css,
      /--md-comp-nav-bar-active-indicator-color:\s*var\(--md-sys-color-secondary-container\)/
    );
    assert.match(css, /\.navigation-bar\s*>\s*:is\(a,\s*button\)\.active/);
  });

  test('the current label is secondary and bold, as on the flexible bar', () => {
    assert.match(css, /--md-comp-nav-bar-active-label-color:\s*var\(--md-sys-color-secondary\)/);
    assert.match(
      css,
      /\.navigation-bar > :is\(a, button\)\.active, \.navigation-bar > :is\(a, button\)\[aria-current\] \{\s*color: var\(--md-comp-nav-bar-active-label-color\);\s*font-weight: var\(--md-sys-typescale-emphasized-label-medium-font-weight\);/
    );
    // Horizontal: the label inside the pill is secondary, the icon on-secondary-container.
    assert.match(
      css,
      /\.navigation-bar\.horizontal > :is\(a, button\)\.active, \.navigation-bar\.horizontal > :is\(a, button\)\[aria-current\] \{\s*color: var\(--md-comp-nav-bar-active-label-color\);\s*\}\s*\.navigation-bar\.horizontal > :is\(a, button\)\.active > [^{]+\{\s*color: var\(--md-comp-nav-bar-active-color\);/
    );
  });

  test('horizontal items put 4dp between icon and label', () => {
    assert.match(css, /\.navigation-bar\.horizontal > :is\(a, button\) \{[^}]*gap: 4px;/);
  });

  test('the top app bar does not claim nav.navigation-bar', () => {
    // The bar host is now :is(nav:not(...), .bar) - a bar with no destinations
    // is a .bar div rather than an empty <nav> landmark. What must not change
    // is that neither selector reaches nav.navigation-bar or nav.tabs.
    assert.match(css, /header:has\(>\s*:is\(nav:not\(\.tabs,\s*\.navigation-bar,\s*\.navigation-rail\),\s*\.bar\)\)/);
    assert.match(css, /:is\(nav:not\(\.tabs,\s*\.navigation-bar,\s*\.navigation-rail\),\s*\.bar\)/);
    // .bar must never escape its compound and become a top-level selector.
    assert.doesNotMatch(css, /^\.bar\s*[,{]/m);
  });

});
