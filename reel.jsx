// @ds-adherence-ignore -- omelette starter scaffold (raw elements/hex/px by design)

/* BEGIN USAGE */
// animations.jsx
// Reusable animation starter: Stage, Timeline, Sprite, easing helpers.
// Exports (to window): Stage, Sprite, PlaybackBar, TextSprite, ImageSprite, RectSprite,
//   useTime, useTimeline, useSprite, Easing, interpolate, animate, clamp.
//
// Usage (in an HTML file that loads React + Babel):
//
//   <Stage width={1280} height={720} duration={10} background="#f6f4ef">
//     <MyScene />
//   </Stage>
//
// <Stage> auto-scales to the viewport and provides the scrubber, play/pause,
// ←/→ seek, space, and 0-to-reset controls, and persists the playhead.
// Inside <Stage>, any child can call useTime() to read the current
// playhead (seconds). Or wrap content in <Sprite start={1} end={4}>...</Sprite>
// to only render during that window -- children receive a `localTime` and
// `progress` via the useSprite() hook. Use Easing + interpolate()/animate()
// for tweens; TextSprite / ImageSprite / RectSprite have built-in entry/exit.
// Build YOUR scenes by composing Sprites inside a Stage.
/* END USAGE */
// ─────────────────────────────────────────────────────────────────────────────

// ── Easing functions (hand-rolled, Popmotion-style) ─────────────────────────
// All easings take t ∈ [0,1] and return eased t ∈ [0,1] (may overshoot for back/elastic).
const Easing = {
  linear: (t) => t,

  // Quad
  easeInQuad:    (t) => t * t,
  easeOutQuad:   (t) => t * (2 - t),
  easeInOutQuad: (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),

  // Cubic
  easeInCubic:    (t) => t * t * t,
  easeOutCubic:   (t) => (--t) * t * t + 1,
  easeInOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1),

  // Quart
  easeInQuart:    (t) => t * t * t * t,
  easeOutQuart:   (t) => 1 - (--t) * t * t * t,
  easeInOutQuart: (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - 8 * (--t) * t * t * t),

  // Expo
  easeInExpo:  (t) => (t === 0 ? 0 : Math.pow(2, 10 * (t - 1))),
  easeOutExpo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  easeInOutExpo: (t) => {
    if (t === 0) return 0;
    if (t === 1) return 1;
    if (t < 0.5) return 0.5 * Math.pow(2, 20 * t - 10);
    return 1 - 0.5 * Math.pow(2, -20 * t + 10);
  },

  // Sine
  easeInSine:    (t) => 1 - Math.cos((t * Math.PI) / 2),
  easeOutSine:   (t) => Math.sin((t * Math.PI) / 2),
  easeInOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,

  // Back (overshoot)
  easeOutBack: (t) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  easeInBack: (t) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return c3 * t * t * t - c1 * t * t;
  },
  easeInOutBack: (t) => {
    const c1 = 1.70158, c2 = c1 * 1.525;
    return t < 0.5
      ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2
      : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2;
  },

  // Elastic
  easeOutElastic: (t) => {
    const c4 = (2 * Math.PI) / 3;
    if (t === 0) return 0;
    if (t === 1) return 1;
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
  },
};

// ── Core interpolation helpers ──────────────────────────────────────────────

// Clamp a value to [min, max]
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

// interpolate([0, 0.5, 1], [0, 100, 50], ease?) -> fn(t)
// Popmotion-style: linearly maps t across input keyframes to output values,
// with optional easing per segment (single fn or array of fns).
function interpolate(input, output, ease = Easing.linear) {
  return (t) => {
    if (t <= input[0]) return output[0];
    if (t >= input[input.length - 1]) return output[output.length - 1];
    for (let i = 0; i < input.length - 1; i++) {
      if (t >= input[i] && t <= input[i + 1]) {
        const span = input[i + 1] - input[i];
        const local = span === 0 ? 0 : (t - input[i]) / span;
        const easeFn = Array.isArray(ease) ? (ease[i] || Easing.linear) : ease;
        const eased = easeFn(local);
        return output[i] + (output[i + 1] - output[i]) * eased;
      }
    }
    return output[output.length - 1];
  };
}

// animate({from, to, start, end, ease})(t) — simpler single-segment tween.
// Returns `from` before `start`, `to` after `end`.
function animate({ from = 0, to = 1, start = 0, end = 1, ease = Easing.easeInOutCubic }) {
  return (t) => {
    if (t <= start) return from;
    if (t >= end) return to;
    const local = (t - start) / (end - start);
    return from + (to - from) * ease(local);
  };
}

// ── Timeline context ────────────────────────────────────────────────────────

const TimelineContext = React.createContext({ time: 0, duration: 10, playing: false });

const useTime = () => React.useContext(TimelineContext).time;
const useTimeline = () => React.useContext(TimelineContext);

// ── Sprite ──────────────────────────────────────────────────────────────────
// Renders children only when the playhead is inside [start, end]. Provides
// a sub-context with `localTime` (seconds since start) and `progress` (0..1).
//
//   <Sprite start={2} end={5}>
//     {({ localTime, progress }) => <Thing x={progress * 100} />}
//   </Sprite>
//
// Or as a plain wrapper — children can call useSprite() themselves.

const SpriteContext = React.createContext({ localTime: 0, progress: 0, duration: 0 });
const useSprite = () => React.useContext(SpriteContext);

function Sprite({ start = 0, end = Infinity, children, keepMounted = false }) {
  const { time } = useTimeline();
  const visible = time >= start && time <= end;
  if (!visible && !keepMounted) return null;

  const duration = end - start;
  const localTime = Math.max(0, time - start);
  const progress = duration > 0 && isFinite(duration)
    ? clamp(localTime / duration, 0, 1)
    : 0;

  const value = { localTime, progress, duration, visible };

  return (
    <SpriteContext.Provider value={value}>
      {typeof children === 'function' ? children(value) : children}
    </SpriteContext.Provider>
  );
}

// ── Sample sprite components ────────────────────────────────────────────────

// TextSprite: fades/slides text in on entry, holds, then fades out on exit.
// Props: text, x, y, size, color, font, entryDur, exitDur, align
function TextSprite({
  text,
  x = 0, y = 0,
  size = 48,
  color = '#111',
  font = 'Inter, system-ui, sans-serif',
  weight = 600,
  entryDur = 0.45,
  exitDur = 0.35,
  entryEase = Easing.easeOutBack,
  exitEase = Easing.easeInCubic,
  align = 'left',
  letterSpacing = '-0.01em',
}) {
  const { localTime, duration } = useSprite();
  const exitStart = Math.max(0, duration - exitDur);

  let opacity = 1;
  let ty = 0;

  if (localTime < entryDur) {
    const t = entryEase(clamp(localTime / entryDur, 0, 1));
    opacity = t;
    ty = (1 - t) * 16;
  } else if (localTime > exitStart) {
    const t = exitEase(clamp((localTime - exitStart) / exitDur, 0, 1));
    opacity = 1 - t;
    ty = -t * 8;
  }

  const translateX = align === 'center' ? '-50%' : align === 'right' ? '-100%' : '0';

  return (
    <div style={{
      position: 'absolute',
      left: x, top: y,
      transform: `translate(${translateX}, ${ty}px)`,
      opacity,
      fontFamily: font,
      fontSize: size,
      fontWeight: weight,
      color,
      letterSpacing,
      whiteSpace: 'pre',
      lineHeight: 1.1,
      willChange: 'transform, opacity',
    }}>
      {text}
    </div>
  );
}

// ImageSprite: scales + fades in; optional Ken Burns drift during hold.
function ImageSprite({
  src,
  x = 0, y = 0,
  width = 400, height = 300,
  entryDur = 0.6,
  exitDur = 0.4,
  kenBurns = false,
  kenBurnsScale = 1.08,
  radius = 12,
  fit = 'cover',
  placeholder = null, // {label: string} for striped placeholder
}) {
  const { localTime, duration } = useSprite();
  const exitStart = Math.max(0, duration - exitDur);

  let opacity = 1;
  let scale = 1;

  if (localTime < entryDur) {
    const t = Easing.easeOutCubic(clamp(localTime / entryDur, 0, 1));
    opacity = t;
    scale = 0.96 + 0.04 * t;
  } else if (localTime > exitStart) {
    const t = Easing.easeInCubic(clamp((localTime - exitStart) / exitDur, 0, 1));
    opacity = 1 - t;
    scale = (kenBurns ? kenBurnsScale : 1) + 0.02 * t;
  } else if (kenBurns) {
    const holdSpan = exitStart - entryDur;
    const holdT = holdSpan > 0 ? (localTime - entryDur) / holdSpan : 0;
    scale = 1 + (kenBurnsScale - 1) * holdT;
  }

  const content = placeholder ? (
    <div style={{
      width: '100%', height: '100%',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'repeating-linear-gradient(135deg, #e9e6df 0 10px, #dcd8cf 10px 20px)',
      color: '#6b6458',
      fontFamily: 'JetBrains Mono, ui-monospace, monospace',
      fontSize: 13,
      letterSpacing: '0.04em',
      textTransform: 'uppercase',
    }}>
      {placeholder.label || 'image'}
    </div>
  ) : (
    <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: fit, display: 'block' }} />
  );

  return (
    <div style={{
      position: 'absolute',
      left: x, top: y,
      width, height,
      opacity,
      transform: `scale(${scale})`,
      transformOrigin: 'center',
      borderRadius: radius,
      overflow: 'hidden',
      willChange: 'transform, opacity',
    }}>
      {content}
    </div>
  );
}

// RectSprite: simple rectangle that animates position/size/color via props.
// Useful demo primitive — takes a `render` fn for per-frame customization.
function RectSprite({
  x = 0, y = 0,
  width = 100, height = 100,
  color = '#111',
  radius = 8,
  entryDur = 0.4,
  exitDur = 0.3,
  render, // optional: (ctx) => style overrides
}) {
  const spriteCtx = useSprite();
  const { localTime, duration } = spriteCtx;
  const exitStart = Math.max(0, duration - exitDur);

  let opacity = 1;
  let scale = 1;

  if (localTime < entryDur) {
    const t = Easing.easeOutBack(clamp(localTime / entryDur, 0, 1));
    opacity = clamp(localTime / entryDur, 0, 1);
    scale = 0.4 + 0.6 * t;
  } else if (localTime > exitStart) {
    const t = Easing.easeInQuad(clamp((localTime - exitStart) / exitDur, 0, 1));
    opacity = 1 - t;
    scale = 1 - 0.15 * t;
  }

  const overrides = render ? render(spriteCtx) : {};

  return (
    <div style={{
      position: 'absolute',
      left: x, top: y,
      width, height,
      background: color,
      borderRadius: radius,
      opacity,
      transform: `scale(${scale})`,
      transformOrigin: 'center',
      willChange: 'transform, opacity',
      ...overrides,
    }} />
  );
}


function Stage({
  width = 1280,
  height = 720,
  duration = 10,
  background = '#f6f4ef',
  fps = 60,
  loop = true,
  autoplay = true,
  persistKey = 'animstage',
  children,
}) {
  const [time, setTime] = React.useState(() => {
    try {
      const v = parseFloat(localStorage.getItem(persistKey + ':t') || '0');
      return isFinite(v) ? clamp(v, 0, duration) : 0;
    } catch { return 0; }
  });
  const [playing, setPlaying] = React.useState(autoplay);
  const [hoverTime, setHoverTime] = React.useState(null);
  const [scale, setScale] = React.useState(1);

  const stageRef = React.useRef(null);
  const canvasRef = React.useRef(null);
  const rafRef = React.useRef(null);
  const lastTsRef = React.useRef(null);

  // Persist playhead
  React.useEffect(() => {
    try { localStorage.setItem(persistKey + ':t', String(time)); } catch {}
  }, [time, persistKey]);

  // Auto-scale to fit viewport
  React.useEffect(() => {
    if (!stageRef.current) return;
    const el = stageRef.current;
    const measure = () => {
      const barH = 44; // playback bar height
      const s = Math.min(
        el.clientWidth / width,
        (el.clientHeight - barH) / height
      );
      setScale(Math.max(0.05, s));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [width, height]);

  // Animation loop
  React.useEffect(() => {
    if (!playing) {
      lastTsRef.current = null;
      return;
    }
    const step = (ts) => {
      if (lastTsRef.current == null) lastTsRef.current = ts;
      const dt = (ts - lastTsRef.current) / 1000;
      lastTsRef.current = ts;
      setTime((t) => {
        let next = t + dt;
        if (next >= duration) {
          if (loop) next = next % duration;
          else { next = duration; setPlaying(false); }
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTsRef.current = null;
    };
  }, [playing, duration, loop]);

  // Keyboard: space = play/pause, ← → = seek
  React.useEffect(() => {
    const onKey = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setPlaying(p => !p);
      } else if (e.code === 'ArrowLeft') {
        setTime(t => clamp(t - (e.shiftKey ? 1 : 0.1), 0, duration));
      } else if (e.code === 'ArrowRight') {
        setTime(t => clamp(t + (e.shiftKey ? 1 : 0.1), 0, duration));
      } else if (e.key === '0' || e.code === 'Home') {
        setTime(0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [duration]);

  const displayTime = hoverTime != null ? hoverTime : time;

  const ctxValue = React.useMemo(
    () => ({ time: displayTime, duration, playing, setTime, setPlaying }),
    [displayTime, duration, playing]
  );

  return (
    <div
      ref={stageRef}
      style={{
        position: 'absolute', inset: 0,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center',
        background: '#0a0a0a',
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      {/* Canvas area — vertically centered in remaining space */}
      <div style={{
        flex: 1,
        width: '100%',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden',
        minHeight: 0,
      }}>
        <div
          ref={canvasRef}
          style={{
            width, height,
            background,
            position: 'relative',
            transform: `scale(${scale})`,
            transformOrigin: 'center',
            flexShrink: 0,
            boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
            overflow: 'hidden',
          }}
        >
          <TimelineContext.Provider value={ctxValue}>
            {children}
          </TimelineContext.Provider>
        </div>
      </div>

      {/* Playback bar — stacked below canvas, never overlapping */}
      <PlaybackBar
        time={displayTime}
        actualTime={time}
        duration={duration}
        playing={playing}
        onPlayPause={() => setPlaying(p => !p)}
        onReset={() => { setTime(0); }}
        onSeek={(t) => setTime(t)}
        onHover={(t) => setHoverTime(t)}
      />
    </div>
  );
}

// ── Playback bar ────────────────────────────────────────────────────────────
// Play/pause, return-to-begin, scrub track, time display.
// Uses fixed-width time fields so layout doesn't thrash.

function PlaybackBar({ time, duration, playing, onPlayPause, onReset, onSeek, onHover }) {
  const trackRef = React.useRef(null);
  const [dragging, setDragging] = React.useState(false);

  const timeFromEvent = React.useCallback((e) => {
    const rect = trackRef.current.getBoundingClientRect();
    const x = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    return x * duration;
  }, [duration]);

  const onTrackMove = (e) => {
    if (!trackRef.current) return;
    const t = timeFromEvent(e);
    if (dragging) {
      onSeek(t);
    } else {
      onHover(t);
    }
  };

  const onTrackLeave = () => {
    if (!dragging) onHover(null);
  };

  const onTrackDown = (e) => {
    setDragging(true);
    const t = timeFromEvent(e);
    onSeek(t);
    onHover(null);
  };

  React.useEffect(() => {
    if (!dragging) return;
    const onUp = () => setDragging(false);
    const onMove = (e) => {
      if (!trackRef.current) return;
      const t = timeFromEvent(e);
      onSeek(t);
    };
    window.addEventListener('mouseup', onUp);
    window.addEventListener('mousemove', onMove);
    return () => {
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('mousemove', onMove);
    };
  }, [dragging, timeFromEvent, onSeek]);

  const pct = duration > 0 ? (time / duration) * 100 : 0;
  const fmt = (t) => {
    const total = Math.max(0, t);
    const m = Math.floor(total / 60);
    const s = Math.floor(total % 60);
    const cs = Math.floor((total * 100) % 100);
    return `${String(m).padStart(1, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  };

  const mono = 'JetBrains Mono, ui-monospace, SFMono-Regular, monospace';

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '8px 16px',
      background: 'rgba(20,20,20,0.92)',
      borderTop: '1px solid rgba(255,255,255,0.08)',
      width: '100%',
      maxWidth: 680,
      alignSelf: 'center',

      borderRadius: 8,
      color: '#f6f4ef',
      fontFamily: 'Inter, system-ui, sans-serif',
      userSelect: 'none',
      flexShrink: 0,
    }}>
      <IconButton onClick={onReset} title="Return to start (0)">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M3 2v10M12 2L5 7l7 5V2z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round"/>
        </svg>
      </IconButton>
      <IconButton onClick={onPlayPause} title="Play/pause (space)">
        {playing ? (
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <rect x="3" y="2" width="3" height="10" fill="currentColor"/>
            <rect x="8" y="2" width="3" height="10" fill="currentColor"/>
          </svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M3 2l9 5-9 5V2z" fill="currentColor"/>
          </svg>
        )}
      </IconButton>

      {/* Current time: fixed width so it doesn't thrash */}
      <div style={{
        fontFamily: mono,
        fontSize: 12,
        fontVariantNumeric: 'tabular-nums',
        width: 64, textAlign: 'right',
        color: '#f6f4ef',
      }}>
        {fmt(time)}
      </div>

      {/* Scrub track */}
      <div
        ref={trackRef}
        onMouseMove={onTrackMove}
        onMouseLeave={onTrackLeave}
        onMouseDown={onTrackDown}
        style={{
          flex: 1,
          height: 22,
          position: 'relative',
          cursor: 'pointer',
          display: 'flex', alignItems: 'center',
        }}
      >
        <div style={{
          position: 'absolute',
          left: 0, right: 0, height: 4,
          background: 'rgba(255,255,255,0.12)',
          borderRadius: 2,
        }}/>
        <div style={{
          position: 'absolute',
          left: 0, width: `${pct}%`, height: 4,
          background: 'oklch(72% 0.12 250)',
          borderRadius: 2,
        }}/>
        <div style={{
          position: 'absolute',
          left: `${pct}%`, top: '50%',
          width: 12, height: 12,
          marginLeft: -6, marginTop: -6,
          background: '#fff',
          borderRadius: 6,
          boxShadow: '0 2px 4px rgba(0,0,0,0.4)',
        }}/>
      </div>

      {/* Duration: fixed width */}
      <div style={{
        fontFamily: mono,
        fontSize: 12,
        fontVariantNumeric: 'tabular-nums',
        width: 64, textAlign: 'left',
        color: 'rgba(246,244,239,0.55)',
      }}>
        {fmt(duration)}
      </div>
    </div>
  );
}

function IconButton({ children, onClick, title }) {
  const [hover, setHover] = React.useState(false);
  return (
    <button
      onClick={onClick}
      title={title}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: 28, height: 28,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: hover ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: 6,
        color: '#f6f4ef',
        cursor: 'pointer',
        padding: 0,
        transition: 'background 120ms',
      }}
    >
      {children}
    </button>
  );
}


Object.assign(window, {
  Easing, interpolate, animate, clamp,
  TimelineContext, useTime, useTimeline,
  Sprite, SpriteContext, useSprite,
  TextSprite, ImageSprite, RectSprite,
  Stage, PlaybackBar,
});

// ═════════════════════════════════════════════════════════════════════════════
//  NEXTRUN — 次世代ランニングシューズ コレクション リール (9:16 / 1080×1920 / 25s)
// ═════════════════════════════════════════════════════════════════════════════

const W = 1080, H = 1920, DUR = 25;
const DISP = 'Anton, sans-serif';
const JP   = '"Noto Sans JP", sans-serif';

const INTRO_END = 3.0;
const SLIDE_DUR = 3.0;
const CTA_START = 21.0;

const SHOES = [
  { src:'assets/shoe-red.png',    num:'01', en:'RACE',    jp:'スピードの限界を、超えろ。', tag:'RACING',    accent:'#ff2e2e', glow:'rgba(255,46,46,0.55)',  light:false },
  { src:'assets/shoe-gold.png',   num:'02', en:'PREMIUM', jp:'上質を、足元から。',         tag:'LIFESTYLE', accent:'#c79a3f', glow:'rgba(199,154,63,0.45)', light:true  },
  { src:'assets/shoe-blue.png',   num:'03', en:'FUTURE',  jp:'未来を、走り抜ける。',       tag:'TECH',      accent:'#39b6ff', glow:'rgba(57,182,255,0.6)',  light:false },
  { src:'assets/shoe-lime.png',   num:'04', en:'URBAN',   jp:'街を、駆け抜けろ。',         tag:'CITY',      accent:'#c6f000', glow:'rgba(198,240,0,0.5)',   light:false },
  { src:'assets/shoe-trail.png',  num:'05', en:'TRAIL',   jp:'どんな道も、踏破する。',     tag:'OUTDOOR',   accent:'#ef7a2a', glow:'rgba(239,122,42,0.55)', light:false },
  { src:'assets/shoe-purple.png', num:'06', en:'DAILY',   jp:'毎日を、軽やかに。',         tag:'EVERYDAY',  accent:'#ff6f8b', glow:'rgba(255,111,139,0.5)', light:true  },
];

const slideStart = (i) => INTRO_END + i * SLIDE_DUR;
const BOUNDARIES = [
  { t: 3.0,  color:'#ff2e2e' },
  { t: 6.0,  color:'#c79a3f' },
  { t: 9.0,  color:'#39b6ff' },
  { t: 12.0, color:'#c6f000' },
  { t: 15.0, color:'#ef7a2a' },
  { t: 18.0, color:'#ff6f8b' },
  { t: 21.0, color:'#ffffff' },
];

// ── Diagonal speed streaks ───────────────────────────────────────────────────
function SpeedStreaks({ color, count = 7, opacity = 0.5 }) {
  const t = useTime();
  const streaks = [];
  for (let i = 0; i < count; i++) {
    const seed = i * 137.5;
    const top = (seed % 100);
    const len = 180 + (seed % 7) * 90;
    const speed = 1 + (i % 4) * 0.55;
    const x = ((t * speed * 520 + seed * 9) % (W + 800)) - 600;
    streaks.push(
      <div key={i} style={{
        position:'absolute', top: `${top}%`, left: x,
        width: len, height: 3 + (i % 3),
        background:`linear-gradient(90deg, transparent, ${color})`,
        opacity: opacity * (0.4 + (i % 3) * 0.3),
        transform:'rotate(-18deg)', borderRadius: 3,
      }}/>
    );
  }
  return <div style={{ position:'absolute', inset:0, overflow:'hidden', pointerEvents:'none' }}>{streaks}</div>;
}

// ── A single shoe showcase slide ─────────────────────────────────────────────
function Slide({ shoe }) {
  const { localTime, progress } = useSprite();
  const enter = Easing.easeOutCubic(clamp(localTime / 0.55, 0, 1));
  const imgScale = (1.05 + 0.11 * progress) * (1 + (1 - enter) * 0.05);
  const imgX = (1 - enter) * 90;
  const imgOpacity = clamp(localTime / 0.4, 0, 1);

  const stagger = (d, dur = 0.5) =>
    Easing.easeOutCubic(clamp((localTime - d) / dur, 0, 1));
  const eNum  = stagger(0.10);
  const eTag  = stagger(0.28);
  const eEn   = stagger(0.40);
  const eJp   = stagger(0.54);
  const eLine = Easing.easeOutCubic(clamp((localTime - 0.42) / 0.5, 0, 1));

  const bg = shoe.light
    ? `radial-gradient(120% 90% at 50% 35%, #ffffff 0%, #efe9f2 55%, #d9d0e0 100%)`
    : `radial-gradient(120% 90% at 50% 30%, #14151a 0%, #0a0a0c 70%, #050506 100%)`;

  return (
    <div style={{ position:'absolute', inset:0, overflow:'hidden', background: bg }}>
      {/* themed color wash behind shoe */}
      <div style={{
        position:'absolute', inset:0,
        background:`radial-gradient(70% 50% at 50% 40%, ${shoe.glow} 0%, transparent 60%)`,
        opacity: 0.55 + 0.25 * Math.sin(localTime * 1.4),
      }}/>
      <SpeedStreaks color={shoe.accent} opacity={shoe.light ? 0.28 : 0.5} />

      {/* full-bleed product photo */}
      <div style={{
        position:'absolute', left:0, right:0, top:0, bottom:0,
        backgroundImage:`url(${shoe.src})`,
        backgroundSize:'cover', backgroundPosition:'center 42%',
        transform:`scale(${imgScale}) translateX(${imgX}px)`,
        transformOrigin:'center 42%',
        opacity: imgOpacity,
      }}/>

      {/* bottom scrim for legibility */}
      <div style={{
        position:'absolute', left:0, right:0, bottom:0, height:'58%',
        background:'linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.62) 38%, rgba(0,0,0,0) 100%)',
      }}/>

      {/* giant ghost number */}
      <div style={{
        position:'absolute', top: 200 - (1-eNum)*40, right: 36,
        fontFamily: DISP, fontSize: 540, lineHeight: 0.8,
        color:'transparent', WebkitTextStroke:`3px ${shoe.accent}`,
        opacity: eNum * (shoe.light ? 0.32 : 0.22),
      }}>{shoe.num}</div>

      {/* text block */}
      <div style={{ position:'absolute', left: 70, bottom: 230, right: 70 }}>
        <div style={{ display:'flex', alignItems:'center', gap:18, opacity:eTag, transform:`translateY(${(1-eTag)*14}px)` }}>
          <span style={{ width: 46 * eLine, height: 5, background: shoe.accent, display:'block', borderRadius:3 }}/>
          <span style={{ fontFamily: JP, fontWeight:700, fontSize:30, letterSpacing:'0.42em', color: shoe.accent }}>{shoe.tag}</span>
        </div>
        <div style={{
          fontFamily: DISP, fontSize: 215, lineHeight:0.92, color:'#fff', marginTop: 6,
          letterSpacing:'-0.01em',
          opacity:eEn, transform:`translateY(${(1-eEn)*26}px)`,
          textShadow:`0 8px 40px ${shoe.glow}`,
        }}>{shoe.en}</div>
        <div style={{
          fontFamily: JP, fontWeight:900, fontSize: 60, color:'#fff', marginTop: 18,
          letterSpacing:'0.01em',
          opacity:eJp, transform:`translateY(${(1-eJp)*20}px)`,
        }}>{shoe.jp}</div>
      </div>

      {/* bottom index line */}
      <div style={{
        position:'absolute', left:70, right:70, bottom: 150,
        display:'flex', alignItems:'center', gap:20,
        opacity: eJp,
      }}>
        <div style={{ flex:1, height:2, background:'rgba(255,255,255,0.25)', position:'relative', overflow:'hidden' }}>
          <div style={{ position:'absolute', left:0, top:0, bottom:0, width:`${eLine*100}%`, background:shoe.accent }}/>
        </div>
        <span style={{ fontFamily: DISP, fontSize: 34, color:'#fff' }}>{shoe.num}<span style={{opacity:0.45}}> / 06</span></span>
      </div>
    </div>
  );
}

// ── Wipe panel covering each cut ─────────────────────────────────────────────
function Wipe({ color }) {
  const { progress } = useSprite();
  // panel center crosses the screen at progress 0.5 (the cut moment)
  const x = interpolate([0, 0.5, 1], [-120, 0, 120], Easing.easeInOutCubic)(progress);
  const skew = (0.5 - Math.abs(progress - 0.5)) * 24;
  return (
    <div style={{ position:'absolute', inset:0, overflow:'hidden', pointerEvents:'none' }}>
      <div style={{
        position:'absolute', top:-80, bottom:-80, left:0, width:'150%',
        background: color,
        transform:`translateX(${x}%) skewX(-${skew}deg)`,
      }}/>
    </div>
  );
}

// ── Persistent top chrome ────────────────────────────────────────────────────
function TopChrome() {
  const t = useTime();
  if (t < INTRO_END - 0.2 || t > CTA_START + 0.1) return null;
  const idx = clamp(Math.floor((t - INTRO_END) / SLIDE_DUR), 0, 5);
  const inB = t >= CTA_START;
  return (
    <div style={{ position:'absolute', top:64, left:70, right:70, display:'flex', alignItems:'center', justifyContent:'space-between', mixBlendMode:'difference' }}>
      <div style={{ display:'flex', alignItems:'center', gap:14 }}>
        <span style={{ fontFamily:DISP, fontSize:42, color:'#fff', letterSpacing:'0.04em' }}>NEXTRUN</span>
        <span style={{ fontFamily:JP, fontWeight:700, fontSize:20, color:'#fff', letterSpacing:'0.3em', opacity:0.8 }}>2026</span>
      </div>
      <div style={{ display:'flex', gap:8 }}>
        {SHOES.map((s,i)=>(
          <span key={i} style={{ width: i===idx && !inB ? 36 : 14, height:6, borderRadius:3, background:'#fff', opacity: i===idx&&!inB?1:0.4, transition:'none' }}/>
        ))}
      </div>
    </div>
  );
}

// ── Intro ────────────────────────────────────────────────────────────────────
function Intro() {
  const { localTime } = useSprite();
  const t = localTime;
  const k = (d, dur=0.5) => Easing.easeOutCubic(clamp((t-d)/dur,0,1));
  const out = Easing.easeInCubic(clamp((t - 2.55)/0.45,0,1));
  const eyebrow = k(0.2);
  const l1 = k(0.55, 0.6), l2 = k(0.8, 0.6);
  const accent = k(1.2, 0.5);
  const sub = k(1.7, 0.5);
  return (
    <div style={{ position:'absolute', inset:0, overflow:'hidden', background:'radial-gradient(120% 80% at 50% 30%, #16171c 0%, #08080a 70%, #050505 100%)', opacity:1-out }}>
      <SpeedStreaks color="#ffffff" opacity={0.4} />
      <div style={{
        position:'absolute', left:70, top: 360 - out*40, right:70,
      }}>
        <div style={{ fontFamily:JP, fontWeight:700, fontSize:30, letterSpacing:'0.5em', color:'#ff2e2e', opacity:eyebrow, transform:`translateX(${(1-eyebrow)*-30}px)` }}>NEXT GENERATION</div>
        <div style={{ fontFamily:JP, fontWeight:900, fontSize:118, lineHeight:1.05, color:'#fff', marginTop:24, opacity:l1, transform:`translateY(${(1-l1)*40}px)` }}>次世代の</div>
        <div style={{ fontFamily:JP, fontWeight:900, fontSize:118, lineHeight:1.05, color:'#fff', opacity:l2, transform:`translateY(${(1-l2)*40}px)` }}>ランニング<br/>シューズ。</div>
        <div style={{ display:'flex', alignItems:'center', gap:20, marginTop:46, opacity:accent }}>
          <span style={{ width: 120*accent, height:8, background:'#ff2e2e', display:'block', borderRadius:4 }}/>
          <span style={{ fontFamily:DISP, fontSize:40, color:'#fff' }}>6 COLORS · 6 STORIES</span>
        </div>
        <div style={{ fontFamily:JP, fontWeight:700, fontSize:36, color:'rgba(255,255,255,0.65)', marginTop:34, opacity:sub }}>今、ここに。</div>
      </div>
    </div>
  );
}

// ── CTA finale ───────────────────────────────────────────────────────────────
function CTA() {
  const { localTime } = useSprite();
  const t = localTime;
  const k = (d, dur=0.5) => Easing.easeOutCubic(clamp((t-d)/dur,0,1));
  const grid = (i) => Easing.easeOutBack(clamp((t - 0.25 - i*0.07)/0.55,0,1));
  const head = k(0.7, 0.6);
  const head2 = k(1.0, 0.6);
  const btn = k(1.5, 0.5);
  const pulse = 1 + Math.sin(t * 4) * 0.03;
  return (
    <div style={{ position:'absolute', inset:0, overflow:'hidden', background:'radial-gradient(120% 80% at 50% 28%, #17181d 0%, #08080a 72%, #050505 100%)' }}>
      <SpeedStreaks color="#ff2e2e" opacity={0.32} />
      {/* thumbnails grid */}
      <div style={{ position:'absolute', top:300, left:70, right:70, display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:18 }}>
        {SHOES.map((s,i)=>(
          <div key={i} style={{
            aspectRatio:'1', borderRadius:18, overflow:'hidden',
            backgroundImage:`url(${s.src})`, backgroundSize:'cover', backgroundPosition:'center',
            transform:`scale(${grid(i)})`, opacity: clamp(grid(i),0,1),
            border:`2px solid ${s.accent}`, boxShadow:`0 10px 30px ${s.glow}`,
          }}/>
        ))}
      </div>
      <div style={{ position:'absolute', left:70, right:70, top: 840 }}>
        <div style={{ fontFamily:JP, fontWeight:900, fontSize:78, lineHeight:1.18, color:'#fff', opacity:head, transform:`translateY(${(1-head)*30}px)` }}>
          次世代のシューズが、
        </div>
        <div style={{ fontFamily:JP, fontWeight:900, fontSize:78, lineHeight:1.18, color:'#fff', opacity:head2, transform:`translateY(${(1-head2)*30}px)` }}>
          <span style={{ color:'#ff2e2e' }}>今</span>ここに。
        </div>
        {/* button */}
        <div style={{ marginTop:70, opacity:btn, transform:`scale(${pulse})`, transformOrigin:'left center' }}>
          <div style={{
            display:'inline-flex', alignItems:'center', gap:24,
            background:'#ff2e2e', color:'#fff', padding:'34px 56px', borderRadius:100,
            fontFamily:JP, fontWeight:900, fontSize:54,
            boxShadow:'0 20px 60px rgba(255,46,46,0.5)',
          }}>
            今すぐチェック
            <span style={{ fontFamily:DISP, fontSize:54 }}>→</span>
          </div>
        </div>
        <div style={{ marginTop:54, fontFamily:DISP, fontSize:46, color:'#fff', letterSpacing:'0.04em', opacity:btn }}>
          NEXTRUN <span style={{ color:'#ff2e2e' }}>·</span> 2026 COLLECTION
        </div>
      </div>
    </div>
  );
}

// ── Root ─────────────────────────────────────────────────────────────────────
function ShoeReel() {
  return (
    <Stage width={W} height={H} duration={DUR} background="#050505" persistKey="nextrun-reel">
      <Sprite start={0} end={INTRO_END + 0.5}><Intro/></Sprite>
      {SHOES.map((s,i)=>(
        <Sprite key={i} start={slideStart(i)} end={slideStart(i)+SLIDE_DUR}>
          <Slide shoe={s}/>
        </Sprite>
      ))}
      {BOUNDARIES.map((b,i)=>(
        <Sprite key={'w'+i} start={b.t-0.28} end={b.t+0.28}>
          <Wipe color={b.color}/>
        </Sprite>
      ))}
      <TopChrome/>
      <Sprite start={CTA_START} end={DUR + 0.5}><CTA/></Sprite>
    </Stage>
  );
}

window.ShoeReel = ShoeReel;

