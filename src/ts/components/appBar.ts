import { Component, BaseOptions } from '../core/component';
import { Utils, restoreAttribute } from '../core/utils';

const _defaults: BaseOptions = {};
// Keys that open a full-screen search view from its field.
const OPEN_KEYS = ['Enter', 'ArrowDown'];
/** Whether a key opens the view. Alt, Ctrl and Meta stay the browser's, and a composing key the IME's. */
const opensSearch = (e: KeyboardEvent) => OPEN_KEYS.includes(e.key) && Utils.plainKey(e) && !Utils.isComposing(e);

/**
 * Collapse medium/large flexible app bars on scroll, and open the related
 * search view when the search field in a search app bar is selected.
 *
 * Observation is IntersectionObserver on a sentinel after the header.
 * A scroll listener would re-enter layout on every tick; this does not.
 */
export class AppBar extends Component<BaseOptions> {
  private _observer: IntersectionObserver | null = null;
  private _sentinel: HTMLElement | null = null;
  private _input: HTMLInputElement | null = null;
  private _view: HTMLElement | null = null;
  // The docked view's state before the first open, for destroy() to restore.
  private _restore: { hidden: HTMLElement['hidden']; expanded: string | null } | null = null;

  private _lastY = 0;

  constructor(el: HTMLElement, options: Partial<BaseOptions>) {
    super(el, options);
    this._setupCollapse();
    this._setupSearch();
    this._setupHide();
  }

  static get defaults(): BaseOptions {
    return _defaults;
  }

  static key = 'Expressive_AppBar';

  destroy() {
    this._observer?.disconnect();
    this._observer = null;
    this._sentinel?.remove();
    this._sentinel = null;
    if (this._restore) {
      this._view.hidden = this._restore.hidden;
      restoreAttribute(this._input, 'aria-expanded', this._restore.expanded);
      this._restore = null;
    }
    this.el.classList.remove('collapsed', 'scrolled-off');
    super.destroy();
  }

  // Hiding needs the scroll direction, which no observer reports, so this one
  // listens to scroll. It is passive and reads only scrollY and the header's
  // height. shortcut: follows the window's scroll, so a bar in a scaffold,
  // whose pane scrolls instead, stays shown.
  private _setupHide() {
    if (!this.el.classList.contains('hide-on-scroll')) return;
    this._lastY = window.scrollY;
    window.addEventListener('scroll', this._onScroll, { passive: true, signal: this._events.signal });
  }

  private _onScroll = () => {
    const y = window.scrollY;
    if (y === this._lastY) return;
    const down = y > this._lastY;
    this._lastY = y;
    // Within the bar's own height of the top there is nothing to make room for.
    this.el.classList.toggle('scrolled-off', down && y > this.el.offsetHeight);
  };

  private _setupCollapse() {
    if (!this.el.classList.contains('medium') && !this.el.classList.contains('large')) {
      return;
    }
    // Collapsing shrinks the header, and scroll anchoring then scrolls the page
    // back by the height it lost. The sentinel follows the header, so it moves
    // with the page and that correction cannot bring it back into view. It sits
    // 64px, the small bar's height, above the header's bottom edge. An expanded
    // bar therefore collapses once the page has scrolled by the height that
    // collapsing removes, and a collapsed bar expands when the page is back at
    // its top. Zero height and no margins keep it out of the layout.
    this._sentinel = document.createElement('span');
    this._sentinel.setAttribute('aria-hidden', 'true');
    this._sentinel.style.cssText =
      'display:block;height:0;position:relative;top:-64px;pointer-events:none;visibility:hidden';
    this.el.insertAdjacentElement('afterend', this._sentinel);
    this._observer = new IntersectionObserver(this._onIntersect);
    this._observer.observe(this._sentinel);
  }

  private _onIntersect = (entries: IntersectionObserverEntry[]) => {
    // The newest: a busy frame can queue several.
    const entry = entries.at(-1);
    if (!entry) return;
    // Collapse only when the sentinel has gone above the pinned header. A
    // sentinel below the viewport would move back into view as the bar shrank,
    // and the bar would switch sizes on every frame.
    this.el.classList.toggle(
      'collapsed',
      !entry.isIntersecting && entry.boundingClientRect.top < this.el.getBoundingClientRect().top
    );
  };

  private _setupSearch() {
    this._input = this.el.querySelector('input[type="search"]');
    if (!this._input) return;

    const id = this._input.getAttribute('aria-controls');
    this._view = (id && Utils.getElementById(this.el, id)) || this.el.querySelector('.search-view');
    if (!this._view) return;

    const { signal } = this._events;
    this._input.addEventListener('focus', this._onSearchFocus, { signal });
    this._input.addEventListener('click', this._openSearch, { signal });
    this._input.addEventListener('keydown', this._onSearchKeydown, { signal });
  }

  // A docked view opens on focus, like a combobox popup. A full-screen
  // dialog takes over the page, so reaching the field with Tab only focuses
  // it (WCAG 3.2.1); a click, Enter or ArrowDown opens it.
  private _onSearchFocus = () => {
    if (!(this._view instanceof HTMLDialogElement)) this._openSearch();
  };

  private _onSearchKeydown = (e: KeyboardEvent) => {
    if (!opensSearch(e) || !(this._view instanceof HTMLDialogElement)) return;
    e.preventDefault();
    this._openSearch();
  };

  private _openSearch = () => {
    if (this._view instanceof HTMLDialogElement) {
      if (!this._view.open) this._view.showModal();
      return;
    }
    this._restore ??= { hidden: this._view.hidden, expanded: this._input.getAttribute('aria-expanded') };
    this._view.hidden = false;
    this._input.setAttribute('aria-expanded', 'true');
  };
}
