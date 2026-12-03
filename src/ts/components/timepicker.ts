import { Utils, controllerFor, pickerFooter, svgNode } from '../core/utils';
import { Component, BaseOptions, I18nOptions } from '../core/component';
import { DisplayPlugin, createDisplayPlugin, hideModal } from '../plugins/modalDisplayPlugin';

export type Views = 'hours' | 'minutes';

/** The clock's fields, in the order they appear. */
const UNITS = ['hours', 'minutes', 'seconds'] as const;
type Unit = (typeof UNITS)[number];

/** How far each key moves a field, wrapping round. */
const STEPS: Record<string, number> = { ArrowUp: 1, ArrowDown: -1, PageUp: 5, PageDown: -5 };
/** Whether a key steps a field. Alt, Ctrl and Meta stay the browser's. */
const isStepKey = (e: KeyboardEvent) => e.key in STEPS && Utils.plainKey(e);

/** A 12-hour time's hour of the day, 0 to 23. */
const dayHour = (hours: number, pm: boolean) => (hours % 12) + (pm ? 12 : 0);

/** Each field's length in seconds and how many values it has. */
const SPANS: Record<Unit, [number, number]> = { hours: [3600, 24], minutes: [60, 60], seconds: [1, 60] };

/**
 * The hour at a position on the 24-hour dial, 0 to 12 from the top: the
 * inner ring holds 1 to 12, the outer 13 to 23 and 00.
 */
const ringHour = (position: number, inner: boolean) => {
  const hour = (position % 12) + (inner ? 0 : 12);
  return hour % 12 ? hour : 12 - hour;
};

/** The last second of the day. */
const DAY_END = 24 * 3600 - 1;

/** A clock number as two digits. */
const pad2 = (n: number) => String(n).padStart(2, '0');

/**
 * The hour on the 24-hour clock, minute and second of a written time such as
 * '14:30', '02:30:45 PM' or 'now'. A missing part reads as 0.
 */
function readTime(text: string, fromNow: number): [number, number, number] {
  const upper = text.trim().toUpperCase();
  if (upper.split(':')[0] === 'NOW') {
    const now = new Date(+new Date() + fromNow);
    return [now.getHours(), now.getMinutes(), now.getSeconds()];
  }
  const period = /AM|PM/.exec(upper)?.[0];
  const parts = upper.replace(/AM|PM/, '').split(':');
  const [hours, minutes, seconds] = [0, 1, 2].map((i) => +parts[i] || 0);
  // A written AM or PM fixes the hour on either clock: "03:30 PM" is 15:30
  // on a 24-hour clock too.
  return [period ? dayHour(hours, period === 'PM') : hours, minutes, seconds];
}

/** Seconds since midnight for an hour, minute and second. */
const daySeconds = ([hours, minutes, seconds]: number[]) => hours * 3600 + minutes * 60 + seconds;

/**
 * With a `lang` on or around the input, whether that language tells the
 * time on a 12-hour clock.
 */
function localeClock(el: Element): Partial<TimepickerOptions> {
  const locale = Utils.locale(el);
  if (!locale) return {};
  const cycle = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hourCycle;
  return { twelveHour: cycle === 'h11' || cycle === 'h12' };
}

export interface TimepickerOptions extends BaseOptions {
  /**
   * Radius of the clock face in pixels.
   * @default 135
   */
  dialRadius: number;
  /**
   * Radius in pixels of the ring the minute ticks sit on, and the 12-hour
   * ticks or the 24-hour clock's 13 to 00.
   * @default 105
   */
  outerRadius: number;
  /**
   * Radius in pixels of the 24-hour clock's inner ring, 1 to 12.
   * @default 70
   */
  innerRadius: number;
  /**
   * Radius in pixels of each tick, and of the circle at the hand's end.
   * @default 20
   */
  tickRadius: number;
  /**
   * Milliseconds the switch between the hours and minutes views takes.
   * @default 350
   */
  duration: number;
  /**
   * The element, or a selector for it, to append the picker to. Without one
   * the picker is appended to the input's parent.
   * @default null
   */
  container: HTMLElement | string | null;
  /**
   * Show the clear button in the Timepicker.
   * @default false
   */
  showClearBtn: boolean;
  /**
   * Write the time to the input as soon as a minute is chosen on the dial,
   * with no Cancel and Ok buttons. A modal picker always turns it off.
   * @default true
   */
  autoSubmit: boolean;
  /**
   * The time shown while the input is empty: 'now', or a time such as
   * '13:14' or '01:14 PM'.
   * @default 'now'
   */
  defaultTime: string;
  /**
   * Milliseconds added to the current time wherever a time reads 'now'.
   * @default 0
   */
  fromNow: number;
  i18n: Partial<I18nOptions & { hours: string; minutes: string; seconds: string }>;
  /**
   * Use 12 hour AM/PM clock instead of 24 hour clock.
   * @default true, or the clock the input's `lang` uses
   */
  twelveHour: boolean;
  /**
   * Add a seconds field after the minutes, and write `HH:MM:SS`. The dial
   * still sets hours and minutes only.
   * @default false
   */
  showSeconds: boolean;
  /**
   * The earliest time a person can choose, as 24-hour `'HH:MM'` or
   * `'HH:MM:SS'`. Without `showSeconds` it rounds up to a whole minute.
   * @default null
   */
  minTime: string | null;
  /**
   * The latest time a person can choose, as 24-hour `'HH:MM'` or
   * `'HH:MM:SS'`. Without `showSeconds` it rounds down to a whole minute.
   * @default null
   */
  maxTime: string | null;
  /**
   * Vibrate briefly each time the dragged hand reaches a new value, on
   * devices that support it.
   * @default true
   */
  vibrate: boolean;
  /**
   * Called when a pointer lets go of the hand on an allowed hour or minute,
   * with the hour as the clock shows it.
   * @default null
   */
  onSelect: (hour: number, minute: number) => void;
  /**
   * Called when a click or Enter on the input opens the picker.
   * @default null
   */
  onInputInteraction: (() => void) | null;
  /**
   * Called after Ok writes the time to the input.
   * @default null
   */
  onDone: (() => void) | null;
  /**
   * Called when the picker is cancelled, by Cancel or by dismissing the
   * modal. The input keeps its value.
   * @default null
   */
  onCancel: (() => void) | null;
  /**
   * Display plugin: 'docked' for a popover under the input, or 'modal' for a
   * dialog with Cancel and Ok. A modal picker writes the input only on Ok,
   * so it clears `autoSubmit`.
   */
  displayPlugin: string;
  /** Options for the docked display; the modal display takes none. */
  displayPluginOptions: object;
}

const _defaults: TimepickerOptions = {
  dialRadius: 135,
  outerRadius: 105,
  innerRadius: 70,
  tickRadius: 20,
  duration: 350,
  container: null,
  defaultTime: 'now',
  fromNow: 0,
  showClearBtn: false,
  autoSubmit: true,
  i18n: {
    cancel: 'Cancel',
    clear: 'Clear',
    done: 'Ok',
    hours: 'Hours',
    minutes: 'Minutes',
    seconds: 'Seconds'
  },
  twelveHour: true,
  showSeconds: false,
  minTime: null,
  maxTime: null,
  vibrate: true,
  onSelect: null,
  onInputInteraction: null,
  onDone: null,
  onCancel: null,
  displayPlugin: null,
  displayPluginOptions: null,
};

export class Timepicker extends Component<TimepickerOptions> {
  declare el: HTMLInputElement;
  id: string;
  containerEl: HTMLElement;
  plate: HTMLElement;
  digitalClock: HTMLElement;
  inputHours: HTMLInputElement;
  inputMinutes: HTMLInputElement;
  /** The seconds field, or null without `showSeconds`. */
  inputSeconds: HTMLInputElement | null;
  x0: number;
  y0: number;
  moved: boolean;
  /** Which pointer is dragging the clock hand; a second finger is ignored. */
  private _dragPointerId: number | null = null;
  /** Removes the document listeners of the drag in progress. */
  private _drag: AbortController | null = null;
  dx: number;
  dy: number;
  currentView: Views;
  hand: SVGElement;
  minutesView: HTMLElement;
  hours: number;
  minutes: number;
  seconds: number;
  /** The selected time as the clock shows it. On a 12-hour clock `amOrPm` says which half of the day. */
  time: string;
  /**
   * Which half of the day the time is in. Only a twelve-hour clock keeps it
   * up to date.
   * @default 'PM'
   */
  amOrPm: 'AM' | 'PM';
  static _template: string;
  /** Whether this device exposes the Vibration API at all. */
  canVibrate: boolean;
  _canvas: HTMLElement;
  hoursView: HTMLElement;
  spanAmPm: HTMLSpanElement;
  footer: HTMLElement;
  private _amBtn: HTMLButtonElement;
  private _pmBtn: HTMLButtonElement;
  bg: Element;
  g: Element;
  toggleViewTimer: ReturnType<typeof setTimeout>;
  vibrateTimer: ReturnType<typeof setTimeout>;
  private _autoSubmitTimer: ReturnType<typeof setTimeout>;
  /** Clear was pressed in a picker that writes on Ok. */
  private _clearPending = false;
  private _clockResetTimer: ReturnType<typeof setTimeout>;
  private displayPlugin: DisplayPlugin;
  /** Whether the dial (ticks + SVG + AM/PM buttons) has been built yet. */
  private _clockBuilt = false;
  /** Whether the pointer last pointed at a value outside the range. */
  private _handRefused = false;
  /** The first and last allowed second of the day. */
  private _limits: [number, number] = [0, DAY_END];
  /** What _updateRanges last drew from, so a drag within one tick redraws nothing. */
  private _rangesKey = '';

  constructor(el: HTMLInputElement, options: Partial<TimepickerOptions>) {
    super(el, { ...localeClock(el), ...options });
    // A modal clock writes on Ok, so it has the buttons.
    this.options.autoSubmit &&= this.options.displayPlugin !== 'modal';
    this.id = Utils.guid();
    this._readLimits();
    this._insertHTMLIntoDOM();
    this._setupVariables();
    this._setupEventHandlers();
    // The dial is ~40 elements (12 or 24 hour ticks, 12 minute ticks, the SVG
    // hand and the AM/PM buttons) and is built by _ensureClockBuilt() rather
    // than here - see _pickerSetup for when that first happens.
    this._pickerSetup();

    this.displayPlugin = createDisplayPlugin(this.options.displayPlugin, this.el, this.containerEl, this.options.displayPluginOptions, this.cancel);
  }

  static get defaults(): TimepickerOptions {
    return _defaults;
  }

  static key = 'Expressive_Timepicker';

  destroy() {
    clearTimeout(this._autoSubmitTimer);
    clearTimeout(this.toggleViewTimer);
    clearTimeout(this.vibrateTimer);
    this._cancelClockReset();
    // Drag handlers live on the document while the clock hand is held; if the
    // component is destroyed mid-drag they would otherwise outlive it.
    this._drag?.abort();
    this.displayPlugin?.destroy();
    this.containerEl.remove();
    super.destroy();
  }

  _setupEventHandlers() {
    const { signal } = this._events;
    this.el.addEventListener('click', this._handleInputClick, { signal });
    this.el.addEventListener('keydown', this._handleInputKeydown, { signal });
    this.plate.addEventListener('pointerdown', this._handleClockClickStart);
    this.digitalClock.addEventListener('input', this._inputFromTextField, { signal });
    this.digitalClock.addEventListener('keydown', this._handleDigitalKeydown, { signal });
    this.containerEl.addEventListener('pointerdown', this._keepTime, { capture: true, signal });
    this.containerEl.addEventListener('keydown', this._keepTime, { capture: true, signal });
    this.inputHours.addEventListener('focus', () => this.showView('hours'));
    this.inputHours.addEventListener('focusout', () => this.formatHours());
    this.inputMinutes.addEventListener('focus', () => this.showView('minutes'));
    this.inputMinutes.addEventListener('focusout', () => this.formatMinutes());
    this.inputSeconds?.addEventListener('focusout', () => this.formatSeconds());
  }

  _handleInputClick = () => {
    this._updateTimeFromInput();
    // Before focus(): focusing inputHours fires the handler that calls
    // showView, and an already-focused input fires nothing at all.
    this._ensureClockBuilt();
    if (this.displayPlugin) this.displayPlugin.show();
    this.inputHours.focus();
    if (typeof this.options.onInputInteraction === 'function') this.options.onInputInteraction.call(this);
  };

  _handleInputKeydown = Utils.ignoringComposition((e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      this._handleInputClick();
    }
  });

  _handleClockClickStart = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    this._ensureClockBuilt();
    const clockPlateBR = this.plate.getBoundingClientRect();
    const offset = { x: clockPlateBR.left, y: clockPlateBR.top };

    this.x0 = offset.x + this.options.dialRadius;
    this.y0 = offset.y + this.options.dialRadius;
    this.moved = false;
    this._dragPointerId = e.pointerId;
    this.dx = e.clientX - this.x0;
    this.dy = e.clientY - this.y0;

    this.setHand(this.dx, this.dy, false);
    // The hand follows the pointer anywhere on the page while it is held.
    // `pointercancel` ends the drag the same way `pointerup` does: without it
    // these document listeners outlived a cancelled touch, because the
    // `touchend` pair this replaced had no `touchcancel` companion.
    this._drag?.abort();
    this._drag = controllerFor(this.el);
    const { signal } = this._drag;
    document.addEventListener('pointermove', this._handleDocumentClickMove, { signal });
    document.addEventListener('pointerup', this._handleDocumentClickEnd, { signal });
    document.addEventListener('pointercancel', this._handleDocumentClickCancel, { signal });
  };

  _handleDocumentClickMove = (e: PointerEvent) => {
    if (e.pointerId !== this._dragPointerId) return;
    e.preventDefault();
    const x = e.clientX - this.x0;
    const y = e.clientY - this.y0;
    this.moved = true;
    this.setHand(x, y, false);
  };

  _handleDocumentClickEnd = (e: PointerEvent) => {
    if (e.pointerId !== this._dragPointerId) return;
    this._dragPointerId = null;
    e.preventDefault();
    this._drag.abort();
    const x = e.clientX - this.x0;
    const y = e.clientY - this.y0;
    if (this.moved && x === this.dx && y === this.dy) {
      this.setHand(x, y);
    }
    // A release on a disabled tick is no choice at all.
    if (!this._handRefused) this._chooseHand();
  };

  /** Take the value under the hand: move on to the minutes, or submit. */
  private _chooseHand() {
    if (this.currentView === 'hours') {
      this.inputMinutes.focus();
      this.showView('minutes', this.options.duration / 2);
    } else {
      clearTimeout(this._autoSubmitTimer);
      this._autoSubmitTimer = setTimeout(() => {
        this._autoSubmitTimer = null;
        if (this.options.autoSubmit) this.done();
      }, this.options.duration / 2);
    }

    const { hours, minutes } = this;
    this._notify('select', this.options.onSelect, { args: [hours, minutes], detail: { hours, minutes }, current: () => this.hours === hours && this.minutes === minutes });
  }

  /**
   * A cancelled pointer is not a completed selection. The browser or the OS
   * took the gesture over, so this only lets go of the drag - it must not run
   * the pointer-up path, which advances hours to minutes, fires `onSelect`,
   * and under `autoSubmit` closes the picker on a time the user never chose.
   */
  _handleDocumentClickCancel = (e: PointerEvent) => {
    if (e.pointerId !== this._dragPointerId) return;
    this._dragPointerId = null;
    this.moved = false;
    this._drag.abort();
  };

  /**
   * Read `minTime` and `maxTime` as seconds of the day. Without a seconds
   * field the picker writes whole minutes, so the bounds round inward to a
   * whole minute: `maxTime` takes in every second of its minute, and the
   * hidden seconds never clamp.
   */
  private _readLimits() {
    const { minTime, maxTime, showSeconds, fromNow } = this.options;
    const read = (time: string | null, fallback: number) => (time ? daySeconds(readTime(time, fromNow)) : fallback);
    let [min, max] = [read(minTime, 0), read(maxTime, DAY_END)];
    if (!showSeconds) [min, max] = [Math.ceil(min / 60) * 60, Math.floor(max / 60) * 60 + 59];
    if (min > max) return console.warn('Timepicker ignored minTime and maxTime: minTime is after maxTime.', this.el);
    this._limits = [min, max];
  }

  _insertHTMLIntoDOM() {
    const template = document.createElement('template');
    template.innerHTML = Timepicker._template.trim();

    this.containerEl = <HTMLElement>template.content.firstChild;
    this.containerEl.id = 'container-' + this.id;

    const optEl = this.options.container;
    const containerEl = typeof optEl === 'string' ? Utils.querySelector(this.el, optEl) : optEl;

    if (containerEl) {
      containerEl.append(this.containerEl);
    } else {
      this.el.parentElement.appendChild(this.containerEl);
    }
  }

  _setupVariables() {
    this.currentView = 'hours';
    // `navigator.webkitVibrate` never shipped in any browser - the probe it
    // came from was folklore. A plain feature check is the whole of it.
    this.canVibrate = typeof navigator.vibrate === 'function';
    this._canvas = this.containerEl.querySelector('.timepicker-canvas');
    this.plate = this.containerEl.querySelector('.timepicker-plate');
    this.digitalClock = this.containerEl.querySelector('.timepicker-display-column');
    this.hoursView = this.containerEl.querySelector('.timepicker-hours');
    this.minutesView = this.containerEl.querySelector('.timepicker-minutes');
    this.inputHours = this.containerEl.querySelector('.timepicker-input-hours');
    this.inputMinutes = this.containerEl.querySelector('.timepicker-input-minutes');
    this.inputSeconds = this.containerEl.querySelector('.timepicker-input-seconds');
    if (!this.options.showSeconds) this._removeSecondsField();
    // The fields are spin buttons: the arrows step them, and the hour and
    // minute fields move the hand.
    for (const unit of this._units()) {
      const [min, max] = this._bounds(unit);
      const attributes = { role: 'spinbutton', 'aria-valuemin': min, 'aria-valuemax': max, 'aria-label': this.options.i18n[unit] };
      Object.entries(attributes).forEach(([name, value]) => this._input(unit).setAttribute(name, String(value)));
    }
    this.spanAmPm = this.containerEl.querySelector('.timepicker-span-am-pm');
    this.footer = this.containerEl.querySelector('.timepicker-footer');
    this.amOrPm = 'PM';
  }

  private _removeSecondsField() {
    this.containerEl.querySelectorAll('.timepicker-seconds-divider, .timepicker-input-seconds-wrapper').forEach((el) => el.remove());
    this.inputSeconds = null;
  }

  private _input(unit: Unit): HTMLInputElement | null {
    return { hours: this.inputHours, minutes: this.inputMinutes, seconds: this.inputSeconds }[unit];
  }

  /** The units that have a field. */
  private _units(): Unit[] {
    return UNITS.filter((unit) => this._input(unit));
  }

  /** Which unit's field `target` is, if any. */
  private _unitOf(target: EventTarget): Unit | undefined {
    return this._units().find((unit) => this._input(unit) === target);
  }

  _pickerSetup() {
    pickerFooter(this.footer, this.options, 'timepicker-clear', this.clear, this.confirm, this.cancel);

    this._updateTimeFromInput();

    // With a docked display the container is `visibility: hidden` until
    // show(), so the dial can wait for the first interaction. Without one it
    // is on screen from the moment it is inserted and has to be ready now.
    if (!this.options.displayPlugin) this.showView('hours');
  }

  /**
   * Build the dial, once. Cheap to call repeatedly - every entry point that
   * touches the clock calls it first, so the picker cannot be interacted with
   * before it exists.
   */
  private _ensureClockBuilt() {
    if (this._clockBuilt) return;
    this._clockBuilt = true;
    this._clockSetup();
    // Applies the AM/PM state _updateTimeFromInput worked out before the
    // buttons existed.
    this._updateAmPmView();
    this._updateRanges();
  }

  _clockSetup() {
    if (this.options.twelveHour) {
      this._amBtn = document.createElement('button');
      this._amBtn.type = 'button';
      this._amBtn.classList.add('am-btn');
      this._amBtn.innerText = 'AM';
      this._amBtn.addEventListener('click', this._handleAmPmClick);
      this.spanAmPm.appendChild(this._amBtn);
      this._pmBtn = document.createElement('button');
      this._pmBtn.type = 'button';
      this._pmBtn.classList.add('pm-btn');
      this._pmBtn.innerText = 'PM';
      this._pmBtn.addEventListener('click', this._handleAmPmClick);
      this.spanAmPm.appendChild(this._pmBtn);
    }
    this._buildHoursView();
    this._buildMinutesView();
    this._buildSVGClock();
  }

  _buildSVGClock() {
    const dialRadius = this.options.dialRadius;
    const tickRadius = this.options.tickRadius;
    const diameter = dialRadius * 2;
    // The ticks, hand and pointer math all centre on dialRadius, so the
    // painted face has to be the same size or the hand sits off centre.
    this.plate.style.width = this.plate.style.height = diameter + 'px';
    const svg = svgNode('svg', { class: 'timepicker-svg', width: String(diameter), height: String(diameter) });
    const g = svgNode('g', { transform: `translate(${dialRadius},${dialRadius})` });
    const bearing = svgNode('circle', { class: 'timepicker-canvas-bearing', cx: '0', cy: '0', r: '4' });
    const hand = svgNode('line', { x1: '0', y1: '0' });
    const bg = svgNode('circle', { class: 'timepicker-canvas-bg', r: String(tickRadius) });
    g.appendChild(hand);
    g.appendChild(bg);
    g.appendChild(bearing);
    svg.appendChild(g);
    this._canvas.appendChild(svg);
    this.hand = hand;
    this.bg = bg;
    this.g = g;
  }

  _buildHoursView() {
    if (this.options.twelveHour) {
      for (let i = 1; i < 13; i += 1) {
        const radian = (i / 6) * Math.PI;
        const radius = this.options.outerRadius;
        this._buildHoursTick(i, radian, radius);
      }
    } else {
      for (let i = 0; i < 24; i += 1) {
        const radian = (i / 6) * Math.PI;
        const inner = i > 0 && i < 13;
        const radius = inner ? this.options.innerRadius : this.options.outerRadius;
        this._buildHoursTick(i, radian, radius);
      }
    }
  }

  _buildHoursTick(i: number, radian: number, radius: number) {
    this._placeTick(this.hoursView, radian, radius, i === 0 ? '00' : i.toString());
  }

  _buildMinutesView() {
    for (let i = 0; i < 60; i += 5) {
      const radian = (i / 30) * Math.PI;
      this._placeTick(this.minutesView, radian, this.options.outerRadius, pad2(i));
    }
  }

  private _placeTick(view: HTMLElement, radian: number, radius: number, text: string) {
    const tick = document.createElement('div');
    tick.classList.add('timepicker-tick');
    tick.style.left =
      this.options.dialRadius + Math.sin(radian) * radius - this.options.tickRadius + 'px';
    tick.style.top =
      this.options.dialRadius - Math.cos(radian) * radius - this.options.tickRadius + 'px';
    tick.textContent = text;
    view.appendChild(tick);
  }

  _handleAmPmClick = (e: MouseEvent) => {
    this._handleAmPmInteraction(<HTMLElement>e.target);
  };

  _handleAmPmInteraction = (e: HTMLElement) => {
    this.amOrPm = e.classList.contains('am-btn') ? 'AM' : 'PM';
    this._updateAmPmView();
    this._afterChange();
    this.resetClock(null);
  }

  _updateAmPmView() {
    // _updateTimeFromInput settles amOrPm before the dial is built; the
    // buttons pick the state up in _ensureClockBuilt.
    if (!this._amBtn || !this._pmBtn) return;
    this._amBtn.setAttribute('aria-pressed', String(this.amOrPm === 'AM'));
    this._pmBtn.setAttribute('aria-pressed', String(this.amOrPm === 'PM'));
    this._amBtn.classList.toggle('outlined', this.amOrPm !== 'AM');
    this._pmBtn.classList.toggle('outlined', this.amOrPm !== 'PM');
    if (this.options.twelveHour) {
      if (this.amOrPm === 'PM') {
        this._amBtn.classList.remove('filled');
        this._pmBtn.classList.add('filled');
      } else if (this.amOrPm === 'AM') {
        this._amBtn.classList.add('filled');
        this._pmBtn.classList.remove('filled');
      }
    }
  }

  _updateTimeFromInput() {
    this._clearPending = false;
    this._cancelClockReset();
    const [hours, minutes, seconds] = readTime(`${this.el.value || this.options.defaultTime || ''}`, this.options.fromNow);
    [this.minutes, this.seconds] = [minutes, seconds];
    this._setHours24(hours);
    this._clamp();
    this._writeFields();
    this._updateAmPmView();
    this._updateRanges();
  }

  /** Show the time in every field but `except`, which the person is typing in. */
  private _writeFields(except?: HTMLInputElement) {
    this._units().forEach((unit) => {
      if (this._input(unit) !== except) this._input(unit).value = pad2(this[unit]);
    });
  }

  /** After a change to the time: keep it in range and update what depends on it. */
  private _afterChange(except?: HTMLInputElement) {
    if (this._clamp()) this._writeFields(except);
    this._updateRanges();
  }

  /**
   * Give each field the allowed range of values, and disable a period with
   * no allowed time.
   */
  private _updateRanges() {
    // Without limits every value is allowed, whatever the time.
    const unlimited = this._limits[0] === 0 && this._limits[1] === DAY_END;
    const key = `${this._limits}|${this._clockBuilt}|${unlimited || this._time()}`;
    if (key === this._rangesKey) return;
    this._rangesKey = key;
    for (const unit of this._units()) {
      const [min, max] = this._range(unit);
      this._input(unit).setAttribute('aria-valuemin', String(min));
      this._input(unit).setAttribute('aria-valuemax', String(max));
    }
    const [first, last] = this._dayRange('hours');
    if (this._amBtn) [this._amBtn.disabled, this._pmBtn.disabled] = [first > 11, last < 12];
    this._disableTicks(this.hoursView, 'hours');
    this._disableTicks(this.minutesView, 'minutes');
  }

  /** Mark the ticks of a dial view that are outside the range. */
  private _disableTicks(view: HTMLElement, unit: Unit) {
    view.querySelectorAll('.timepicker-tick').forEach((tick) => {
      tick.classList.toggle('is-disabled', !this._allows(unit, Number(tick.textContent)));
    });
  }

  /** The hour on the 24-hour clock, setting AM or PM on a 12-hour one. */
  private _setHours24(hour: number): void {
    if (!this.options.twelveHour) return void (this.hours = hour);
    this.amOrPm = hour >= 12 ? 'PM' : 'AM';
    this.hours = hour % 12 || 12;
    this._updateAmPmView();
  }

  /** The time as seconds of the day. */
  private _time() {
    return daySeconds([this._dayValue('hours', this.hours), this.minutes, this.seconds]);
  }

  /** Move the time to the nearest allowed time, and say whether it moved. */
  private _clamp() {
    const time = this._time();
    const clamped = Math.min(Math.max(time, this._limits[0]), this._limits[1]);
    if (clamped === time) return false;
    this._setHours24(Math.floor(clamped / 3600));
    [this.minutes, this.seconds] = [Math.floor(clamped / 60) % 60, clamped % 60];
    return true;
  }

  /**
   * Switch the dial to hours or minutes, building it first if needed. With a
   * `delay` in milliseconds the hand fades out and moves to the new view's
   * value after it.
   */
  showView = (view: Views, delay: number = null) => {
    this._ensureClockBuilt();
    const isHours = view === 'hours',
      nextView = isHours ? this.hoursView : this.minutesView,
      hideView = isHours ? this.minutesView : this.hoursView;
    this.currentView = view;

    hideView.classList.add('timepicker-dial-out');

    nextView.style.visibility = 'visible';
    nextView.classList.remove('timepicker-dial-out');

    this.resetClock(delay);
    // The outgoing view stays visible until its fade-out has run.
    clearTimeout(this.toggleViewTimer);
    this.toggleViewTimer = setTimeout(() => {
      hideView.style.visibility = 'hidden';
    }, this.options.duration);
  };

  private _cancelClockReset() {
    clearTimeout(this._clockResetTimer);
    this._clockResetTimer = null;
    this._canvas?.classList.remove('timepicker-canvas-out');
  }

  resetClock(delay: number | null): void {
    this._cancelClockReset();
    const view = this.currentView,
      value = this[view],
      isHours = view === 'hours',
      unit = Math.PI / (isHours ? 6 : 30),
      radian = value * unit,
      radius =
        isHours && value > 0 && value < 13 ? this.options.innerRadius : this.options.outerRadius,
      x = Math.sin(radian) * radius,
      y = -Math.cos(radian) * radius;

    if (delay) {
      this._canvas?.classList.add('timepicker-canvas-out');
      this._clockResetTimer = setTimeout(() => {
        this.setHand(x, y);
      }, delay);
    } else {
      this.setHand(x, y);
    }
  }

  /**
   * Enter in the hour or minute field commits the typed time. The dial ticks
   * are pointer targets only, and under `autoSubmit` there is no Ok button,
   * so without this a keyboard user could type a time but never set it.
   * Cancelling also keeps Enter from submitting a surrounding form. The
   * listener's column holds only the fields; AM/PM is a separate column.
   */
  _handleDigitalKeydown = Utils.ignoringComposition((event: KeyboardEvent) => {
    if (isStepKey(event)) return this._step(event);
    if (event.key !== 'Enter') return;
    event.preventDefault();
    // Normalize first, as leaving the field would: an emptied field takes its
    // default, and the committed time has to be the one the fields then show.
    this._formatFields();
    if (this.options.autoSubmit) this.done();
    else this.confirm();
  });

  /** The lowest and highest value a field can show. */
  private _bounds(unit: Unit): [number, number] {
    if (unit !== 'hours') return [0, 59];
    return this.options.twelveHour ? [1, 12] : [0, 23];
  }

  /** The lowest and highest allowed value of a field, given the others. */
  private _range(unit: Unit): [number, number] {
    const [min, max] = this._bounds(unit);
    const allowed = Array.from({ length: max - min + 1 }, (_, i) => min + i).filter((value) => this._allows(unit, value));
    return allowed.length ? [Math.min(...allowed), Math.max(...allowed)] : [min, max];
  }

  /**
   * The first and last allowed value of a field, given the fields before it,
   * with hours on the 24-hour clock. An hour is allowed when any second of
   * it is, and so is a minute.
   */
  private _dayRange(unit: Unit): number[] {
    const [size, count] = SPANS[unit];
    const start = this._time() - (this._time() % (size * count));
    return this._limits.map((limit) => Math.min(Math.max(Math.floor((limit - start) / size), 0), count - 1));
  }

  /** A field's value with hours on the 24-hour clock. */
  private _dayValue(unit: Unit, value: number) {
    return unit === 'hours' && this.options.twelveHour ? dayHour(value, this.amOrPm === 'PM') : value;
  }

  /** Whether a field can take `value` within the range. */
  private _allows(unit: Unit, value: number) {
    const [first, last] = this._dayRange(unit);
    const day = this._dayValue(unit, value);
    return Math.min(Math.max(day, first), last) === day;
  }

  /** The whole number typed in a field, or NaN when the field can't take it. */
  private _fieldValue(unit: Unit, text: string) {
    const value = Number(text.trim() || NaN);
    return this._takes(unit, value) ? value : NaN;
  }

  /** Whether a field can show `value` and the range allows it. */
  private _takes(unit: Unit, value: number) {
    const [min, max] = this._bounds(unit);
    return Number.isInteger(value) && Math.min(Math.max(value, min), max) === value && this._allows(unit, value);
  }

  /** Point the hand at an hour or minute. Seconds have no dial view. */
  private _moveHand(unit: Unit, value: number) {
    if (unit === 'seconds') return;
    this._cancelClockReset();
    this.drawClockFromTimeInput(value, unit === 'hours');
  }

  /**
   * Up and Down step a field by one, Page Up and Page Down by five, round
   * the dial: past 59 minutes comes 00. The hand follows hours and minutes.
   * Hours step round the day, so in 12-hour time passing 12 switches AM and
   * PM. Minutes and seconds wrap without carrying. With `minTime` or
   * `maxTime`, a field that is not wholly allowed stops at its last allowed
   * value instead of wrapping.
   */
  private _step(event: KeyboardEvent) {
    const input = event.target as HTMLInputElement;
    const unit = this._unitOf(input);
    if (!unit) return;
    event.preventDefault();
    const value = this._stepValue(unit, STEPS[event.key]);
    if (unit === 'hours') this._setHours24(value);
    else this[unit] = value;
    this._afterChange();
    input.value = pad2(this[unit]);
    this._moveHand(unit, this[unit]);
  }

  /** A field's value `step` on, with hours on the 24-hour clock. */
  private _stepValue(unit: Unit, step: number) {
    const [first, last] = this._dayRange(unit);
    const count = SPANS[unit][1];
    const next = this._dayValue(unit, this[unit]) + step;
    return first === 0 && last === count - 1 ? (next + count) % count : Math.min(Math.max(next, first), last);
  }

  _inputFromTextField = (event: Event) => {
    const input = event.target as HTMLInputElement;
    const unit = this._unitOf(input);
    if (!unit) return;
    // Any edit to an hour or minute cancels an older delayed hand move.
    if (unit !== 'seconds') this._cancelClockReset();
    const value = this._fieldValue(unit, input.value);
    if (Number.isNaN(value)) return;
    this[unit] = value;
    this._afterChange(input);
    this._moveHand(unit, value);
  };

  drawClockFromTimeInput(value: number, isHours: boolean): void {
    const unit = Math.PI / (isHours ? 6 : 30);
    const radian = value * unit;
    let radius;
    if (this.options.twelveHour) {
      radius = this.options.outerRadius;
    } else {
      radius =
        isHours && value > 0 && value < 13 ? this.options.innerRadius : this.options.outerRadius;
    }
    this.setClockAttributes(radian, radius);
  }

  setHand(x: number, y: number, roundBy5: boolean = false): void {
    this._cancelClockReset();
    const isHours = this.currentView === 'hours',
      unit = Math.PI / (isHours || roundBy5 ? 6 : 30),
      z = Math.sqrt(x * x + y * y),
      inner = isHours && z < (this.options.outerRadius + this.options.innerRadius) / 2;
    const radius = inner && !this.options.twelveHour ? this.options.innerRadius : this.options.outerRadius;
    let radian = Math.atan2(x, -y);

    // atan2 gives -π to π; positions count clockwise from 12, so make it 0 to 2π.
    if (radian < 0) {
      radian = Math.PI * 2 + radian;
    }

    // Snap to the nearest step: an hour, a minute, or five minutes with roundBy5.
    const position = Math.round(radian / unit);
    radian = position * unit;

    const value = isHours ? this._hourAt(position, inner) : ((roundBy5 ? position * 5 : position) % 60);
    // The hand stays on the last allowed value.
    this._handRefused = !this._allows(this.currentView, value);
    if (this._handRefused) return;

    // Once hours or minutes changed, vibrate the device. The timer keeps it
    // from vibrating too frequently.
    if (this[this.currentView] !== value && this.canVibrate && this.options.vibrate && !this.vibrateTimer) {
      navigator.vibrate(10);
      this.vibrateTimer = setTimeout(() => {
        this.vibrateTimer = null;
      }, 100);
    }

    this[this.currentView] = value;
    (isHours ? this.inputHours : this.inputMinutes).value = pad2(value);

    this.setClockAttributes(radian, radius);
    this._afterChange();
  }

  /** The hour at a dial position, 0 to 12 from the top. */
  private _hourAt(position: number, inner: boolean) {
    return this.options.twelveHour ? position % 12 || 12 : ringHour(position, inner);
  }

  setClockAttributes(radian: number, radius: number) {
    // Nothing to point at until the SVG exists.
    if (!this.hand || !this.bg) return;
    const cx1 = Math.sin(radian) * (radius - this.options.tickRadius),
      cy1 = -Math.cos(radian) * (radius - this.options.tickRadius),
      cx2 = Math.sin(radian) * radius,
      cy2 = -Math.cos(radian) * radius;
    this.hand.setAttribute('x2', cx1.toString());
    this.hand.setAttribute('y2', cy1.toString());
    this.bg.setAttribute('cx', cx2.toString());
    this.bg.setAttribute('cy', cy2.toString());
  }

  formatHours() {
    if (this.inputHours.value === '') this.setHoursDefault();
    this.inputHours.value = pad2(this.hours);
  }

  // An emptied field takes the current time, which can be outside minTime
  // and maxTime, so it goes through _afterChange like any other change.
  formatMinutes() {
    if (this.inputMinutes.value === '') {
      this.minutes = new Date().getMinutes();
      this._afterChange();
    }
    this.inputMinutes.value = pad2(this.minutes);
  }

  formatSeconds() {
    if (this.inputSeconds.value === '') {
      this.seconds = new Date().getSeconds();
      this._afterChange();
    }
    this.inputSeconds.value = pad2(this.seconds);
  }

  /** Normalize every field, as leaving it would. */
  private _formatFields() {
    this.formatHours();
    this.formatMinutes();
    if (this.inputSeconds) this.formatSeconds();
  }

  setHoursDefault() {
    // The current hour brings its AM or PM along, through _setHours24.
    this._setHours24(new Date().getHours());
    this._afterChange();
    this.inputHours.value = this.hours.toString();
  }

  done = (clearValue: boolean | null = null): void => {
    const last = this.el.value;
    let value = clearValue ? '' : this._clockTime(this.hours);
    this.time = value;
    if (!clearValue) value = this._inputValue(value);
    this.el.value = value;
    if (value !== last) {
      this.el.dispatchEvent(
        new Event('change', { bubbles: true, cancelable: true, composed: true })
      );
    }
  };

  /** `HH:MM` for the given hour, or `HH:MM:SS` with a seconds field. */
  private _clockTime(hours: number) {
    const parts = this.inputSeconds ? [hours, this.minutes, this.seconds] : [hours, this.minutes];
    return parts.map(pad2).join(':');
  }

  // A time input accepts only 24-hour HH:mm or HH:mm:ss and empties itself
  // on anything else, so it never gets the AM/PM a text input shows.
  private _inputValue(time: string) {
    if (this.el.type === 'time') return this._clockTime(this._dayValue('hours', this.hours));
    return this.options.twelveHour ? `${time} ${this.amOrPm}` : time;
  }

  confirm = () => {
    this.done(this._clearPending);
    this._clearPending = false;
    hideModal(this.displayPlugin);
    this._notify('confirm', this.options.onDone, { args: [] });
  }

  cancel = () => {
    // Cancel keeps the previously submitted value in the input.
    this._clearPending = false;
    hideModal(this.displayPlugin);
    this._notify('cancel', this.options.onCancel, { args: [] });
  }

  /**
   * Empties the input. A picker with Ok and Cancel, which a modal always is,
   * empties its fields and waits for Ok, so Cancel keeps the value.
   */
  clear = () => {
    if (this.options.autoSubmit) return this.done(true);
    this._clearPending = true;
    this._units().forEach((unit) => (this._input(unit).value = ''));
  };

  /** Choosing a time after Clear, anywhere but the footer, keeps a time after all. */
  private _keepTime = (e: Event) => {
    if (!this._clearPending || this.footer.contains(e.target as Node)) return;
    this._clearPending = false;
    // A key goes into the field it was pressed in, so that field stays empty.
    this._writeFields(e.type === 'keydown' ? (e.target as HTMLInputElement) : undefined);
  };

  static {
    Timepicker._template = `<div class="timepicker-container">
          <div class="timepicker-digital-display">
            <div class="timepicker-text-container">
              <div class="timepicker-display-column timepicker-display-digital-clock">
                <div class="timepicker-input-hours-wrapper">
                  <input type="text" maxlength="2" class="timepicker-input-hours" />
                </div>
                <div class="timepicker-input-divider-wrapper">
                  <span class="timepicker-input-divider">:</span>
                </div>
                <div class="timepicker-input-minutes-wrapper">
                  <input type="text" maxlength="2" class="timepicker-input-minutes" />
                </div>
                <div class="timepicker-input-divider-wrapper timepicker-seconds-divider">
                  <span class="timepicker-input-divider">:</span>
                </div>
                <div class="timepicker-input-seconds-wrapper">
                  <input type="text" maxlength="2" class="timepicker-input-seconds" />
                </div>
              </div>
              <div class="timepicker-display-column timepicker-display-am-pm">
                <div class="timepicker-span-am-pm"></div>
              </div>
            </div>
          </div>
          <div class="timepicker-analog-display">
            <div class="timepicker-plate">
              <div class="timepicker-canvas"></div>
              <div class="timepicker-dial timepicker-hours"></div>
              <div class="timepicker-dial timepicker-minutes timepicker-dial-out"></div>
            </div>
            <div class="timepicker-footer"></div>
          </div>
        </div>`;
  }
}
