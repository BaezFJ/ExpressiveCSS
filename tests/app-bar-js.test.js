// AppBar: collapse medium/large on scroll, open the related search view.
// IntersectionObserver, not a scroll listener — a scroll tick must not read
// layout. jsdom has no IntersectionObserver, so tests install a fake.

import { describe, test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import { Expressive, resetBody, window } from './setup.js';

function installIO() {
  const observers = [];
  class FakeIO {
    constructor(cb) {
      this.cb = cb;
      this.targets = [];
      observers.push(this);
    }
    observe(el) {
      this.targets.push(el);
    }
    unobserve(el) {
      this.targets = this.targets.filter((t) => t !== el);
    }
    disconnect() {
      this.targets = [];
    }
    fire(isIntersecting) {
      this.cb(
        this.targets.map((target) => ({
          target,
          isIntersecting,
          boundingClientRect: { top: isIntersecting ? 0 : -8 },
        })),
      );
    }
  }
  window.IntersectionObserver = FakeIO;
  globalThis.IntersectionObserver = FakeIO;
  return observers;
}

const mediumBar = `
  <header class="medium">
    <nav aria-label="Main">
      <h2>Title</h2>
    </nav>
  </header>`;

describe('AppBar collapse', () => {
  let observers;

  beforeEach(() => {
    resetBody();
    observers = installIO();
  });

  const { IntersectionObserver } = window;
  afterEach(() => {
    window.IntersectionObserver = globalThis.IntersectionObserver = IntersectionObserver;
  });

  test('leaving the sentinel collapses a medium bar', () => {
    document.body.innerHTML = mediumBar;
    const header = document.querySelector('header');
    const instance = Expressive.AppBar.init(header);
    assert.equal(header.classList.contains('collapsed'), false);
    assert.equal(observers.length, 1);
    observers[0].fire(false);
    assert.ok(header.classList.contains('collapsed'));
    observers[0].fire(true);
    assert.equal(header.classList.contains('collapsed'), false);
    instance.destroy();
  });

  test('a batch of entries is read from its newest', () => {
    document.body.innerHTML = mediumBar;
    const header = document.querySelector('header');
    const instance = Expressive.AppBar.init(header);
    observers[0].cb([
      { isIntersecting: false, boundingClientRect: { top: -8 } },
      { isIntersecting: true, boundingClientRect: { top: 0 } },
    ]);
    assert.equal(header.classList.contains('collapsed'), false);
    instance.destroy();
  });

  test('destroy removes the sentinel and the observer', () => {
    document.body.innerHTML = mediumBar;
    const header = document.querySelector('header');
    const instance = Expressive.AppBar.init(header);
    const sentinel = header.nextElementSibling;
    assert.ok(sentinel, 'no collapse sentinel');
    instance.destroy();
    assert.equal(header.nextElementSibling, null);
    assert.equal(Expressive.AppBar.getInstance(header), undefined);
    assert.deepEqual(observers[0].targets, []);
  });

  test('a small bar without search does not observe scroll', () => {
    document.body.innerHTML = `
      <header>
        <nav aria-label="Main"><h2>Title</h2></nav>
      </header>`;
    const header = document.querySelector('header');
    const instance = Expressive.AppBar.init(header);
    assert.equal(observers.length, 0);
    instance.destroy();
  });
});

describe('AppBar search view', () => {
  beforeEach(resetBody);

  test('focusing the search field opens the docked view', () => {
    document.body.innerHTML = `
      <header>
        <nav aria-label="Main">
          <search class="search-bar" aria-label="Search">
            <input type="search" aria-label="Search recipes" aria-controls="results" aria-expanded="false">
            <div class="search-view" id="results" hidden></div>
          </search>
        </nav>
      </header>`;
    const header = document.querySelector('header');
    const input = header.querySelector('input');
    const view = document.getElementById('results');
    const instance = Expressive.AppBar.init(header);
    input.dispatchEvent(new window.Event('focus', { bubbles: true }));
    assert.equal(view.hidden, false);
    assert.equal(input.getAttribute('aria-expanded'), 'true');
    instance.destroy();
  });

  test('destroy hides the docked view it showed and restores aria-expanded', () => {
    document.body.innerHTML = `
      <header>
        <nav aria-label="Main">
          <search class="search-bar" aria-label="Search">
            <input type="search" aria-label="Search recipes" aria-controls="results">
            <div class="search-view" id="results" hidden></div>
          </search>
        </nav>
      </header>`;
    const header = document.querySelector('header');
    const input = header.querySelector('input');
    const view = document.getElementById('results');
    const instance = Expressive.AppBar.init(header);
    input.dispatchEvent(new window.Event('focus', { bubbles: true }));
    assert.equal(view.hidden, false);
    instance.destroy();
    assert.equal(view.hidden, true);
    assert.equal(input.hasAttribute('aria-expanded'), false);
  });

  test('finds the view by id inside a shadow root', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <header>
        <nav aria-label="Main">
          <search class="search-bar" aria-label="Search">
            <input type="search" aria-label="Search" aria-controls="shadow-results">
          </search>
        </nav>
      </header>
      <div class="search-view" id="shadow-results" hidden></div>`;
    const header = root.querySelector('header');
    const view = root.getElementById('shadow-results');
    const instance = Expressive.AppBar.init(header);
    try {
      header.querySelector('input').dispatchEvent(new window.Event('focus', { bubbles: true }));
      assert.equal(view.hidden, false);
    } finally {
      instance.destroy();
    }
  });

  const mountFullScreen = () => {
    document.body.innerHTML = `
      <header>
        <nav aria-label="Main">
          <search class="search-bar" aria-label="Search">
            <input type="search" aria-label="Search" aria-controls="search-full">
          </search>
        </nav>
      </header>
      <dialog class="search-view full-screen" id="search-full" aria-label="Search"></dialog>`;
    const header = document.querySelector('header');
    return { input: header.querySelector('input'), view: document.getElementById('search-full'), instance: Expressive.AppBar.init(header) };
  };
  const keydown = (input, key, init = {}) =>
    input.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));

  test('tabbing onto the field does not open a full-screen dialog view', () => {
    const { input, view, instance } = mountFullScreen();
    try {
      input.dispatchEvent(new window.Event('focus', { bubbles: true }));
      assert.equal(view.open, false, 'focus alone is not a request to take over the page (WCAG 3.2.1)');
    } finally {
      instance.destroy();
    }
  });

  for (const [how, open] of [
    ['a click', (input) => input.click()],
    ['Enter', (input) => keydown(input, 'Enter')],
    ['ArrowDown', (input) => keydown(input, 'ArrowDown')],
  ]) {
    test(`${how} on the field opens a full-screen dialog view`, () => {
      const { input, view, instance } = mountFullScreen();
      try {
        open(input);
        assert.equal(view.open, true);
      } finally {
        instance.destroy();
      }
    });
  }

  test('ArrowDown or Enter with Alt, Ctrl or Meta stays the browser\'s', () => {
    const { input, view, instance } = mountFullScreen();
    try {
      for (const name of ['ArrowDown', 'Enter']) {
        for (const init of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }]) {
          assert.equal(keydown(input, name, init), true, `${name} is not claimed`);
          assert.equal(view.open, false);
        }
      }
    } finally {
      instance.destroy();
    }
  });

  test('an Enter that confirms an IME composition does not open the view', () => {
    const { input, view, instance } = mountFullScreen();
    try {
      keydown(input, 'Enter', { isComposing: true });
      keydown(input, 'Enter', { keyCode: 229 });
      keydown(input, 'a');
      assert.equal(view.open, false);
    } finally {
      instance.destroy();
    }
  });
});

describe('AppBar hide on scroll', () => {
  beforeEach(resetBody);

  const scrollTo = (y) => {
    Object.defineProperty(window, 'scrollY', { configurable: true, value: y });
    window.dispatchEvent(new window.Event('scroll'));
  };

  function mount() {
    scrollTo(0);
    document.body.innerHTML = `
      <header class="hide-on-scroll">
        <nav aria-label="Main"><h2>Title</h2></nav>
      </header>`;
    const header = document.querySelector('header');
    Object.defineProperty(header, 'offsetHeight', { configurable: true, value: 64 });
    return { header, instance: Expressive.AppBar.init(header) };
  }

  test('scrolling down past the bar hides it and scrolling up shows it', () => {
    const { header, instance } = mount();
    try {
      scrollTo(40);
      assert.equal(header.classList.contains('scrolled-off'), false, 'hidden within its own height');
      scrollTo(200);
      assert.ok(header.classList.contains('scrolled-off'));
      scrollTo(200);
      assert.ok(header.classList.contains('scrolled-off'), 'an unchanged position keeps the state');
      scrollTo(150);
      assert.equal(header.classList.contains('scrolled-off'), false);
    } finally {
      instance.destroy();
    }
  });

  test('destroy shows the bar and stops listening', () => {
    const { header, instance } = mount();
    scrollTo(200);
    instance.destroy();
    assert.equal(header.classList.contains('scrolled-off'), false);
    scrollTo(400);
    assert.equal(header.classList.contains('scrolled-off'), false);
  });

  test('AutoInit starts a small bar that hides on scroll', () => {
    const { header, instance } = mount();
    instance.destroy();
    Expressive.AutoInit(document.body);
    assert.ok(Expressive.AppBar.getInstance(header));
    Expressive.AppBar.getInstance(header).destroy();
  });

  test('a bar without the class ignores scroll', () => {
    scrollTo(0);
    document.body.innerHTML = `<header><nav aria-label="Main"><h2>Title</h2></nav></header>`;
    const header = document.querySelector('header');
    const instance = Expressive.AppBar.init(header);
    scrollTo(400);
    assert.equal(header.classList.contains('scrolled-off'), false);
    instance.destroy();
  });
});
