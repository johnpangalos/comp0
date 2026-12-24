import { Portraits } from "../portraits.js";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Button, Radio, RadioGroup, Slider, Status } from "@comp0/react";
import { CheckIcon, PauseIcon, PlayIcon } from "@heroicons/react/16/solid";

// Each bar shows the relative RMS level of one of 64 equal parts of the clip.
const tracks = [
  {
    title: "Tidepool",
    notes: [
      { author: "Maya", time: 4, text: "Keep the plucks this close to the listener." },
      { author: "Jon", time: 10, text: "Can the bell come in a little softer?" },
    ],
    src: "/audio/tidepool.mp3",
    levels: [
      81, 48, 40, 45, 61, 57, 67, 51, 100, 61, 46, 47, 53, 59, 70, 50, 78, 53, 35, 50, 62, 61, 68,
      63, 87, 51, 41, 46, 60, 55, 66, 52, 91, 55, 38, 50, 66, 65, 65, 59, 92, 57, 40, 42, 58, 55,
      58, 50, 84, 56, 44, 51, 64, 67, 64, 56, 93, 56, 41, 45, 53, 41, 29, 11,
    ],
    description: "Soft chords under a rippling plucked melody. A high bell enters halfway through.",
  },
  {
    title: "Afterhours",
    notes: [
      { author: "Priya", time: 3, text: "Leave a beat of space before the bass." },
      { author: "Maya", time: 8, text: "Bring the hi-hat down under the kick." },
    ],
    src: "/audio/afterhours.mp3",
    levels: [
      95, 44, 27, 69, 71, 76, 70, 78, 100, 55, 29, 57, 70, 71, 73, 77, 91, 54, 29, 69, 73, 81, 73,
      82, 92, 49, 28, 68, 73, 78, 77, 78, 99, 56, 33, 73, 75, 83, 74, 74, 95, 63, 34, 68, 73, 87,
      84, 75, 92, 59, 33, 70, 77, 77, 84, 77, 100, 62, 36, 73, 71, 55, 38, 13,
    ],
    description: "A low kick and ticking hi-hat play beneath a syncopated bass line.",
  },
  {
    title: "Lanterns",
    notes: [
      { author: "Jon", time: 5, text: "I love how the chimes overlap here." },
      { author: "Priya", time: 20, text: "Give the last chord a longer tail." },
    ],
    src: "/audio/lanterns.mp3",
    levels: [
      27, 24, 48, 52, 59, 68, 69, 68, 60, 40, 41, 42, 72, 100, 100, 75, 55, 40, 53, 53, 62, 83, 96,
      84, 69, 48, 52, 52, 58, 70, 76, 71, 55, 43, 48, 51, 56, 61, 71, 67, 65, 40, 50, 57, 64, 59,
      69, 69, 64, 44, 53, 55, 61, 58, 60, 60, 52, 40, 45, 45, 54, 57, 45, 17,
    ],
    description: "Slow, overlapping chimes rise above a sustained chord and fade away.",
  },
];

type Draft = { time: number; text: string };
type Note = Draft & { author: string };

function clock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

export function Example() {
  const id = useId();
  const audio = useRef<HTMLAudioElement>(null);
  const [track, setTrack] = useState(tracks[0]!);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState<Record<string, Note[]>>({});
  const [drafts, setDrafts] = useState<Record<string, Draft | undefined>>({});
  const [announcement, setAnnouncement] = useState("");
  const draft = drafts[track.src];
  const comments = notes[track.src] ?? track.notes;
  const PlaybackIcon = playing ? PauseIcon : PlayIcon;

  // The docs host can serve a whole clip without supporting byte ranges.
  // A local blob keeps even those responses seekable in the media element.
  useEffect(() => {
    const player = audio.current;
    if (!player) return;
    const controller = new AbortController();
    const { signal } = controller;
    let url: string | undefined;
    fetch(track.src, { signal })
      .then((response) => {
        if (!response.ok) throw new Error(response.statusText);
        return response.blob();
      })
      .then((clip) => {
        if (signal.aborted) return;
        url = URL.createObjectURL(clip);
        player.src = url;
      })
      .catch(() => {
        if (!signal.aborted) setError("Audio unavailable. Choose another track.");
      });
    return () => {
      controller.abort();
      if (!player.paused) player.pause();
      if (url) URL.revokeObjectURL(url);
    };
  }, [track.src]);

  function select(src: string) {
    const next = tracks.find((item) => item.src === src);
    if (!next || next === track) return;
    setTrack(next);
    setPlaying(false);
    setPosition(0);
    setDuration(0);
    setError("");
    setAnnouncement("");
  }

  async function toggle() {
    const player = audio.current;
    if (!player) return;
    if (!player.paused) {
      player.pause();
      return;
    }
    setError("");
    try {
      await player.play();
    } catch (reason) {
      if (
        player !== audio.current ||
        (reason instanceof DOMException && reason.name === "AbortError")
      )
        return;
      setError("Playback failed. Try again or choose another track.");
    }
  }

  function seek(time: number) {
    if (!audio.current || !duration) return;
    audio.current.currentTime = time;
    setPosition(time);
  }

  function addNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft?.text.trim()) return;
    const note = { author: "You", time: draft.time, text: draft.text.trim() };
    setNotes({ ...notes, [track.src]: [...comments, note].sort((a, b) => a.time - b.time) });
    setDrafts({ ...drafts, [track.src]: undefined });
    event.currentTarget.querySelector("input")?.focus();
    setAnnouncement(`Note added at ${clock(note.time)} on ${track.title}.`);
  }

  return (
    <div className="grid w-full max-w-xl gap-5 rounded-2xl border border-zinc-200 p-4 shadow-sm sm:p-6 dark:border-zinc-800 text-sm text-zinc-950 dark:text-zinc-50">
      <RadioGroup value={track.src} onChange={select} className="min-w-0">
        <legend className="mb-2 font-semibold">Choose a track</legend>
        <div className="grid grid-cols-3 gap-2">
          {tracks.map((item) => (
            <Radio
              key={item.src}
              value={item.src}
              className="group relative grid min-w-0 cursor-pointer gap-2 rounded-xl border border-zinc-200 p-1.5 pb-2 text-center text-xs font-medium wrap-anywhere sm:text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800 outline-offset-2 data-checked:border-zinc-900 data-checked:bg-zinc-50 data-checked:text-zinc-950 data-focus-visible:outline-2 data-focus-visible:outline-teal-700 dark:border-zinc-700 dark:data-checked:border-zinc-100 dark:data-checked:bg-zinc-800 dark:data-checked:text-zinc-50 dark:data-focus-visible:outline-teal-300"
            >
              <img
                src={item.src.replace(".mp3", ".webp")}
                alt=""
                className="aspect-square w-full rounded-lg object-cover"
              />
              {item.title}
              <CheckIcon
                aria-hidden="true"
                className="absolute top-3 right-3 size-5 rounded-full bg-white p-0.5 text-zinc-950 shadow-sm invisible group-data-checked:visible"
              />
            </Radio>
          ))}
        </div>
      </RadioGroup>
      <audio
        key={track.src}
        ref={audio}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
        onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => setError("Audio unavailable. Choose another track.")}
      >
        <track
          kind="captions"
          src={track.src.replace(".mp3", ".vtt")}
          srcLang="en"
          label="English"
          default
        />
      </audio>
      <div className="grid gap-3 rounded-xl bg-zinc-100 p-4 dark:bg-zinc-900">
        <div className="flex items-center gap-3">
          <Button
            aria-label={`${playing ? "Pause" : "Play"} ${track.title}`}
            disabled={!duration}
            onClick={toggle}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200 outline-offset-2 focus-visible:outline-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-300 font-medium shadow-xs"
          >
            <PlaybackIcon className="size-5" aria-hidden="true" />
          </Button>
          <div className="grid min-w-0 flex-1 gap-1">
            <div className="flex flex-wrap justify-between gap-1">
              <label htmlFor={id} className="font-medium">
                Seek in {track.title}
              </label>
              <span className="font-mono text-xs tabular-nums">
                {clock(position)} / {clock(duration)}
              </span>
            </div>
            <div className="relative flex h-11 items-center gap-px rounded-md has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-zinc-500 sm:gap-0.5">
              {track.levels.map((level, index) => (
                <span
                  aria-hidden="true"
                  key={index}
                  className="flex-1 rounded-full bg-zinc-400 data-played:bg-teal-700 dark:bg-zinc-600 dark:data-played:bg-teal-300"
                  data-played={index * duration < position * track.levels.length ? "" : undefined}
                  style={{ height: level + "%" }}
                />
              ))}
              <Slider
                id={id}
                min={0}
                max={Math.round(duration)}
                step={1}
                disabled={!duration}
                value={Math.floor(position)}
                onChange={seek}
                aria-valuetext={`${Math.floor(position)} of ${Math.round(duration)} seconds`}
                className="absolute inset-0 h-full w-full cursor-pointer appearance-none bg-transparent outline-none forced-colors:appearance-auto [&::-moz-range-thumb]:h-11 [&::-moz-range-thumb]:w-1 [&::-moz-range-thumb]:border-none [&::-moz-range-thumb]:bg-current [&::-webkit-slider-thumb]:h-11 [&::-webkit-slider-thumb]:w-1 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-current"
              />
            </div>
          </div>
        </div>
        <p className="text-sm/5 text-zinc-600 dark:text-zinc-400">{track.description}</p>
        {error && <p role="alert">{error}</p>}
      </div>
      <form className="grid gap-2" onSubmit={addNote}>
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={`${id}-note`} className="font-semibold">
            Review note
          </label>
          <Portraits names={comments.map((note) => note.author)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            id={`${id}-note`}
            type="text"
            required
            value={draft?.text ?? ""}
            className="w-full sm:w-auto min-h-10 min-w-0 flex-auto rounded-lg border border-zinc-500 dark:border-zinc-500 px-3 text-base outline-teal-700 sm:text-sm dark:outline-teal-300 shadow-xs"
            aria-describedby={`${id}-hint`}
            placeholder="What do you hear?"
            onChange={(event) => {
              const text = event.currentTarget.value;
              const time = draft?.time ?? Math.floor(audio.current?.currentTime ?? position);
              setDrafts({ ...drafts, [track.src]: text ? { time, text } : undefined });
              setAnnouncement("");
            }}
          />
          <Button
            type="submit"
            disabled={!duration || !draft?.text.trim()}
            className="w-full sm:w-auto min-h-10 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 shadow-xs px-3 font-medium text-white outline-offset-2 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
          >
            Add at {clock(draft?.time ?? position)}
          </Button>
        </div>
        <p id={`${id}-hint`} className="text-xs text-zinc-600 dark:text-zinc-300">
          Typing pins the time. Notes stay on this track until you leave the page.
        </p>
      </form>
      <Status className="sr-only">{announcement}</Status>
      {comments.length > 0 && (
        <ol
          aria-label={`Notes on ${track.title}`}
          className="divide-y divide-zinc-200 border-t border-zinc-200 dark:divide-zinc-700 dark:border-zinc-700"
        >
          {comments.map((note, index) => (
            <li key={index} className="flex items-start gap-3 py-3">
              <Button
                className="min-h-8 shrink-0 rounded-md bg-zinc-100 px-2 font-mono text-xs font-medium hover:underline dark:bg-zinc-800"
                onClick={() => seek(note.time)}
                disabled={!duration}
              >
                <span className="sr-only">Jump to </span>
                {clock(note.time)}
              </Button>
              <div className="flex min-w-0 items-start gap-2">
                <Portraits names={[note.author]} size={28} />
                <span className="wrap-anywhere">
                  <b className="block font-medium">{note.author}</b>
                  {note.text}
                </span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
