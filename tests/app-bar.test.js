// M3 Expressive app bar. CSS only. The small bar is already 64dp / title-large.
// Expressive replaces the deprecated medium (headline-small, 112) and large
// (headline-medium, 152) bars with medium-flexible and large-flexible:
// shorter large bar, larger titles, optional subtitle, wrap not truncate.
// Token numbers are md.comp.app-bar.* from Material Web v29.0.16.

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRules, sheet } from './css.js';

const css = sheet();
const rules = parseRules(css);

function hasTypescale(body, role) {
  return body.includes(`var(--md-sys-typescale-${role}-font-size)`);
}

test('plain app bar form inputs consume the complete body-large role', () => {
  const input = rules.find(r => r.selector === 'header:has(> :is(nav:not(.tabs, .navigation-bar, .navigation-rail), .bar)) > :is(nav:not(.tabs, .navigation-bar, .navigation-rail), .bar) > form input');
  assert.ok(input, 'missing plain form input rule');
  for (const property of ['font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing']) {
    const token = property === 'font-family' ? 'font-family-name' : property;
    assert.ok(input.body.includes(`${property}: var(--md-sys-typescale-body-large-${token})`), property);
  }
});

test('top app bars are pinned without a fixed class', () => {
  const pinned = rules.find((r) =>
    r.selector === 'header:has(> :is(nav:not(.tabs, .navigation-bar, .navigation-rail), .bar))' &&
    /position:\s*sticky/.test(r.body),
  );
  assert.ok(pinned, 'top app bars are not pinned by default');
  assert.match(pinned.body, /top:\s*0/);
  assert.match(pinned.body, /z-index:\s*var\(--expressive-z-app-bar\)/);
  assert.doesNotMatch(pinned.body, /animation/, 'the scroll fill must not run outside @supports');
  // Firefox drops animation-timeline and would run a 0s animation that holds
  // the scrolled keyframe at rest, so the whole animation sits behind @supports.
  assert.match(
    css,
    /@supports \(animation-timeline: scroll\(\)\)\s*\{\s*header:has\(> :is\(nav:not\(\.tabs, \.navigation-bar, \.navigation-rail\), \.bar\)\)\s*\{[^}]*animation: top-app-bar-scroll linear both;[^}]*animation-timeline:\s*var\(--_app-bar-timeline, scroll\(root\)\)/,
  );
  assert.doesNotMatch(css, /header\.fixed/);
});

describe('App bar M3 Expressive types', () => {
  test('medium flexible is 112dp with a headline-medium title', () => {
    const height = rules.find(
      (r) => r.selector.includes('header.medium') && /min-height:\s*7rem/.test(r.body),
    );
    assert.ok(height, 'medium bar is not 112dp');

    const title = rules.find(
      (r) => r.selector.includes('header.medium') && hasTypescale(r.body, 'headline-medium'),
    );
    assert.ok(title, 'medium title is not headline-medium');
    assert.ok(
      !title.body.includes('headline-small-font-size'),
      'medium still uses the deprecated headline-small title',
    );
  });

  test('large flexible is 120dp with a display-small title', () => {
    const height = rules.find(
      (r) => r.selector.includes('header.large') && /min-height:\s*7\.5rem/.test(r.body),
    );
    assert.ok(height, 'large bar is not 120dp');
    assert.match(
      height.body,
      /padding-bottom:\s*20px/,
      'large bar padding-bottom is not 20dp (8+48+44+20=120)',
    );
    const withoutSubtitle = rules.filter(
      (r) =>
        r.selector.includes('header.large') &&
        /min-height:\s*9\.5rem/.test(r.body) &&
        !r.selector.includes('hgroup'),
    );
    assert.deepEqual(withoutSubtitle, [], 'large still uses 152dp without a subtitle');

    const title = rules.find(
      (r) => r.selector.includes('header.large') && hasTypescale(r.body, 'display-small'),
    );
    assert.ok(title, 'large title is not display-small');
  });

  test('a subtitle is the paragraph inside hgroup, not a class', () => {
    const subtitle = rules.find(
      (r) => /hgroup\s*>\s*p/.test(r.selector) && r.selector.includes('header'),
    );
    assert.ok(subtitle, 'no header hgroup > p subtitle rule');
    assert.doesNotMatch(css, /header[^{]*\.subtitle/);
  });

  test('small subtitle uses label-medium', () => {
    const rule = rules.find(
      (r) =>
        /header:has/.test(r.selector) &&
        /hgroup\s*>\s*p/.test(r.selector) &&
        hasTypescale(r.body, 'label-medium'),
    );
    assert.ok(rule, 'small subtitle is not label-medium');
  });

  test('medium with subtitle is 136dp and the subtitle is label-large', () => {
    const height = rules.find(
      (r) =>
        r.selector.includes('header.medium') &&
        r.selector.includes('hgroup') &&
        /min-height:\s*8\.5rem/.test(r.body),
    );
    assert.ok(height, 'medium + subtitle is not 136dp');

    const subtitle = rules.find(
      (r) =>
        r.selector.includes('header.medium') &&
        /hgroup\s*>\s*p/.test(r.selector) &&
        hasTypescale(r.body, 'label-large'),
    );
    assert.ok(subtitle, 'medium subtitle is not label-large');
  });

  test('large with subtitle is 152dp and the subtitle is title-medium', () => {
    const height = rules.find(
      (r) =>
        r.selector.includes('header.large') &&
        r.selector.includes('hgroup') &&
        /min-height:\s*9\.5rem/.test(r.body),
    );
    assert.ok(height, 'large + subtitle is not 152dp');
    assert.match(
      height.body,
      /padding-bottom:\s*28px/,
      'large subtitle padding-bottom is not 28dp (8+48+44+24+28=152)',
    );

    const subtitle = rules.find(
      (r) =>
        r.selector.includes('header.large') &&
        /hgroup\s*>\s*p/.test(r.selector) &&
        hasTypescale(r.body, 'title-medium'),
    );
    assert.ok(subtitle, 'large subtitle is not title-medium');
  });

  test('medium and large titles wrap to two lines instead of truncating', () => {
    const titles = rules.filter(
      (r) =>
        (/header\.medium/.test(r.selector) || /header\.large/.test(r.selector)) &&
        /line-clamp:\s*2|-webkit-line-clamp:\s*2/.test(r.body),
    );
    assert.ok(titles.length >= 1, 'medium/large titles do not clamp to two lines');
    for (const rule of titles) {
      assert.doesNotMatch(rule.body, /text-overflow:\s*ellipsis/);
    }
  });

  test('hgroup children do not add a second 12px inset', () => {
    const inner = rules.filter(
      (r) =>
        (/header\.medium/.test(r.selector) || /header\.large/.test(r.selector)) &&
        /hgroup\s*>/.test(r.selector) &&
        !/\.collapsed/.test(r.selector),
    );
    assert.ok(inner.length >= 1, 'no hgroup child rules');
    for (const rule of inner) {
      assert.doesNotMatch(rule.body, /padding:\s*0 12px/);
    }
    assert.ok(
      rules.some(
        (r) =>
          (/header\.medium/.test(r.selector) || /header\.large/.test(r.selector)) &&
          /hgroup/.test(r.selector) &&
          !/hgroup\s*>/.test(r.selector) &&
          /padding:\s*0 12px/.test(r.body),
      ),
      'title slot lost the 12px inset',
    );
  });

  test('center-aligned works on small, medium, and large bars', () => {
    assert.ok(
      rules.some((r) => /header\.center:not/.test(r.selector)),
      'small center rule missing',
    );
    assert.ok(
      rules.some((r) => /header\.center\.medium/.test(r.selector) || /header\.center\.large/.test(r.selector)),
      'center is not available on medium/large',
    );
  });
});

describe('Search app bar', () => {
  test('a search-bar in the header is the type, not a class on the header', () => {
    const slot = rules.find(
      (r) =>
        /header/.test(r.selector) &&
        /search-bar/.test(r.selector) &&
        /flex:\s*1/.test(r.body),
    );
    assert.ok(slot, 'search-bar inside the header is not the title slot');
    assert.doesNotMatch(css, /header\.search[\s,{]/);
  });

  test('search app bar input text is centered', () => {
    const input = rules.find(
      (r) =>
        /header/.test(r.selector) &&
        /search-bar/.test(r.selector) &&
        /input/.test(r.selector) &&
        /text-align:\s*center/.test(r.body),
    );
    assert.ok(input, 'search app bar input is not centered');
  });
});

describe('Collapsed flexible app bar', () => {
  test('medium and large .collapsed is the small 64dp row', () => {
    const collapsed = rules.filter(
      (r) =>
        /\.collapsed/.test(r.selector) &&
        (/header\.medium/.test(r.selector) || /header\.large/.test(r.selector)),
    );
    assert.ok(
      collapsed.some((r) => /min-height:\s*4rem/.test(r.body)),
      'collapsed flexible bar is not 64dp',
    );
    assert.ok(
      collapsed.some((r) => /flex-wrap:\s*nowrap/.test(r.body)),
      'collapsed flexible bar still wraps onto two rows',
    );
  });

  test('collapsed title is title-large and single-line', () => {
    const title = rules.find(
      (r) =>
        /\.collapsed/.test(r.selector) &&
        /header\.(?:medium|large)/.test(r.selector) &&
        hasTypescale(r.body, 'title-large'),
    );
    assert.ok(title, 'collapsed title is not title-large');
  });
});

test('a search bar shows the focus ring its input clears', () => {
  // Focus no longer opens a full-screen view, so the bar holds focus and
  // needs a ring of its own outside forced colors too.
  // The forced-colors rule for the same selector draws Highlight instead.
  const ringed = rules.filter((r) => r.selector === ':is(.search-bar):not(.search-view *):has(input:focus-visible)')
    .some((r) => /outline:\s*var\(--md-sys-state-focus-indicator-thickness\) solid var\(--md-sys-color-secondary\)/.test(r.body));
  assert.ok(ringed, 'the focused bar takes the shared focus ring');
});

test('a plain app bar form shows the focus ring its input clears', () => {
  const form = 'header:has(> :is(nav:not(.tabs, .navigation-bar, .navigation-rail), .bar)) > :is(nav:not(.tabs, .navigation-bar, .navigation-rail), .bar) > form:has(input:focus-visible)';
  const ringed = rules.some((r) => r.selector === form && /outline:\s*var\(--md-sys-state-focus-indicator-thickness\) solid var\(--md-sys-color-secondary\)/.test(r.body));
  assert.ok(ringed, 'the form around the focused input takes the shared focus ring');
});

test('destinations that do not fit move to their own row instead of squeezing the title', () => {
  const bar = 'header:has(> :is(nav:not(.tabs, .navigation-bar, .navigation-rail), .bar)) > :is(nav:not(.tabs, .navigation-bar, .navigation-rail), .bar):has(> :is(menu, ul))';
  assert.ok(rules.some((r) => r.selector === bar && /flex-wrap:\s*wrap/.test(r.body)), 'the bar wraps');
  // On one row both stretch to the bar, so these sizes only show on two.
  assert.ok(rules.some((r) => r.selector.startsWith(`${bar} > :is(menu, ul)`) && /min-height:\s*3rem/.test(r.body)),
    'a wrapped row of destinations keeps a 48dp target');
});

describe('App bar Material gaps', () => {
  const bar = ':is(nav:not(.tabs, .navigation-bar, .navigation-rail), .bar)';
  const find = (selector, pattern) => rules.find((r) => r.selector === selector && (!pattern || pattern.test(r.body)));

  test('the search sits on surface-container and steps up to surface-container-highest on scroll', () => {
    const search = find(`header:has(> ${bar}) > ${bar} > .search-bar`, /--md-comp-search-bar-container-color/);
    assert.ok(search, 'missing search container color');
    assert.match(search.body, /--md-comp-top-app-bar-search-scrolled-container-color\)\s*calc\(100% \* var\(--md-comp-top-app-bar-scroll\)\)/);
    const tokens = find(`header:has(> ${bar})`, /--md-comp-top-app-bar-search-container-color/);
    assert.match(tokens.body, /--md-comp-top-app-bar-search-container-color:\s*var\(--md-sys-color-surface-container\)/);
    assert.match(tokens.body, /--md-comp-top-app-bar-search-scrolled-container-color:\s*var\(--md-sys-color-surface-container-highest\)/);
    // The progress is not inherited, so the search runs the scroll animation itself.
    assert.match(css, /@supports \(animation-timeline: scroll\(\)\)\s*\{\s*header:has\(> :is\([^)]*\), \.bar\)\) > :is\([^)]*\), \.bar\) > \.search-bar\s*\{[^}]*animation: top-app-bar-scroll/);
  });

  test('the search fills the space up to 312dp, then half of it', () => {
    const search = find(`header:has(> ${bar}) > ${bar} > .search-bar`, /flex:/);
    assert.match(search.body, /flex:\s*1 1 19\.5rem/);
    const spacers = find(`header:has(> ${bar}) > ${bar}:has(> .search-bar)::before, header:has(> ${bar}) > ${bar}:has(> .search-bar)::after`);
    assert.ok(spacers, 'missing search spacers');
    assert.match(spacers.body, /flex:\s*0\.5 1000 9\.75rem/);
    assert.match(spacers.body, /order:\s*1/);
    assert.ok(find(`header:has(> ${bar}) > ${bar} > .search-bar ~ *`, /order:\s*2/), 'trailing elements do not follow the spacers');
  });

  test('a transparent bar never fills and gives its icon actions a tonal container on scroll', () => {
    const header = find(`header.transparent:has(> ${bar})`);
    assert.match(header.body, /--md-comp-top-app-bar-container-color:\s*transparent/);
    assert.match(header.body, /--md-comp-top-app-bar-scrolled-container-color:\s*transparent/);
    assert.match(header.body, /transparent-action-container-color:\s*var\(--md-sys-color-secondary-container\)/);
    const action = rules.find((r) => r.selector.startsWith(`header.transparent:has(> ${bar}) > ${bar} > :is(a, button)`) && /--_container/.test(r.body) && !r.selector.includes(':hover'));
    assert.ok(action, 'missing transparent action rule');
    // Without scroll timelines the container stays on, so actions never vanish over content.
    assert.match(action.body, /--md-comp-top-app-bar-scroll:\s*1/);
    const hover = rules.find((r) => r.selector.startsWith(`header.transparent:has(> ${bar}) > ${bar} > :is(a, button)`) && r.selector.endsWith(':hover'));
    assert.match(hover.body, /var\(--_container\)/, 'hover drops the container');
  });

  test('a bar that hides on scroll moves off screen unless focus is inside it', () => {
    const hidden = find(`header.hide-on-scroll.scrolled-off:not(:focus-within):has(> ${bar})`);
    assert.ok(hidden, 'missing hidden state');
    assert.match(hidden.body, /translate:\s*0 -100%/);
    assert.match(find(`header.hide-on-scroll:has(> ${bar})`, /transition/).body, /transition:\s*translate/);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*\{\s*header\.hide-on-scroll:has\([^{]*\{\s*transition: none/);
  });

  test('images keep their aspect, sit above the headline in flexible bars and leave when collapsed', () => {
    const image = rules.find((r) => r.selectors.includes(`header:has(> ${bar}) > ${bar} > img`) && /block-size/.test(r.body));
    assert.match(image.body, /block-size:\s*var\(--md-comp-top-app-bar-image-height\)/);
    assert.match(image.body, /object-fit:\s*contain/);
    assert.ok(image.selectors.includes(`header:has(> ${bar}) > ${bar} > :is(h1, h2, h3, h4, h5, h6) > img`), 'an image cannot stand in for the headline');
    const flexible = rules.find((r) => r.selectors.includes(`header.medium:has(> ${bar}) > ${bar} > img`) && /order:\s*1/.test(r.body));
    assert.ok(flexible, 'the image is not on its own row in a flexible bar');
    assert.match(flexible.body, /flex:\s*0 0 calc\(100% \+ 1px\)/);
    assert.ok(rules.find((r) => r.selectors.includes(`header.medium.collapsed:has(> ${bar}) > ${bar} > img`) && /display:\s*none/.test(r.body)));
  });
});
