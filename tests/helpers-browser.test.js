import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';
import { compileString } from 'sass';
import { fileURLToPath } from 'node:url';
import { leaseBrowser, engines } from './browser.js';
import { pageCss } from './css.js';

// Core then extras, as a page that uses extras loads them: some pages here have no script to load extras.
const css = pageCss();
const browserTest = existsSync(chromium.executablePath()) ? test : test.skip;

browserTest('visually-hidden text is off screen but still names its link', async () => {
  const browser = await leaseBrowser(chromium);
  try {
    const page = await browser.newPage();
    // An unlayered consumer rule beats every layered declaration unless it is
    // important, which is why the utility is.
    await page.setContent(`<style>${css} .note { position: relative; padding: 8px; }</style>
      <a href="#orders-42">View<span id="hidden" class="visually-hidden note"> order 42</span></a>`);
    const hidden = await page.locator('#hidden').evaluate((el) => {
      const style = getComputedStyle(el);
      const box = el.getBoundingClientRect();
      return { width: box.width, height: box.height, position: style.position, clipPath: style.clipPath, overflow: style.overflow };
    });
    assert.deepEqual(hidden, { width: 1, height: 1, position: 'absolute', clipPath: 'inset(50%)', overflow: 'hidden' });
    assert.equal(await page.getByRole('link', { name: 'View order 42' }).count(), 1);
  } finally {
    await browser.close();
  }
});

browserTest('a plain fieldset drops its container and puts the legend at the content start', async () => {
  const browser = await leaseBrowser(chromium);
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css}</style>
      <div id="surface" style="width: 320px">
        <fieldset id="outlined"><legend>Outlined</legend><label><input type="radio" name="a">One</label></fieldset>
        <fieldset id="plain" class="plain"><legend id="legend">Delivery</legend><label id="option"><input type="radio" name="b">Daily</label></fieldset>
      </div>`);
    const geometry = await page.evaluate(() => {
      const rect = (id) => document.getElementById(id).getBoundingClientRect();
      const style = getComputedStyle(document.getElementById('plain'));
      const legend = getComputedStyle(document.getElementById('legend'));
      return {
        border: style.borderTopWidth,
        padding: style.padding,
        margin: style.margin,
        background: style.backgroundColor,
        legendPadding: legend.paddingInlineStart,
        legendMargin: legend.marginInlineStart,
        fieldsetLeft: rect('plain').left,
        legendLeft: rect('legend').left,
        optionLeft: rect('option').left,
        width: rect('plain').width,
        surfaceWidth: rect('surface').width
      };
    });
    assert.equal(geometry.border, '0px');
    assert.equal(geometry.padding, '0px');
    assert.equal(geometry.margin, '0px');
    assert.equal(geometry.background, 'rgba(0, 0, 0, 0)');
    assert.equal(geometry.legendPadding, '0px');
    assert.equal(geometry.legendMargin, '0px');
    assert.equal(geometry.legendLeft, geometry.fieldsetLeft);
    assert.equal(geometry.optionLeft, geometry.fieldsetLeft);
    assert.equal(geometry.width, geometry.surfaceWidth);
  } finally {
    await browser.close();
  }
});

async function gapFixture(page, stylesheet = css) {
  await page.setContent(`<style>${stylesheet}</style>
    <div class="gaps" style="display:grid;grid-template-columns:50px 50px"><span>A</span><span>B</span><span>C</span></div>
    <div class="gaps" style="display:flex;flex-wrap:wrap;width:160px"><span>A</span><span>B</span><span>C</span></div>`);
  return {
    classes: value => page.locator('.gaps').evaluateAll((els, value) => {
      for (const el of els) el.className = `gaps ${value}`;
    }, value),
    check: async (width, row, column) => {
      await page.setViewportSize({ width, height: 600 });
      const gaps = await page.locator('.gaps').evaluateAll(els => els.map(el => {
        const style = getComputedStyle(el);
        return [style.rowGap, style.columnGap];
      }));
      assert.deepEqual(gaps, [[`${row}px`, `${column}px`], [`${row}px`, `${column}px`]], `width ${width}`);
    },
  };
}

for (const [engine, browserType, utilityTest] of engines) {

  for (const root of [16, 32]) for (const dir of ['ltr', 'rtl']) {
    utilityTest(`axis gaps keep their native grid and flex axes (${engine}, ${dir}, ${root}px)`, async () => {
      const browser = await leaseBrowser(browserType);
      try {
        const page = await browser.newPage();
        await page.setContent(`<style>${css}
          #gaps { width: 200px; height: 200px; row-gap: 7px; column-gap: 9px; align-content: start; }
          #gaps > span { width: 50px; height: 50px; flex: none; }
        </style><div id="gaps">${'<span></span>'.repeat(6)}</div>`);
        await page.evaluate(({ root, dir }) => {
          document.documentElement.style.fontSize = `${root}px`;
          document.documentElement.dir = dir;
        }, { root, dir });
        for (const layout of ['grid', 'row', 'column']) {
          await page.locator('#gaps').evaluate((el, layout) => {
            el.style.display = layout === 'grid' ? 'grid' : 'flex';
            el.style.gridTemplateColumns = 'repeat(2, 50px)';
            el.style.gridAutoRows = '50px';
            el.style.flexDirection = layout === 'column' ? 'column' : 'row';
            el.style.flexWrap = 'wrap';
          }, layout);
          for (const [step, rem] of [0, 0.25, 0.5, 0.75, 1, 1.5, 3].entries()) {
            const value = rem * root;
            for (const [classes, row, column] of [
              [`gap-x-${step}`, 7, value], [`gap-y-${step}`, value, 9],
              [`gap-6 gap-x-${step} gap-y-2`, root / 2, value],
            ]) {
              await page.locator('#gaps').evaluate((el, classes) => { el.className = classes; }, classes);
              const actual = await page.locator('#gaps').evaluate(el => {
                const style = getComputedStyle(el);
                const boxes = [...el.children].map(child => child.getBoundingClientRect());
                const distance = key => {
                  const positions = [...new Set(boxes.map(box => box[key]))].sort((a, b) => a - b);
                  return positions[1] - positions[0] - 50;
                };
                return [parseFloat(style.rowGap), parseFloat(style.columnGap), distance('top'), distance('left')];
              });
              assert.deepEqual(actual, [row, column, row, column], `${layout} ${dir} ${root}px ${classes}`);
            }
          }
        }
      } finally {
        await browser.close();
      }
    });
  }

  utilityTest(`axis gaps honor every breakpoint boundary (${engine})`, async () => {
    const browser = await leaseBrowser(browserType);
    try {
      const { classes, check } = await gapFixture(await browser.newPage());
      for (const [prefix, width] of [['medium', 600], ['expanded', 840], ['large', 1200], ['extra-large', 1600]]) {
        for (const [step, value] of [0, 4, 8, 12, 16, 24, 48].entries()) {
          for (const [axis, row, column] of [['x', 48, value], ['y', value, 48]]) {
            await classes(`gap-6 ${prefix}:gap-${axis}-${step}`);
            await check(width - 1, 48, 48);
            await check(width, row, column);
          }
        }
      }
    } finally {
      await browser.close();
    }
  });

  utilityTest(`axis gaps honor shorthand precedence and zero resets (${engine})`, async () => {
    const browser = await leaseBrowser(browserType);
    try {
      const { classes, check } = await gapFixture(await browser.newPage());
      const cases = [
        ['gap-6 gap-x-1 gap-y-2', 8, 4], ['gap-y-2 gap-x-1 gap-6', 8, 4],
        ['gap-x-1 gap-y-2 medium:gap-6', 48, 48],
        ['gap-6 medium:gap-x-0', 48, 0], ['gap-6 medium:gap-y-0', 0, 48],
        ['gap-6 medium:gap-x-0 medium:gap-y-0', 0, 0],
        ...['medium', 'expanded', 'large', 'extra-large'].flatMap(prefix => [
          [`${prefix}:gap-6 ${prefix}:gap-x-1 ${prefix}:gap-y-2`, 8, 4],
          [`${prefix}:gap-y-2 ${prefix}:gap-x-1 ${prefix}:gap-6`, 8, 4],
        ]),
      ];
      for (const [value, row, column] of cases) {
        await classes(value);
        await check(1600, row, column);
      }
      await classes('gap-4 medium:gap-x-2 expanded:gap-y-5 large:gap-x-0 extra-large:gap-y-1');
      const transitions = [[599, 16, 16], [600, 16, 8], [839, 16, 8], [840, 24, 8], [1199, 24, 8], [1200, 24, 0], [1599, 24, 0], [1600, 4, 0]];
      for (const [width, row, column] of [...transitions, ...transitions.toReversed()]) await check(width, row, column);
    } finally {
      await browser.close();
    }
  });

  utilityTest(`axis gaps work in a spacing-only custom build (${engine})`, async () => {
    const browser = await leaseBrowser(browserType);
    try {
      const spacing = compileString('@use "custom" with ($components: (), $utilities: ("spacing"), $expressive-include-fonts: false);', {
        loadPaths: [fileURLToPath(new URL('../src/sass', import.meta.url))],
      }).css;
      const { classes, check } = await gapFixture(await browser.newPage(), spacing);
      await classes('gap-4 medium:gap-x-2');
      await check(599, 16, 16);
      await check(600, 16, 8);
    } finally {
      await browser.close();
    }
  });

  for (const axis of ['row', 'column']) {
    for (const [prefix, boundary] of [['medium', 600], ['expanded', 840], ['large', 1200], ['extra-large', 1600]]) {
      utilityTest(`child sizing switches at ${boundary}px in a ${axis} (${engine})`, async () => {
        const browser = await leaseBrowser(browserType);
        try {
          const page = await browser.newPage();
          const cases = [
            ['flex-1', 'flex-none', 400, 80, ['0', '0', 'auto', 80], ['1', '1', '0px', 320]],
            ['flex-none', 'flex-1', 400, 80, ['1', '1', '0px', 320], ['0', '0', 'auto', 80]],
            ['flex-initial', 'flex-1', 400, 80, ['1', '1', '0px', 320], ['0', '1', 'auto', 80]],
            ['shrink-0', 'flex-initial', 200, 160, ['0', '1', 'auto', 120], ['0', '0', 'auto', 160]],
            ['shrink-1', 'flex-none shrink-0', 200, 160, ['0', '0', 'auto', 160], ['0', '1', 'auto', 120]],
          ];
          const dimension = axis === 'row' ? 'width' : 'height';
          await page.setContent(`<style>${css}</style>${cases.map(([name, base, size, basis]) => `
            <div class="flex flex-${axis}" style="${dimension}: ${size}px">
              <div class="target ${base} ${prefix}:${name} min-w-0 min-h-0" style="${dimension}: ${basis}px"></div>
              <div class="sibling flex-none" style="${dimension}: 80px"></div>
            </div>`).join('')}`);
          for (const [active, expectedIndex] of [[false, 4], [true, 5], [false, 4]]) {
            await page.setViewportSize({ width: boundary - Number(!active), height: 900 });
            const actual = await page.locator('.target').evaluateAll((elements, dimension) => elements.map(el => {
              const style = getComputedStyle(el);
              return [style.flexGrow, style.flexShrink, style.flexBasis, el.getBoundingClientRect()[dimension], el.nextElementSibling.getBoundingClientRect()[dimension]];
            }), dimension);
            for (const [i, entry] of actual.entries()) {
              const expected = cases[i][expectedIndex];
              const label = `${axis} ${prefix}:${cases[i][0]} at ${page.viewportSize().width}px`;
              assert.deepEqual(entry.slice(0, 3), expected.slice(0, 3), label);
              assert.ok(Math.abs(entry[3] - expected[3]) < 1, label);
              assert.ok(Math.abs(entry[4] - 80) < 1, `${label}: fixed sibling`);
            }
          }
        } finally {
          await browser.close();
        }
      });
    }
  }

  utilityTest(`child sizing preserves base combinations and follows prefix order (${engine})`, async () => {
    const browser = await leaseBrowser(browserType);
    try {
      const page = await browser.newPage();
      const base = [
        ['flex-1', ['1', '1', '0px']], ['flex-none', ['0', '0', 'auto']],
        ['shrink-0', ['0', '0', 'auto']], ['flex-1 shrink-0', ['1', '0', '0px']],
        ['shrink-0 flex-1', ['1', '0', '0px']], ['flex-1 flex-none', ['0', '0', 'auto']],
        ['flex-none flex-1', ['0', '0', 'auto']], ['flex-none shrink-0', ['0', '0', 'auto']],
      ];
      const chain = 'flex-none medium:flex-1 expanded:flex-initial large:flex-none extra-large:flex-1';
      await page.setContent(`<style>${css} .consumer { flex: 2 0 25px; }</style>
        ${base.map(([classes]) => `<div class="base ${classes}"></div>`).join('')}
        <div id="chain" class="${chain}"></div><div id="reversed" class="${chain.split(' ').reverse().join(' ')}"></div>
        <div id="shorthand" class="shrink-0 medium:flex-1"></div>
        <div id="shrink" class="flex-1 shrink-0 medium:shrink-1"></div>
        <div id="consumer" class="consumer flex-1 medium:flex-initial"></div>`);
      const longhands = selector => page.locator(selector).evaluateAll(elements => elements.map(el => {
        const style = getComputedStyle(el);
        return [style.flexGrow, style.flexShrink, style.flexBasis];
      }));
      for (const [width, expected] of [[599, ['0', '0', 'auto']], [600, ['1', '1', '0px']], [840, ['0', '1', 'auto']], [1200, ['0', '0', 'auto']], [1600, ['1', '1', '0px']]]) {
        await page.setViewportSize({ width, height: 900 });
        assert.deepEqual(await longhands('.base'), base.map(([, values]) => values), `base classes at ${width}px`);
        assert.deepEqual(await longhands('#chain, #reversed'), [expected, expected], `prefix order at ${width}px`);
        assert.deepEqual(await longhands('#shorthand'), [width < 600 ? ['0', '0', 'auto'] : ['1', '1', '0px']]);
        assert.deepEqual(await longhands('#shrink'), [['1', width < 600 ? '0' : '1', '0px']]);
        assert.deepEqual(await longhands('#consumer'), [['2', '0', '25px']]);
      }
    } finally {
      await browser.close();
    }
  });

  utilityTest(`opacity helpers set their documented values and beat component opacity (${engine})`, async () => {
    const browser = await leaseBrowser(browserType);
    try {
      const page = await browser.newPage();
      const steps = { 0: '0', 25: '0.25', 38: '0.38', 50: '0.5', 75: '0.75', 100: '1' };
      await page.setContent(`<style>${css}</style>
        ${Object.keys(steps).map(step => `<div id="step-${step}" class="opacity-${step}">Text</div>`).join('')}
        <input id="disabled" type="range" disabled>
        <input id="full" class="opacity-100" type="range" disabled>
        <input id="half" class="opacity-50" type="range" disabled>`);
      const opacity = id => page.locator(`#${id}`).evaluate(el => getComputedStyle(el).opacity);
      for (const [step, value] of Object.entries(steps)) assert.equal(await opacity(`step-${step}`), value, `.opacity-${step}`);
      assert.deepEqual([await opacity('disabled'), await opacity('full'), await opacity('half')], ['0.38', '1', '0.5']);
      // Page CSS outside any layer still wins over the utility.
      await page.addStyleTag({ content: '#full { opacity: 0.6; }' });
      assert.equal(await opacity('full'), '0.6');
    } finally {
      await browser.close();
    }
  });

  utilityTest(`sizing helpers let nested flex and grid content shrink and scroll (${engine})`, async () => {
    const browser = await leaseBrowser(browserType);
    try {
      const page = await browser.newPage();
      await page.setContent(`<style>${css}
        .horizontal { width: 240px; }
        .grid-layout { display: grid; grid-template-columns: 1fr 40px; }
      </style>
        ${['flex', 'grid-layout'].map((layout, i) => `<div class="horizontal ${layout}">
          <div id="cell-${i}" class="flex-1 min-w-0"><div id="scroll-${i}" class="overflow-x-auto text-nowrap">${'long-content-'.repeat(30)}</div></div>
          <div class="flex-none" style="width: 40px">End</div>
        </div>`).join('')}
        <div class="flex flex-column" style="height: 100px">
          <div class="flex-none" style="height: 20px">Header</div>
          <div id="panel" class="flex-1 min-h-0">
            <div id="vertical" class="overflow-y-auto" style="height: 100%"><div style="height: 240px">Scrollable content</div></div>
          </div>
        </div>
        <div id="clipped" class="overflow-hidden" style="width: 100px; height: 20px"><div style="width: 200px; height: 200px">Clipped content</div></div>`);
      for (const i of [0, 1]) {
        assert.equal(await page.locator(`#cell-${i}`).evaluate(el => el.clientWidth), 200);
        assert.ok(await page.locator(`#scroll-${i}`).evaluate(el => {
          el.scrollLeft = 50;
          return el.scrollWidth > el.clientWidth && el.scrollLeft === 50;
        }), `${i === 0 ? 'flex' : 'grid'} content must scroll within its allocated width`);
      }
      assert.equal(await page.locator('#panel').evaluate(el => el.clientHeight), 80);
      assert.ok(await page.locator('#vertical').evaluate(el => {
        el.scrollTop = 50;
        return el.scrollHeight > el.clientHeight && el.scrollTop === 50;
      }));
      assert.equal(await page.locator('#clipped').evaluate(el => getComputedStyle(el).overflow), 'hidden');
    } finally {
      await browser.close();
    }
  });

  utilityTest(`logical spacing and alignment follow LTR and RTL (${engine})`, async () => {
    const browser = await leaseBrowser(browserType);
    try {
      const page = await browser.newPage();
      await page.setContent(`<style>${css} html { font-size: 16px; } .consumer { margin: 0; padding: 0; }</style>
        <div id="direction" style="text-align: center">
          <div id="spacing" class="consumer ms-2 me-4 ps-1 pe-3"></div>
          <div class="flex" style="width: 200px"><div id="trailing" class="ms-auto" style="width: 40px">End</div></div>
          <div class="flex" style="width: 200px"><div id="leading" class="me-auto" style="width: 40px">Start</div></div>
          <div id="start" class="start-align" style="width: 200px"><span>Text</span></div>
          <div id="end" class="end-align" style="width: 200px"><span>Text</span></div>
        </div>`);
      for (const direction of ['ltr', 'rtl']) {
        await page.locator('#direction').evaluate((el, value) => el.dir = value, direction);
        assert.deepEqual(await page.locator('#spacing').evaluate(el => {
          const style = getComputedStyle(el);
          return [style.marginLeft, style.marginRight, style.paddingLeft, style.paddingRight];
        }), direction === 'ltr' ? ['8px', '16px', '4px', '12px'] : ['16px', '8px', '12px', '4px']);
        for (const [id, right] of [['trailing', direction === 'ltr'], ['leading', direction === 'rtl'], ['start', direction === 'rtl'], ['end', direction === 'ltr']]) {
          assert.ok(await page.locator(`#${id}`).evaluate((el, right) => {
            const text = el.firstElementChild;
            const box = (text ?? el).getBoundingClientRect();
            const container = (text ? el : el.parentElement).getBoundingClientRect();
            return Math.abs(right ? box.right - container.right : box.left - container.left) < 1;
          }, right), `${id} should follow ${direction}`);
        }
      }
    } finally {
      await browser.close();
    }
  });

  utilityTest(`text helpers wrap long values without clipping and restore inherited wrapping (${engine})`, async () => {
    const browser = await leaseBrowser(browserType);
    try {
      const page = await browser.newPage();
      const value = 'unbrokenvalue'.repeat(12);
      await page.setContent(`<style>${css} .text-fixture { width: 120px; font: 20px/20px monospace; }</style>
        <div class="text-fixture text-nowrap"><div id="wrapped" class="break-words text-wrap">${value}</div></div>
        <div id="nowrap" class="text-fixture text-nowrap">A label with several words</div>`);
      assert.deepEqual(await page.locator('#wrapped').evaluate(el => {
        const style = getComputedStyle(el);
        return { wraps: el.clientHeight > 20, fits: el.scrollWidth <= el.clientWidth, overflow: style.overflow, clipPath: style.clipPath, text: el.textContent };
      }), { wraps: true, fits: true, overflow: 'visible', clipPath: 'none', text: value });
      assert.deepEqual(await page.locator('#nowrap').evaluate(el => [el.clientHeight, el.scrollWidth > el.clientWidth]), [20, true]);
    } finally {
      await browser.close();
    }
  });

  utilityTest(`line clamp classes cut text to whole lines and line-clamp-none restores it (${engine})`, async () => {
    const browser = await leaseBrowser(browserType);
    try {
      const page = await browser.newPage();
      const classes = ['line-clamp-1', 'line-clamp-2', 'line-clamp-3', 'line-clamp-2 line-clamp-none', ''];
      await page.setContent(`<style>${css} .clamp-fixture { width: 240px; margin: 0; font: 16px/20px sans-serif; }</style>
        ${classes.map(name => `<p class="clamp-fixture ${name}">${'A paragraph long enough to wrap onto many lines. '.repeat(12)}</p>`).join('')}`);
      const [one, two, three, none, full] = await page.locator('p').evaluateAll(els => els.map(el => {
        const style = getComputedStyle(el);
        // The height alone can't tell: without hidden overflow the cut lines
        // still paint below the clamped box.
        return { height: el.getBoundingClientRect().height, clamp: style.getPropertyValue('-webkit-line-clamp'), overflow: style.overflow };
      }));
      for (const [lines, { height, clamp, overflow }] of [one, two, three].entries()) {
        assert.ok(Math.abs(height - 20 * (lines + 1)) <= 1, `line-clamp-${lines + 1} height ${height}`);
        assert.deepEqual([clamp, overflow], [String(lines + 1), 'hidden']);
      }
      assert.ok(full.height > 60, `unclamped height ${full.height}`);
      assert.deepEqual(none, full);
    } finally {
      await browser.close();
    }
  });

  utilityTest(`unstyled lists drop markers and indentation and stay lists (${engine})`, async () => {
    const browser = await leaseBrowser(browserType);
    try {
      const page = await browser.newPage();
      const items = '<li>One</li><li>Two<ul><li>Inner</li></ul></li><li>Three</li>';
      await page.setContent(`<style>${css}</style>
        <div><ul id="ul" class="list-unstyled" role="list">${items}</ul></div>
        <div><ol id="ol" class="list-unstyled" role="list">${items}</ol></div>
        <div><ul id="bare" class="list-unstyled">${items}</ul></div>
        <div><ul id="plain">${items}</ul></div>`);
      const read = (id) => page.locator(`#${id}`).evaluate((list) => {
        const style = getComputedStyle(list);
        const items = [...list.children];
        const box = list.getBoundingClientRect();
        const first = items[0].getBoundingClientRect();
        return {
          padding: style.paddingInlineStart,
          margins: [style.marginBlockStart, style.marginBlockEnd],
          markers: items.map((li) => getComputedStyle(li).listStyleType),
          display: items.map((li) => getComputedStyle(li).display),
          startOffset: document.dir === 'rtl' ? box.right - first.right : first.left - box.left,
        };
      });
      for (const direction of ['ltr', 'rtl']) {
        await page.evaluate((dir) => document.documentElement.dir = dir, direction);
        const plain = await read('plain');
        assert.notEqual(plain.padding, '0px', 'a plain list keeps its indentation');
        assert.deepEqual(plain.markers, ['disc', 'disc', 'disc']);
        for (const id of ['ul', 'ol']) {
          assert.deepEqual(await read(id), {
            padding: '0px',
            margins: plain.margins,
            markers: ['none', 'none', 'none'],
            display: ['list-item', 'list-item', 'list-item'],
            startOffset: 0,
          }, `${id} in ${direction}`);
        }
      }
      // A nested list keeps the browser's own markers and indentation.
      assert.deepEqual(await page.locator('#ul ul').evaluate((list) => [
        getComputedStyle(list).paddingInlineStart !== '0px',
        getComputedStyle(list.firstElementChild).listStyleType !== 'none',
      ]), [true, true]);
      // Playwright computes these roles itself, so this guards the markup, not
      // the engine's own tree; WebKit may drop the role without role="list".
      for (const id of ['ul', 'ol', 'bare']) {
        assert.match(await page.locator(`#${id}`).ariaSnapshot(), /^- list:\n {2}- listitem: One\n {2}- listitem:/, id);
      }
    } finally {
      await browser.close();
    }
  });

  utilityTest(`focusable hidden content reveals for keyboard and descendant focus (${engine})`, async () => {
    const browser = await leaseBrowser(browserType);
    try {
      const page = await browser.newPage();
      await page.setContent(`<style>${css} .note { display: block; position: relative; padding: 8px; }</style>
        <button id="before" type="button">Before</button>
        <a id="skip" class="visually-hidden-focusable note" href="#after">Skip to content</a>
        <div id="group" class="visually-hidden-focusable note"><a id="first" href="#after">First action</a><a id="second" href="#after">Second action</a></div>
        <button id="after" type="button">After</button>`);
      const hidden = id => page.locator(`#${id}`).evaluate(el => {
        const style = getComputedStyle(el);
        return style.clipPath === 'inset(50%)' && el.offsetWidth === 1 && el.offsetHeight === 1;
      });
      assert.equal(await hidden('skip'), true);
      assert.equal(await hidden('group'), true);
      assert.equal(await page.getByRole('link', { name: 'Skip to content' }).count(), 1);
      await page.locator('#before').focus();
      for (const [focused, shown] of [['skip', 'skip'], ['first', 'group'], ['second', 'group'], ['after', null]]) {
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(() => document.activeElement.id), focused);
        for (const id of ['skip', 'group']) {
          assert.equal(await hidden(id), id !== shown, `${id} visibility while ${focused} has focus`);
        }
        if (shown) {
          assert.deepEqual(await page.locator(`#${shown}`).evaluate(el => {
            const style = getComputedStyle(el);
            return [style.clipPath, style.position, style.paddingTop, el.offsetWidth > 1, el.offsetHeight > 1];
          }), ['none', 'relative', '8px', true, true], 'focus restores consumer styling');
        }
      }
    } finally {
      await browser.close();
    }
  });

  utilityTest(`pointer helpers pass clicks through an overlay to what lies beneath (${engine})`, async () => {
    const browser = await leaseBrowser(browserType);
    try {
      const page = await browser.newPage();
      await page.setContent(`<style>${css}</style>
        <div class="relative" style="width: 300px; height: 120px">
          <button id="target" type="button" style="position: absolute; top: 10px; left: 10px; width: 100px; height: 40px">Beneath</button>
          <div id="overlay" class="pointer-events-none" style="position: absolute; inset: 0">
            <button id="child" type="button" class="pointer-events-auto" style="position: absolute; bottom: 10px; right: 10px; width: 100px; height: 40px">Close</button>
          </div>
        </div>`);
      await page.evaluate(() => {
        window.clicks = { target: 0, overlay: 0, child: 0 };
        document.getElementById('target').addEventListener('click', () => window.clicks.target++);
        document.getElementById('child').addEventListener('click', () => window.clicks.child++);
        // Only clicks aimed at the overlay itself; the child's bubble up to it.
        document.getElementById('overlay').addEventListener('click', (event) => {
          if (event.target.id === 'overlay') window.clicks.overlay++;
        });
      });
      // locator.click() refuses a covered element, so click at its center.
      const center = async (id) => {
        const box = await page.locator(`#${id}`).boundingBox();
        return [box.x + box.width / 2, box.y + box.height / 2];
      };
      await page.mouse.click(...await center('target'));
      await page.mouse.click(...await center('child'));
      assert.deepEqual(await page.evaluate(() => window.clicks), { target: 1, overlay: 0, child: 1 });
    } finally {
      await browser.close();
    }
  });

  utilityTest(`grid-auto-fill fits as many columns as the container allows (${engine})`, async () => {
    const browser = await leaseBrowser(browserType);
    try {
      const page = await browser.newPage();
      const cells = (n) => '<div></div>'.repeat(n);
      await page.setContent(`<style>${css} html { font-size: 16px; }</style>
        <div id="grid" class="grid-auto-fill" style="--grid-column-min: 100px">${cells(8)}</div>
        <div style="--grid-column-min: 200px"><div id="inherited" class="grid-auto-fill">${cells(4)}</div></div>
        <div id="short" class="grid-auto-fill" style="--grid-column-min: 100px"><div><div style="width: 110px"></div></div><div></div></div>
        <div id="fallback" class="grid-auto-fill">${cells(4)}</div>`);
      const layout = (id, width) => page.locator(`#${id}`).evaluate((el, width) => {
        el.style.width = `${width}px`;
        const boxes = [...el.children].map((child) => child.getBoundingClientRect());
        return {
          columns: new Set(boxes.map((box) => box.left)).size,
          widths: boxes.map((box) => box.width),
          overflows: el.scrollWidth > el.clientWidth
        };
      }, width);
      for (const [width, columns] of [[250, 2], [400, 4], [820, 8]]) {
        assert.equal((await layout('grid', width)).columns, columns, `${width}px wide`);
      }
      // Four 100px columns and three 12px gaps need 436px.
      await page.locator('#grid').evaluate((el) => el.classList.add('gap-3'));
      assert.equal((await layout('grid', 400)).columns, 3, 'the gap counts');
      assert.equal((await layout('inherited', 450)).columns, 2, 'an ancestor sets the minimum');
      // A 110px item would widen its own column under an auto maximum.
      assert.deepEqual((await layout('short', 450)).widths, [112.5, 112.5], 'columns share space equally and empty tracks stay');
      assert.deepEqual([(await layout('fallback', 479)).columns, (await layout('fallback', 480)).columns], [1, 2], 'the fallback minimum is 240px');
      const narrow = await layout('fallback', 180);
      assert.deepEqual([narrow.columns, narrow.widths[0], narrow.overflows], [1, 180, false], 'a narrow container gets one column');
    } finally {
      await browser.close();
    }
  });

  utilityTest(`grid-auto-fit stretches a short row across the container (${engine})`, async () => {
    const browser = await leaseBrowser(browserType);
    try {
      const page = await browser.newPage();
      await page.setContent(`<style>${css} html { font-size: 16px; }</style>
        <div id="fit" class="grid-auto-fit" style="--grid-column-min: 100px; width: 450px"><div></div><div></div></div>
        <div id="full" class="grid-auto-fit" style="--grid-column-min: 100px; width: 450px">${'<div></div>'.repeat(6)}</div>
        <div id="fallback" class="grid-auto-fit">${'<div></div>'.repeat(4)}</div>`);
      const layout = (id, width) => page.locator(`#${id}`).evaluate((el, width) => {
        if (width) el.style.width = `${width}px`;
        const boxes = [...el.children].map((child) => child.getBoundingClientRect());
        return { columns: new Set(boxes.map((box) => box.left)).size, widths: boxes.map((box) => box.width), overflows: el.scrollWidth > el.clientWidth };
      }, width);
      // auto-fill would keep four 112.5px tracks with two of them empty.
      assert.deepEqual((await layout('fit')).widths, [225, 225], 'empty tracks collapse');
      assert.equal((await layout('full')).columns, 4, 'a full row still fits as many columns as the minimum allows');
      assert.deepEqual([(await layout('fallback', 479)).columns, (await layout('fallback', 480)).columns], [1, 2], 'the fallback minimum is 240px');
      const narrow = await layout('fallback', 180);
      assert.deepEqual([narrow.columns, narrow.widths[0], narrow.overflows], [1, 180, false], 'a narrow container gets one column');
    } finally {
      await browser.close();
    }
  });

  utilityTest(`tabular-nums and max-w-prose set one property each (${engine})`, async () => {
    const browser = await leaseBrowser(browserType);
    try {
      const page = await browser.newPage();
      await page.setContent(`<style>${css} html { font-size: 16px; }</style>
        <p id="nums" class="tabular-nums">1,111</p>
        <div style="width: 2000px"><p id="prose" class="max-w-prose">Text</p><p id="ref" style="max-width: 65ch">Text</p></div>`);
      const result = await page.evaluate(() => ({
        nums: getComputedStyle(document.getElementById('nums')).fontVariantNumeric,
        prose: document.getElementById('prose').getBoundingClientRect().width,
        ref: document.getElementById('ref').getBoundingClientRect().width
      }));
      assert.equal(result.nums, 'tabular-nums');
      assert.ok(result.prose < 2000, 'the measure caps the width');
      assert.equal(result.prose, result.ref, '65 characters of the element\'s font');
    } finally {
      await browser.close();
    }
  });
}

test('line clamp classes come with every window-size prefix', () => {
  for (const size of ['medium', 'expanded', 'large', 'extra-large']) {
    for (const name of ['line-clamp-1', 'line-clamp-2', 'line-clamp-3', 'line-clamp-none']) {
      assert.match(css, new RegExp(`@media \\(width >= \\d+px\\) \\{[^@]*\\.${size}\\\\:${name} \\{`), `${size}:${name}`);
    }
  }
});

test('self-alignment classes come with every window-size prefix', () => {
  assert.match(css, /\.self-auto \{\s*align-self: auto;/);
  for (const size of ['medium', 'expanded', 'large', 'extra-large']) {
    for (const name of ['self-auto', 'self-start', 'self-center', 'self-end', 'self-stretch']) {
      assert.match(css, new RegExp(`@media \\(width >= \\d+px\\) \\{[^@]*\\.${size}\\\\:${name} \\{`), `${size}:${name}`);
    }
  }
});

browserTest('a prefixed self-alignment moves one child and leaves its siblings', async () => {
  const browser = await leaseBrowser(chromium);
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css} #row > span { height: 20px; }</style>
      <div id="row" class="flex align-center" style="height: 100px">
        <span class="self-start expanded:self-end">A</span>
        <span class="self-end expanded:self-auto">B</span>
        <span>C</span>
      </div>`);
    const read = () => page.evaluate(() => {
      const row = document.querySelector('#row');
      const top = row.getBoundingClientRect().top;
      return [...row.children].map((child) => child.getBoundingClientRect().top - top);
    });
    await page.setViewportSize({ width: 839, height: 600 });
    assert.deepEqual(await read(), [0, 80, 40]);
    await page.setViewportSize({ width: 840, height: 600 });
    assert.deepEqual(await read(), [80, 40, 40]);
  } finally {
    await browser.close();
  }
});

browserTest('window-size prefixes switch layout from their size class up', async () => {
  const browser = await leaseBrowser(chromium);
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css}</style>
      <div id="stack" class="flex flex-column gap-2 expanded:flex-row expanded:gap-5">
        <span id="a" class="w-full">A</span><span>B</span>
      </div>
      <p id="text" class="center-align medium:start-align">Text</p>
      <div id="box" class="bordered corner-medium aspect-16x9" style="width: 160px"></div>`);
    const read = () => page.evaluate(() => {
      const stack = getComputedStyle(document.querySelector('#stack'));
      const box = document.querySelector('#box');
      return {
        direction: stack.flexDirection,
        gap: stack.rowGap,
        align: getComputedStyle(document.querySelector('#text')).textAlign,
        radius: getComputedStyle(box).borderTopLeftRadius,
        height: box.getBoundingClientRect().height,
      };
    });
    await page.setViewportSize({ width: 599, height: 600 });
    assert.deepEqual(await read(), { direction: 'column', gap: '8px', align: 'center', radius: '12px', height: 90 });
    await page.setViewportSize({ width: 600, height: 600 });
    assert.equal((await read()).align, 'start');
    await page.setViewportSize({ width: 839, height: 600 });
    assert.equal((await read()).direction, 'column');
    await page.setViewportSize({ width: 840, height: 600 });
    assert.deepEqual(await read(), { direction: 'row', gap: '24px', align: 'start', radius: '12px', height: 90 });
  } finally {
    await browser.close();
  }
});

for (const [engine, browserType, utilityTest] of engines) {
  utilityTest(`prefixed order classes move a child visually while Tab follows the source (${engine})`, async () => {
    const browser = await leaseBrowser(browserType);
    try {
      const page = await browser.newPage();
      // Text inputs, because WebKit's Tab skips buttons and links by default.
      await page.setContent(`<style>${css} input { width: 40px; }</style>
        <input id="before">
        <div class="flex">
          <input id="a"><input id="b" class="order-last expanded:order-none"><input id="c" class="expanded:order-first">
        </div>
        <div class="flex"><span id="first" class="order-first"></span><span id="last" class="order-last"></span><span id="both" class="order-first order-last"></span></div>`);
      const read = () => page.evaluate(() => {
        const ids = ['a', 'b', 'c'];
        const order = (id) => getComputedStyle(document.getElementById(id)).order;
        const left = (id) => document.getElementById(id).getBoundingClientRect().left;
        return {
          orders: ids.map(order),
          visual: [...ids].sort((x, y) => left(x) - left(y)),
          unprefixed: ['first', 'last', 'both'].map(order),
        };
      });
      const tabOrder = async () => {
        await page.focus('#before');
        const ids = [];
        for (let i = 0; i < 3; i += 1) {
          await page.keyboard.press('Tab');
          ids.push(await page.evaluate(() => document.activeElement.id));
        }
        return ids;
      };
      await page.setViewportSize({ width: 839, height: 600 });
      assert.deepEqual(await read(), { orders: ['0', '1', '0'], visual: ['a', 'c', 'b'], unprefixed: ['-1', '1', '1'] });
      assert.deepEqual(await tabOrder(), ['a', 'b', 'c']);
      await page.setViewportSize({ width: 840, height: 600 });
      assert.deepEqual(await read(), { orders: ['0', '0', '-1'], visual: ['c', 'a', 'b'], unprefixed: ['-1', '1', '1'] });
      assert.deepEqual(await tabOrder(), ['a', 'b', 'c']);
      await page.setViewportSize({ width: 1600, height: 600 });
      assert.deepEqual((await read()).unprefixed, ['-1', '1', '1']);
    } finally {
      await browser.close();
    }
  });
}

browserTest('links in running text are underlined and component links are not', async () => {
  const browser = await leaseBrowser(chromium);
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css}</style>
      <p>Read the <a id="prose" href="#">guide</a>.</p>
      <p><a id="button" class="button tonal" href="#">Guide</a></p>
      <ul><li><a id="nav" href="#">Home</a></li></ul>`);
    const line = (id) => page.locator(`#${id}`).evaluate((el) => getComputedStyle(el).textDecorationLine);
    assert.deepEqual([await line('prose'), await line('button'), await line('nav')], ['underline', 'none', 'none']);
  } finally {
    await browser.close();
  }
});

browserTest('headings balance and paragraphs wrap pretty without undoing nowrap', async () => {
  const browser = await leaseBrowser(chromium);
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css}</style>
      <h2 id="h">A heading</h2><p id="p">A paragraph</p><h4 id="t" class="truncate">A truncated title</h4>`);
    const read = await page.evaluate(() => ['h', 'p', 't'].map((id) => {
      const style = getComputedStyle(document.getElementById(id));
      return [style.textWrapStyle, style.textWrapMode];
    }));
    assert.deepEqual(read, [['balance', 'wrap'], ['pretty', 'wrap'], ['balance', 'nowrap']]);
  } finally {
    await browser.close();
  }
});

browserTest('prose styles bare content and leaves components alone', async () => {
  const browser = await leaseBrowser(chromium);
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css}</style>
      <div class="prose">
        <h2 id="first">Intro</h2>
        <p>Text with <code id="code">npm ci</code>.</p>
        <h2 id="second">Next</h2>
        <ul id="list"><li><a id="link" href="#">A link</a></li><li>Two</li></ul>
        <pre id="pre"><code id="block">npm test</code></pre>
        <a id="button" class="button tonal" href="#">Button</a>
      </div>`);
    const read = await page.evaluate(() => {
      const s = (id) => getComputedStyle(document.getElementById(id));
      return {
        first: s('first').marginTop,
        second: s('second').marginTop !== '0px',
        list: parseFloat(s('list').paddingInlineStart) / parseFloat(s('list').fontSize),
        link: s('link').textDecorationLine,
        code: s('code').backgroundColor !== 'rgba(0, 0, 0, 0)',
        block: s('block').backgroundColor,
        pre: s('pre').overflowX,
        button: s('button').textDecorationLine,
      };
    });
    assert.deepEqual(read, {
      first: '0px', second: true, list: 1.5, link: 'underline', code: true,
      block: 'rgba(0, 0, 0, 0)', pre: 'auto', button: 'none',
    });
  } finally {
    await browser.close();
  }
});

browserTest('a narrow query container stacks horizontal cards and description lists on a wide window', async () => {
  const browser = await leaseBrowser(chromium);
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const markup = `<article class="horizontal"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt=""><div class="content">Text</div></article>
      <dl class="description-list"><dt>Status</dt><dd>Paid</dd></dl>`;
    await page.setContent(`<style>${css}</style>
      <div id="narrow" class="query-container" style="width: 400px">${markup}</div>
      <div id="wide" class="query-container" style="width: 900px">${markup}</div>
      <div id="none" style="width: 400px">${markup}</div>`);
    const read = (id) => page.evaluate((id) => {
      const root = document.getElementById(id);
      return [
        getComputedStyle(root.querySelector('article')).flexDirection,
        getComputedStyle(root.querySelector('dl')).gridTemplateColumns.split(' ').length,
      ];
    }, id);
    assert.deepEqual(await read('narrow'), ['column', 1]);
    assert.notDeepEqual(await read('wide'), ['column', 1]);
    assert.notDeepEqual(await read('none'), ['column', 1], 'without a query container the window decides');
  } finally {
    await browser.close();
  }
});

browserTest('emphasized type roles keep the role metrics and take the emphasized weight', async () => {
  const browser = await leaseBrowser(chromium);
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css}</style>
      <span id="label" class="label-large">a</span><span id="label-e" class="label-large-emphasized">a</span>
      <span id="body" class="body-large">a</span><span id="body-e" class="body-large-emphasized">a</span>`);
    const read = await page.evaluate(() => Object.fromEntries(['label', 'label-e', 'body', 'body-e'].map((id) => {
      const s = getComputedStyle(document.getElementById(id));
      return [id, [s.fontWeight, s.fontSize, s.lineHeight]];
    })));
    assert.deepEqual(read['label-e'], ['700', ...read.label.slice(1)]);
    assert.deepEqual(read['body-e'], ['500', ...read.body.slice(1)]);
  } finally {
    await browser.close();
  }
});

browserTest('prefixed spacing and hide apply from their size class up', async () => {
  const browser = await leaseBrowser(chromium);
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css}</style>
      <div id="box" class="p-2 mt-1 expanded:p-5 expanded:mt-6">x</div>
      <div id="gone" class="flex medium:hide">y</div>`);
    const read = () => page.evaluate(() => {
      const box = getComputedStyle(document.getElementById('box'));
      return [box.paddingLeft, box.marginTop, getComputedStyle(document.getElementById('gone')).display];
    });
    await page.setViewportSize({ width: 599, height: 600 });
    assert.deepEqual(await read(), ['8px', '4px', 'flex']);
    await page.setViewportSize({ width: 600, height: 600 });
    assert.deepEqual(await read(), ['8px', '4px', 'none']);
    await page.setViewportSize({ width: 840, height: 600 });
    assert.deepEqual(await read(), ['24px', '48px', 'none']);
  } finally {
    await browser.close();
  }
});

browserTest('corners="cut" bevels container surfaces and leaves round indicators round', async () => {
  const browser = await leaseBrowser(chromium);
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css}</style>
      <div corners="cut"><article id="card" class="outlined">x</article><button id="fab" class="button extra circle">f</button>
        <div corners="round"><article id="back">y</article></div></div>
      <article id="plain">z</article><span id="one" class="corner-cut corner-medium">w</span>`);
    const shape = (id) => page.locator(`#${id}`).evaluate((el) => getComputedStyle(el).getPropertyValue('corner-top-left-shape'));
    const cut = 'superellipse(0)';
    assert.deepEqual(
      [await shape('card'), await shape('one')],
      [cut, cut]
    );
    for (const id of ['fab', 'back', 'plain']) assert.notEqual(await shape(id), cut, `${id} is cut`);
  } finally {
    await browser.close();
  }
});

browserTest('corners="squircle" squircles container surfaces and leaves round indicators round', async () => {
  const browser = await leaseBrowser(chromium);
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css}</style>
      <div corners="squircle"><article id="card" class="outlined">x</article><div class="field outlined"><input id="input"><label for="input">L</label></div>
        <button id="fab" class="button extra circle">f</button>
        <div corners="round"><article id="back">y</article></div></div>
      <article id="plain">z</article><span id="one" class="corner-squircle corner-medium">w</span>`);
    const shape = (id) => page.locator(`#${id}`).evaluate((el) => getComputedStyle(el).getPropertyValue('corner-top-left-shape'));
    const squircle = 'superellipse(2)';
    assert.deepEqual(
      [await shape('card'), await shape('input'), await shape('one')],
      [squircle, squircle, squircle]
    );
    for (const id of ['fab', 'back', 'plain']) assert.notEqual(await shape(id), squircle, `${id} is a squircle`);
  } finally {
    await browser.close();
  }
});

browserTest('squircle corners scale their radius by 1.84 so they read as round as Material corners', async () => {
  const browser = await leaseBrowser(chromium);
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css}</style>
      <div corners="squircle">
        <article id="card" class="outlined"><span id="child" class="corner-medium">c</span>
          <div corners="round"><article id="nested">n</article></div></article>
        <div class="field outlined"><input id="input"><label for="input">L</label></div>
        <span id="chip" class="chip">Chip</span>
        <div style="--md-sys-shape-corner-medium: 10px"><article id="brand">b</article></div>
      </div>
      <article id="plain">z</article><span id="one" class="corner-squircle corner-medium">w</span>`);
    const radius = (id) => page.locator(`#${id}`).evaluate((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius));
    const near = async (id, px) => assert.ok(Math.abs(await radius(id) - px) < 0.05, `${id}: ${await radius(id)}px, expected ${px}px`);
    await near('card', 12 * 1.84);
    await near('input', 16 * 1.84);
    await near('chip', 8 * 1.84);
    await near('brand', 10 * 1.84);
    await near('one', 12 * 1.84);
    for (const id of ['child', 'nested', 'plain']) await near(id, 12);
  } finally {
    await browser.close();
  }
});

for (const [engine, browserType, utilityTest] of engines) {
  utilityTest(`inset and edge pins fill and pin to the padding box in LTR and RTL (${engine})`, async () => {
    const browser = await leaseBrowser(browserType);
    try {
      const page = await browser.newPage();
      for (const dir of ['ltr', 'rtl']) {
        await page.setContent(`<html dir="${dir}"><style>${css} .pin { width: 20px; height: 20px; }</style>
          <div id="parent" class="relative" style="width: 200px; height: 120px; padding: 12px; border: 3px solid">
            <div id="fill" class="position-absolute inset-0"></div>
            <div id="top" class="pin position-absolute top-0"></div>
            <div id="bottom" class="pin position-absolute bottom-0"></div>
            <div id="start" class="pin position-absolute start-0"></div>
            <div id="end" class="pin position-absolute end-0"></div>
          </div></html>`);
        const boxes = await page.evaluate(() => {
          const rect = (id) => document.getElementById(id).getBoundingClientRect();
          const outer = rect('parent');
          return {
            padding: { top: outer.top + 3, right: outer.right - 3, bottom: outer.bottom - 3, left: outer.left + 3 },
            fill: rect('fill'), top: rect('top'), bottom: rect('bottom'), start: rect('start'), end: rect('end'),
            position: getComputedStyle(document.getElementById('fill')).position
          };
        });
        const near = (a, b, what) => assert.ok(Math.abs(a - b) <= 0.5, `${dir} ${what}: ${a} vs ${b}`);
        assert.equal(boxes.position, 'absolute');
        for (const side of ['top', 'right', 'bottom', 'left']) near(boxes.fill[side], boxes.padding[side], `fill ${side}`);
        near(boxes.top.top, boxes.padding.top, 'top-0');
        near(boxes.bottom.bottom, boxes.padding.bottom, 'bottom-0');
        const [startSide, endSide] = dir === 'ltr' ? ['left', 'right'] : ['right', 'left'];
        near(boxes.start[startSide], boxes.padding[startSide], 'start-0');
        near(boxes.end[endSide], boxes.padding[endSide], 'end-0');
      }
    } finally {
      await browser.close();
    }
  });

  utilityTest(`a fixed inset element covers the viewport after scrolling (${engine})`, async () => {
    const browser = await leaseBrowser(browserType);
    try {
      const page = await browser.newPage();
      await page.setContent(`<style>${css}</style><div style="height: 3000px"></div><div id="cover" class="position-fixed inset-0"></div>`);
      const read = () => page.locator('#cover').evaluate((el) => {
        const box = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        return [box.left, box.top, Math.round(box.width), Math.round(box.height), style.position, style.zIndex];
      });
      const viewport = await page.evaluate(() => [document.documentElement.clientWidth, innerHeight]);
      const expected = [0, 0, ...viewport, 'fixed', 'auto'];
      assert.deepEqual(await read(), expected);
      await page.evaluate(() => scrollTo(0, 1000));
      assert.equal(await page.evaluate(() => scrollY), 1000);
      assert.deepEqual(await read(), expected);
    } finally {
      await browser.close();
    }
  });
}

browserTest('position helpers leave component .fixed modifiers alone and static undoes positioning', async () => {
  const browser = await leaseBrowser(chromium);
  try {
    const page = await browser.newPage();
    await page.setContent(`<style>${css}</style>
      <nav id="bar" class="navigation-bar fixed" aria-label="Main"></nav>
      <div id="toolbar" class="toolbar fixed"></div>
      <ul id="toc" class="table-of-contents fixed"></ul>
      <div id="relative" class="relative"></div>
      <div id="sticky" class="sticky-top"></div>
      <div id="static" class="relative sticky-top position-static"></div>`);
    const styles = await page.evaluate(() => ['bar', 'toolbar', 'toc', 'relative', 'sticky', 'static']
      .map((id) => getComputedStyle(document.getElementById(id)).position));
    assert.deepEqual(styles, ['sticky', 'fixed', 'fixed', 'relative', 'sticky', 'static']);
    assert.equal(await page.locator('#sticky').evaluate((el) => getComputedStyle(el).top), '0px');
  } finally {
    await browser.close();
  }
  // No window-size prefixed forms, though the layout classes have them.
  assert.match(css, /\\:flex-row\b/);
  assert.doesNotMatch(css, /\\:(position-(absolute|fixed|static)|inset-0|top-0|bottom-0|start-0|end-0)\b/);
});

// WCAG 2.2 non-text contrast: a focus ring needs 3:1 against what it sits on.
// Colors come back as oklch, so a canvas pixel turns them into sRGB bytes.
const srgb = (color) => {
  const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)];
};
const luminance = (rgb) => {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

for (const [name, engine, engineTest] of engines) {
  engineTest(`${name}: .focus-ring draws the components' keyboard ring at 3:1 in light, dark and forced colors`, { timeout: 30000 }, async () => {
    const browser = await leaseBrowser(engine);
    try {
      const page = await browser.newPage();
      const ring = (id) => page.locator(id).evaluate((el, toRgb) => {
        const s = getComputedStyle(el);
        return { style: s.outlineStyle, width: s.outlineWidth, offset: s.outlineOffset, color: new Function(`return ${toRgb}`)()(s.outlineColor) };
      }, srgb.toString());
      const modes = [['light', 'none'], ['dark', 'none']];
      if (name === 'chromium') modes.push(['light', 'active']);
      for (const [theme, forcedColors] of modes) {
        await page.emulateMedia({ forcedColors });
        await page.setContent(`<!doctype html><html lang="en" theme="${theme}"><head><style>${css}</style></head><body>
          <button id="before" type="button">Before</button>
          <div id="tile" class="focus-ring" tabindex="0">Tile</div>
          <button id="button" class="button" type="button">Button</button>
          ${['surface', 'surface-container-highest'].map((role) => `<i data-role="${role}" style="background-color: var(--md-sys-color-${role})"></i>`).join('')}
        </body></html>`);

        // A click is not keyboard focus, so it draws no ring.
        await page.locator('#tile').click();
        assert.equal((await ring('#tile')).style, 'none', `${theme}/${forcedColors}: no ring on click`);

        await page.locator('#before').focus();
        await page.keyboard.press('Tab');
        const tile = await ring('#tile');
        assert.deepEqual([tile.style, tile.width, tile.offset], ['solid', '3px', '2px'], `${theme}/${forcedColors}: the ring`);
        const backgrounds = await page.locator('[data-role]').evaluateAll((els, toRgb) => els.map((el) => [el.dataset.role, new Function(`return ${toRgb}`)()(getComputedStyle(el).backgroundColor)]), srgb.toString());
        for (const [role, background] of backgrounds) {
          const ratio = contrast(tile.color, background);
          assert.ok(ratio >= 3, `${theme}/${forcedColors}: ${ratio.toFixed(2)}:1 on ${role}`);
        }

        // The utility and a component ring are the same ring.
        await page.keyboard.press('Tab');
        assert.deepEqual(await ring('#button'), tile, `${theme}/${forcedColors}: same as a button's ring`);
      }

      // One token override restyles every ring.
      await page.emulateMedia({ forcedColors: 'none' });
      await page.addStyleTag({ content: ':root { --md-sys-state-focus-indicator-thickness: 4px; --md-sys-state-focus-indicator-outer-offset: 3px; }' });
      await page.locator('#tile').focus();
      await page.keyboard.press('Tab');
      assert.deepEqual([(await ring('#button')).width, (await ring('#button')).offset], ['4px', '3px'], 'tokens drive component rings');

      // The snackbar keeps its inverse ring colors and takes the size from the tokens.
      await page.setContent(`<style>${css} :root { --md-sys-state-focus-indicator-thickness: 4px; --md-sys-state-focus-indicator-outer-offset: 3px; }</style>
        <button id="before" type="button">Before</button>
        <div class="snackbar active" role="status"><span>Saved</span><button id="undo" class="text" type="button">Undo</button>
          <button id="close" class="circle" type="button" aria-label="Close"><span class="material-symbols" aria-hidden="true">close</span></button></div>`);
      for (const [id, role] of [['#undo', 'inverse-primary'], ['#close', 'inverse-on-surface']]) {
        await page.locator('#before').focus();
        await page.keyboard.press('Tab');
        if (id === '#close') await page.keyboard.press('Tab');
        const snack = await ring(id);
        const expected = await page.evaluate(([r, toRgb]) => {
          const probe = document.body.appendChild(document.createElement('i'));
          probe.style.color = `var(--md-sys-color-${r})`;
          return new Function(`return ${toRgb}`)()(getComputedStyle(probe).color);
        }, [role, srgb.toString()]);
        assert.deepEqual([snack.style, snack.width, snack.offset], ['solid', '4px', '3px'], `${id}: token size`);
        assert.deepEqual(snack.color, expected, `${id}: ${role} ring`);
      }
    } finally {
      await browser.close();
    }
  });
}
