import { computed, ref, shallowRef, watch, type ComputedRef, type Ref } from 'vue';
import { Time } from '@internationalized/date';
import { useLocale } from '@/foundations/direction/direction';

/**
 * The segment maths of React Aria's `TimeField` (which Reka implements as a
 * single contenteditable, so its segments cannot be styled one by one as
 * BoardUI's are): a time typed segment by segment.
 *
 *   const field = useTimeField({ value: () => props.modelValue, defaultValue: () => props.defaultValue, onChange, granularity: () => props.granularity })
 *   <span v-for="segment in field.segments.value" …>  — editable ones take `field.onSegmentKeydown`
 *
 * The hour, minute, second and AM/PM segments follow the locale's format and
 * hour cycle; typing fills a segment and moves on, Up and Down change the
 * focused segment, Backspace clears it (or steps back when it is already
 * empty), and a value outside `minValue` and `maxValue` is invalid. A segment
 * with nothing in it shows its placeholder; the value is `null` until every
 * segment is filled.
 */
export type EditablePart = 'hour' | 'minute' | 'second' | 'dayPeriod';
export type SegmentPart = EditablePart | 'literal';

export interface TimeSegment {
  part: SegmentPart;
  /** What the segment shows: the entered value, its placeholder, or the literal text. */
  text: string;
  editable: boolean;
  /** Nothing entered yet. */
  isPlaceholder: boolean;
}

export interface TimeFieldOptions {
  /** Controlled value (`undefined` keeps the field uncontrolled). */
  value: () => Time | null | undefined;
  defaultValue: () => Time | undefined;
  onChange: (value: Time | null) => void;
  granularity?: () => 'hour' | 'minute' | 'second' | undefined;
  /** Force a 12 or 24 hour clock; the locale decides otherwise. */
  hourCycle?: () => 12 | 24 | undefined;
  minValue?: () => Time | undefined;
  maxValue?: () => Time | undefined;
  locale?: () => string | undefined;
  /** Custom validation: `false` (or a message) marks the value invalid. */
  validate?: (value: Time) => true | false | string | null | undefined;
}

type Entered = Record<EditablePart, string | null>;
const EMPTY: Entered = { hour: null, minute: null, second: null, dayPeriod: null };

const pad = (value: number) => String(value).padStart(2, '0');

export function useTimeField(options: TimeFieldOptions) {
  const contextLocale = useLocale();
  const locale = computed(() => options.locale?.() ?? contextLocale.value);
  const granularity = computed(() => options.granularity?.() ?? 'minute');
  const hourCycle = computed<'h12' | 'h23' | undefined>(() =>
    options.hourCycle?.() === 12 ? 'h12' : options.hourCycle?.() === 24 ? 'h23' : undefined,
  );

  // The value lives here unless the consumer controls it. `shallowRef`, because
  // `Time` is a class with a private field, which a deep ref's unwrapping erases.
  const internal = shallowRef<Time | null>(options.defaultValue()?.copy() ?? null);
  const value = computed<Time | null>(() => {
    const controlled = options.value();
    return controlled === undefined ? internal.value : controlled;
  });

  const intl = computed(
    () =>
      new Intl.DateTimeFormat(locale.value, {
        hour: '2-digit',
        minute: granularity.value === 'hour' ? undefined : '2-digit',
        second: granularity.value === 'second' ? '2-digit' : undefined,
        hourCycle: hourCycle.value,
      }),
  );
  const usesDayPeriod = computed(() => /h11|h12/.test(intl.value.resolvedOptions().hourCycle ?? ''));
  const dayPeriodText = computed(() => {
    const part = (hour: number) => intl.value.formatToParts(new Date(2024, 0, 1, hour)).find((item) => item.type === 'dayPeriod')?.value;
    return { am: part(1) ?? 'AM', pm: part(13) ?? 'PM' };
  });

  const hasPart = (part: EditablePart) =>
    part === 'hour'
      ? true
      : part === 'minute'
        ? granularity.value !== 'hour'
        : part === 'second'
          ? granularity.value === 'second'
          : usesDayPeriod.value;

  /** The locale's order of the segments, with the text between them. */
  const layout = computed<SegmentPart[]>(() => {
    const parts = intl.value.formatToParts(new Date(2024, 0, 1, 13, 4, 5));
    const order: SegmentPart[] = [];
    for (const part of parts) {
      if (part.type === 'literal') {
        // A trailing literal is spacing after the last segment, not a separator
        if (order.length > 0 && part !== parts[parts.length - 1]) order.push('literal');
      } else if (part.type === 'hour' || part.type === 'minute' || part.type === 'second' || part.type === 'dayPeriod') {
        if (part.type === 'dayPeriod' ? usesDayPeriod.value : hasPart(part.type)) order.push(part.type);
      }
    }
    return order;
  });

  /** What the user put in each segment; `null` is still the placeholder. */
  const entered = ref<Entered>({ ...EMPTY });
  const enteredFrom = (time: Time): Entered => ({
    hour: pad(usesDayPeriod.value ? ((time.hour + 11) % 12) + 1 : time.hour),
    minute: hasPart('minute') ? pad(time.minute) : null,
    second: hasPart('second') ? pad(time.second) : null,
    dayPeriod: usesDayPeriod.value ? (time.hour < 12 ? 'AM' : 'PM') : null,
  });
  if (value.value) entered.value = enteredFrom(value.value);

  const bounds = (part: EditablePart): [number, number] =>
    part === 'hour' ? (usesDayPeriod.value ? [1, 12] : [0, 23]) : [0, 59];

  const placeholderFor = (part: EditablePart) =>
    part === 'hour' ? (usesDayPeriod.value ? 'hh' : 'HH')
    : part === 'minute' ? 'mm'
    : part === 'second' ? 'ss'
    : `${dayPeriodText.value.am}/${dayPeriodText.value.pm}`;

  const textFor = (part: EditablePart, raw: string) =>
    part === 'dayPeriod' ? (raw === 'PM' ? dayPeriodText.value.pm : dayPeriodText.value.am) : pad(Number(raw));

  const segments = computed<TimeSegment[]>(() =>
    layout.value.map((part) => {
      if (part === 'literal') return { part, text: ':', editable: false, isPlaceholder: false };
      const raw = entered.value[part];
      return { part, text: raw === null ? placeholderFor(part) : textFor(part, raw), editable: true, isPlaceholder: raw === null };
    }),
  );
  const editableParts = computed(() => layout.value.filter((part): part is EditablePart => part !== 'literal'));

  const buildTime = (): Time | null => {
    const current = entered.value;
    if (current.hour === null) return null;
    if (hasPart('minute') && current.minute === null) return null;
    if (hasPart('second') && current.second === null) return null;
    if (usesDayPeriod.value && current.dayPeriod === null) return null;
    const hour = Number(current.hour);
    return new Time(
      usesDayPeriod.value ? (hour % 12) + (current.dayPeriod === 'PM' ? 12 : 0) : hour,
      Number(current.minute ?? 0),
      Number(current.second ?? 0),
    );
  };

  // The last value this field emitted, so its own echoes are not read back as outside changes
  let lastEmitted: Time | null | undefined;
  const setValue = (next: Time | null) => {
    lastEmitted = next;
    internal.value = next;
    options.onChange(next);
  };
  watch(value, (next) => {
    if (next === lastEmitted || (next !== null && lastEmitted !== null && next?.compare(lastEmitted as Time) === 0)) return;
    entered.value = next ? enteredFrom(next) : { ...EMPTY };
  });

  const isInvalid = computed(() => {
    const current = value.value;
    if (!current) return false;
    const min = options.minValue?.();
    const max = options.maxValue?.();
    if (min && current.compare(min) < 0) return true;
    if (max && current.compare(max) > 0) return true;
    const result = options.validate?.(current);
    return result === false || typeof result === 'string';
  });

  /* Interaction */
  const focusedPart = ref<EditablePart | null>(null);
  const setFocusedPart = (part: EditablePart | null) => {
    if (part !== focusedPart.value) {
      typed = {};
      clearTimeout(typedTimer);
    }
    focusedPart.value = part;
  };

  let typed: Partial<Record<EditablePart, string>> = {};
  let typedTimer: ReturnType<typeof setTimeout> | undefined;

  const step = (part: EditablePart, direction: 1 | -1) => {
    if (part === 'dayPeriod') {
      entered.value = { ...entered.value, dayPeriod: entered.value.dayPeriod === 'PM' ? 'AM' : 'PM' };
    } else {
      // An empty segment steps from the current time, as React Aria's does
      const now = new Time();
      const fallback =
        part === 'hour' ? (usesDayPeriod.value ? ((now.hour + 11) % 12) + 1 : now.hour) : part === 'minute' ? now.minute : now.second;
      const [min, max] = bounds(part);
      const current = entered.value[part] === null ? fallback : Number(entered.value[part]);
      const span = max - min + 1;
      entered.value = { ...entered.value, [part]: pad(min + (((current - min + direction) % span) + span) % span) };
    }
    setValue(buildTime());
  };

  const typeDigit = (part: EditablePart, digit: string) => {
    if (part === 'dayPeriod') return;
    const [min, max] = bounds(part);
    let buffer = `${typed[part] ?? ''}${digit}`;
    if (Number(buffer) > max) buffer = digit;
    typed[part] = buffer;
    clearTimeout(typedTimer);
    typedTimer = setTimeout(() => (typed = {}), 1000);

    const current = Number(buffer);
    if (current >= min) entered.value = { ...entered.value, [part]: pad(current) };
    setValue(buildTime());
    // Two digits fill a segment; so does one that no second digit could follow
    if (buffer.length >= 2 || Number(`${buffer}0`) > max) {
      typed[part] = '';
      focusNext(part);
    }
  };

  const typeDayPeriod = (key: string) => {
    entered.value = { ...entered.value, dayPeriod: /p/i.test(key) ? 'PM' : 'AM' };
    setValue(buildTime());
    focusNext('dayPeriod');
  };

  const clear = (part: EditablePart) => {
    entered.value = { ...entered.value, [part]: null };
    setValue(buildTime());
  };

  const neighbour = (part: EditablePart, delta: number): EditablePart | undefined => {
    const parts = editableParts.value;
    return parts[parts.indexOf(part) + delta];
  };

  const segmentElements = ref<Partial<Record<EditablePart, HTMLElement | null>>>({});
  const focusPart = (part: EditablePart) => segmentElements.value[part]?.focus();
  const focusNext = (part: EditablePart) => {
    const next = neighbour(part, 1);
    if (next) focusPart(next);
  };

  const onSegmentKeydown = (event: KeyboardEvent, part: EditablePart) => {
    switch (event.key) {
      case 'ArrowUp':
        event.preventDefault();
        step(part, 1);
        break;
      case 'ArrowDown':
        event.preventDefault();
        step(part, -1);
        break;
      case 'ArrowLeft': {
        const previous = neighbour(part, -1);
        if (previous) {
          event.preventDefault();
          focusPart(previous);
        }
        break;
      }
      case 'ArrowRight': {
        const next = neighbour(part, 1);
        if (next) {
          event.preventDefault();
          focusPart(next);
        }
        break;
      }
      case 'Backspace': {
        event.preventDefault();
        if (entered.value[part] !== null) clear(part);
        else {
          const previous = neighbour(part, -1);
          if (previous) {
            focusPart(previous);
            clear(previous);
          }
        }
        break;
      }
      case 'Delete':
        event.preventDefault();
        clear(part);
        break;
      case 'Enter':
      case 'Tab':
        break;
      default: {
        if (part === 'dayPeriod' && /^[aApP]$/.test(event.key)) {
          event.preventDefault();
          typeDayPeriod(event.key);
        } else if (part !== 'dayPeriod' && /^[0-9]$/.test(event.key)) {
          event.preventDefault();
          typeDigit(part, event.key);
        }
      }
    }
  };

  /** ARIA for a numeric segment. */
  const segmentAria = (part: EditablePart) => {
    const raw = entered.value[part];
    const label = part === 'hour' ? '小时' : part === 'minute' ? '分钟' : part === 'second' ? '秒' : '上午/下午';
    if (part === 'dayPeriod') {
      return { role: 'textbox', 'aria-label': label, 'aria-valuetext': raw === null ? undefined : textFor(part, raw) } as const;
    }
    const [min, max] = bounds(part);
    return {
      role: 'spinbutton',
      'aria-label': label,
      'aria-valuenow': raw === null ? undefined : Number(raw),
      'aria-valuetext': raw === null ? undefined : textFor(part, raw),
      'aria-valuemin': min,
      'aria-valuemax': max,
    } as const;
  };

  return {
    value: value as ComputedRef<Time | null>,
    segments,
    focusedPart: focusedPart as Ref<EditablePart | null>,
    setFocusedPart,
    segmentElements,
    onSegmentKeydown,
    segmentAria,
    isInvalid,
    /** True while any segment has something in it, so an outside `null` is not a reset. */
    partiallyEntered: computed(() => Object.values(entered.value).some((raw) => raw !== null)),
  };
}
