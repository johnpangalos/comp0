import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState } from "react";
import { Button, Slider, Status, ToggleButton } from "@comp0/react";
import {
  ArrowPathIcon,
  BackwardIcon,
  ForwardIcon,
  PauseIcon,
  PlayIcon,
} from "@heroicons/react/16/solid";
import { clips, flight, fps, type Clip } from "../data/flight.js";
import { scene, type View, type Face } from "../data/lighthouse.js";
import { home, useOrbit } from "../orbit.js";
import { Portraits } from "../portraits.js";

type Draft = { frame: number; view: View; text: string };
type Note = Draft & { author: string };

const initial: Record<Clip, Note[]> = {
  circuit: [
    {
      frame: 26,
      author: "Maya",
      view: home,
      text: "Hold this silhouette against the tower a little longer.",
    },
    {
      frame: 111,
      author: "Jon",
      view: { ...home, yaw: 3.4 },
      text: "Check the wing clearance from the far side.",
    },
  ],
  roll: [
    {
      frame: 23,
      author: "Priya",
      view: home,
      text: "Give the plane another beat at the top of the roll.",
    },
  ],
};

function timecode(frame: number) {
  return [Math.floor(frame / fps), frame % fps]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

function Stage({ view, clip, frame }: { view: View; clip: Clip; frame: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const draw = useRef<((layer: Face[]) => void) | undefined>(undefined);
  useLayoutEffect(() => {
    if (canvas.current) draw.current = scene(view).draw(canvas.current);
  }, [view]);
  useLayoutEffect(() => {
    draw.current?.(flight(clip, frame));
  }, [view, clip, frame]);
  return (
    <canvas
      ref={canvas}
      width={960}
      height={600}
      className="block w-full drop-shadow-xl"
      aria-label={clips[clip].description}
    />
  );
}

export function Example() {
  const id = useId();
  const [clip, setClip] = useState<Clip>("circuit");
  const [view, setView] = useState(home);
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [notes, setNotes] = useState(initial);
  const [drafts, setDrafts] = useState<Partial<Record<Clip, Draft>>>({});
  const [message, setMessage] = useState("");
  const draft = drafts[clip];
  const comments = notes[clip];
  const count = clips[clip].frames;
  const last = count - 1;
  const orbit = useOrbit(view, setView);
  const PlayPause = playing ? PauseIcon : PlayIcon;
  const currentFrame = useEffectEvent(() => frame);

  // Sample elapsed time, not the number of refreshes. Changing speed or
  // looping starts a new clock from the frame already on screen.
  useEffect(() => {
    if (!playing) return;
    const start = currentFrame();
    const origin = performance.now();
    let request: number;
    function tick(now: number) {
      const offset = Math.floor((Math.max(0, now - origin) * fps * speed) / 1000);
      if (!loop && start + offset >= count) {
        setFrame(count - 1);
        setPlaying(false);
        return;
      }
      setFrame((start + offset) % count);
      request = requestAnimationFrame(tick);
    }
    request = requestAnimationFrame(tick);
    function pauseWhenHidden() {
      if (document.hidden) setPlaying(false);
    }
    document.addEventListener("visibilitychange", pauseWhenHidden);
    return () => {
      cancelAnimationFrame(request);
      document.removeEventListener("visibilitychange", pauseWhenHidden);
    };
  }, [playing, loop, speed, count]);

  function seek(next: number) {
    setPlaying(false);
    setFrame(next);
  }
  function toggle() {
    if (!playing && frame === last) setFrame(0);
    setPlaying(!playing);
  }

  return (
    <div className="grid w-full max-w-3xl grid-cols-1 gap-4 text-sm">
      <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-between">
        <label className="flex items-center gap-2 font-medium">
          Clip
          <select
            className="min-h-9 rounded-lg border border-zinc-500 bg-white px-2 shadow-xs dark:border-zinc-500 dark:bg-zinc-900"
            value={clip}
            onChange={(event) => {
              setClip(event.target.value as Clip);
              seek(0);
              setView(home);
              setMessage("");
            }}
          >
            {Object.entries(clips).map(([key, item]) => (
              <option key={key} value={key}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
        <span className="text-xs tabular-nums text-zinc-600 dark:text-zinc-300">
          Frame {frame + 1} / {count} · {fps} fps
        </span>
      </div>
      <div className="grid gap-2">
        <figure
          {...orbit.keyboard}
          aria-label="Animation camera"
          aria-describedby={id}
          className="touch-none cursor-grab overflow-hidden rounded-xl bg-linear-to-b from-sky-200 via-sky-50 to-orange-100 outline-offset-2 select-none active:cursor-grabbing dark:from-indigo-950 dark:via-slate-800 dark:to-cyan-950"
          {...orbit.drag}
        >
          <Stage frame={frame} view={view} clip={clip} />
        </figure>
        {orbit.buttons}
        <p id={id} className="text-center text-xs text-zinc-600 dark:text-zinc-300">
          Drag or use arrow keys to orbit, even during playback.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2 rounded-xl border border-zinc-200 p-3 shadow-xs dark:border-zinc-800">
        <div className="relative mx-2 h-10">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-1 h-3 bg-[repeating-linear-gradient(90deg,currentColor_0_1px,transparent_1px_100%)] text-zinc-300 dark:text-zinc-600"
            style={{ backgroundSize: `${(fps / 4 / last) * 100}% 100%` }}
          />
          {comments.map((note, index) => (
            <span
              key={index}
              aria-hidden="true"
              className="absolute top-0 h-4 w-1 -translate-x-1/2 rounded-full bg-teal-700 dark:bg-teal-400"
              style={{ left: `${(100 * note.frame) / last}%` }}
            />
          ))}
          <Slider
            aria-label="Animation frame"
            aria-valuetext={`Frame ${frame + 1} of ${count}`}
            min={0}
            max={last}
            step={1}
            value={frame}
            onChange={seek}
            onPointerDown={() => setPlaying(false)}
            className="absolute top-2 -left-2 h-8 w-[calc(100%+1rem)] cursor-pointer accent-teal-700 dark:accent-teal-400"
          />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-between">
          <div className="flex items-center gap-1">
            <Button
              aria-label="Previous frame"
              disabled={frame === 0}
              onClick={() => seek(frame - 1)}
              className="grid size-9 place-items-center rounded-lg hover:bg-zinc-100 disabled:opacity-40 dark:hover:bg-zinc-800"
            >
              <BackwardIcon className="size-4" />
            </Button>
            <Button
              aria-label={playing ? "Pause animation" : "Play animation"}
              onClick={toggle}
              className="grid size-10 place-items-center rounded-full bg-zinc-900 text-white shadow-sm hover:bg-zinc-700 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              <PlayPause className="size-5" />
            </Button>
            <Button
              aria-label="Next frame"
              disabled={frame === last}
              onClick={() => seek(frame + 1)}
              className="grid size-9 place-items-center rounded-lg hover:bg-zinc-100 disabled:opacity-40 dark:hover:bg-zinc-800"
            >
              <ForwardIcon className="size-4" />
            </Button>
            <span className="ml-1 font-mono text-xs tabular-nums" title="Seconds and frames">
              {timecode(frame)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ToggleButton
              selected={loop}
              onChange={setLoop}
              className="flex min-h-9 items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 font-medium data-selected:border-teal-700 data-selected:bg-teal-50 data-selected:text-teal-900 dark:border-zinc-700 dark:data-selected:border-teal-400 dark:data-selected:bg-teal-950 dark:data-selected:text-teal-100"
            >
              <ArrowPathIcon className="size-4" />
              Loop
            </ToggleButton>
            <select
              aria-label="Playback speed"
              value={speed}
              onChange={(event) => setSpeed(Number(event.target.value))}
              className="min-h-9 rounded-lg border border-zinc-500 bg-white px-2 dark:border-zinc-500 dark:bg-zinc-900"
            >
              {[0.25, 0.5, 1, 1.5, 2].map((rate) => (
                <option key={rate} value={rate}>
                  {rate}×
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <form
        className="grid grid-cols-1 gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!draft?.text.trim()) return;
          const note = { ...draft, text: draft.text.trim(), author: "You" };
          setNotes({ ...notes, [clip]: [...comments, note].sort((a, b) => a.frame - b.frame) });
          setDrafts({ ...drafts, [clip]: undefined });
          setMessage(`Note saved at frame ${note.frame + 1}.`);
          event.currentTarget.querySelector("input")?.focus();
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={id + "-note"} className="font-semibold">
            Frame note
          </label>
          <Portraits names={comments.map((item) => item.author)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            id={id + "-note"}
            placeholder="What should change?"
            required
            className="min-h-10 min-w-0 flex-auto rounded-lg border border-zinc-500 px-3 text-base shadow-xs sm:text-sm dark:border-zinc-500"
            value={draft?.text ?? ""}
            onChange={(event) => {
              const text = event.target.value;
              setPlaying(false);
              const anchor = draft ?? { frame, view };
              setDrafts({ ...drafts, [clip]: text ? { ...anchor, text } : undefined });
              setMessage("");
            }}
          />
          <Button
            type="submit"
            disabled={!draft?.text.trim()}
            className="min-h-10 flex-auto rounded-lg bg-zinc-900 px-3 font-medium text-white tabular-nums disabled:opacity-50 sm:flex-none dark:bg-white dark:text-zinc-950"
          >
            Add at frame {(draft?.frame ?? frame) + 1}
          </Button>
        </div>
        <p className="text-xs text-zinc-600 dark:text-zinc-300">
          Typing saves this frame and angle. Choose a note to return to both.
        </p>
      </form>
      <Status className="sr-only">{message}</Status>
      <ol aria-label="Frame notes" className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {comments.map((note, index) => (
          <li key={index}>
            <Button
              onClick={() => {
                seek(note.frame);
                setView(note.view);
              }}
              className="flex w-full items-center gap-3 rounded-lg px-2 py-3 text-left hover:bg-zinc-50 dark:hover:bg-zinc-900"
            >
              <Portraits names={[note.author]} size={30} />
              <span className="grid min-w-0 gap-1 wrap-anywhere">
                <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
                  {note.author} · Frame {note.frame + 1}
                </span>
                {note.text}
              </span>
            </Button>
          </li>
        ))}
      </ol>
    </div>
  );
}
