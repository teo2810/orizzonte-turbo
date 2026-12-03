import { useEffect, useRef, useState } from "react";
import { Flame, House, LocateFixed, Play, Volume2, VolumeX } from "lucide-react";
import { createGame, CAR_IDS, THEME_IDS, type CarId, type GameHandle, type ThemeId } from "@/game/engine";
import {
  IconBones,
  IconGarden,
  IconHunter,
  IconKitchen,
  IconMud,
  IconRod,
  IconRoom,
  IconScorch,
  IconShark,
  IconStar,
  IconTwin,
} from "@/game/icons";

const SAVE_KEY = "orizzonte-turbo-v1";

const CAR_ICON = {
  twin: IconTwin,
  bones: IconBones,
  shark: IconShark,
  mud: IconMud,
  rod: IconRod,
  scorch: IconScorch,
  hunter: IconHunter,
} as const;

const CAR_LABEL: Record<CarId, string> = {
  twin: "Auto arancione due motori",
  bones: "Auto ossa buffa",
  shark: "Auto squalo",
  mud: "Auto fango",
  rod: "Auto rossa stelle",
  scorch: "Auto fiamme",
  hunter: "Auto verde",
};

const TRACK_ICON = {
  room: IconRoom,
  kitchen: IconKitchen,
  garden: IconGarden,
} as const;

const TRACK_LABEL: Record<ThemeId, string> = {
  room: "Pista cameretta",
  kitchen: "Pista cucina",
  garden: "Pista giardino",
};

function isCar(value: unknown): value is CarId {
  return typeof value === "string" && (CAR_IDS as readonly string[]).includes(value);
}

function isTheme(value: unknown): value is ThemeId {
  return typeof value === "string" && (THEME_IDS as readonly string[]).includes(value);
}

function readSave() {
  const fallback = { car: "twin" as CarId, track: "room" as ThemeId, muted: false };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return fallback;
    const data = JSON.parse(raw) as { car?: unknown; track?: unknown; muted?: unknown };
    return {
      car: isCar(data.car) ? data.car : fallback.car,
      track: isTheme(data.track) ? data.track : fallback.track,
      muted: Boolean(data.muted),
    };
  } catch {
    return fallback;
  }
}

export function GameApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const turboRef = useRef<HTMLButtonElement>(null);
  const gameRef = useRef<GameHandle | null>(null);
  const prefs = useRef({ car: "twin" as CarId, track: "room" as ThemeId, muted: false });
  const [car, setCar] = useState<CarId>("twin");
  const [track, setTrack] = useState<ThemeId>("room");
  const [muted, setMuted] = useState(false);
  const [mode, setMode] = useState<"menu" | "race">("menu");
  const [stars, setStars] = useState(0);
  const [full, setFull] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const saved = readSave();
    prefs.current = saved;
    setCar(saved.car);
    setTrack(saved.track);
    setMuted(saved.muted);
    const game = createGame(canvas, {
      car: saved.car,
      track: saved.track,
      muted: saved.muted,
      turboEl: () => turboRef.current,
      onStars: (n, isFull) => {
        setStars(n);
        setFull(isFull);
      },
    });
    gameRef.current = game;
    return () => {
      game.dispose();
      gameRef.current = null;
    };
  }, []);

  function persist() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ ...prefs.current, v: 1 }));
    } catch {
      /* ignore quota */
    }
  }

  function pickCar(id: CarId) {
    prefs.current.car = id;
    setCar(id);
    gameRef.current?.setCar(id);
    gameRef.current?.ui();
    persist();
  }

  function pickTrack(id: ThemeId) {
    prefs.current.track = id;
    setTrack(id);
    gameRef.current?.setTrack(id);
    gameRef.current?.ui();
    persist();
  }

  function toggleMute() {
    const next = !prefs.current.muted;
    prefs.current.muted = next;
    setMuted(next);
    gameRef.current?.setMuted(next);
    if (!next) gameRef.current?.ui();
    persist();
  }

  function play() {
    gameRef.current?.unlockAudio();
    gameRef.current?.setMode("race");
    setMode("race");
    const Orient = window.DeviceOrientationEvent as
      | (typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> })
      | undefined;
    if (Orient && typeof Orient.requestPermission === "function") {
      void Orient.requestPermission().catch(() => undefined);
    }
  }

  function home() {
    gameRef.current?.setMode("menu");
    setMode("menu");
    gameRef.current?.ui();
  }

  return (
    <main className="game-root">
      <canvas ref={canvasRef} />
      <div className="chrome">
        <div className="top-actions">
          <button type="button" className="toy-btn icon-btn" aria-label="Livella" onClick={() => gameRef.current?.calibrate()}>
            <LocateFixed className="size-7" />
          </button>
          <button type="button" className="toy-btn icon-btn" aria-label={muted ? "Suono" : "Silenzio"} onClick={toggleMute}>
            {muted ? <VolumeX className="size-7" /> : <Volume2 className="size-7" />}
          </button>
        </div>
      </div>
      <div className={mode === "menu" ? "menu" : "menu is-off"}>
        <div className="track-row">
          {THEME_IDS.map((id) => {
            const Icon = TRACK_ICON[id];
            return (
              <button
                key={id}
                type="button"
                className={"toy-btn track-btn" + (track === id ? " is-on" : "")}
                aria-label={TRACK_LABEL[id]}
                aria-pressed={track === id}
                onClick={() => pickTrack(id)}
              >
                <Icon className="h-3/4 w-3/4" />
              </button>
            );
          })}
        </div>
        <div className="menu-spacer" />
        <div className="car-row">
          {CAR_IDS.map((id) => {
            const Icon = CAR_ICON[id];
            return (
              <button
                key={id}
                type="button"
                className={"toy-btn car-btn" + (car === id ? " is-on" : "")}
                aria-label={CAR_LABEL[id]}
                aria-pressed={car === id}
                onClick={() => pickCar(id)}
              >
                <Icon className="h-3/4 w-3/4" />
              </button>
            );
          })}
        </div>
        <div className="play-wrap">
          <button type="button" className="toy-btn play-btn" onClick={play}>
            <span className="sr-only">Start</span>
            <Play className="size-12" fill="currentColor" />
          </button>
        </div>
      </div>
      <div className={mode === "race" ? "hud" : "hud is-off"}>
        <button type="button" className="toy-btn icon-btn home-btn" aria-label="Casa" onClick={home}>
          <House className="size-7" />
        </button>
        <div className={"star-row" + (full ? " is-full" : "")}>
          {Array.from({ length: 5 }, (_, i) => (
            <IconStar key={i} filled={i < stars} />
          ))}
        </div>
        <button ref={turboRef} type="button" className="turbo" aria-label="Turbo" onClick={() => gameRef.current?.turbo()}>
          <span className="turbo-core">
            <Flame className="size-14" />
          </span>
        </button>
      </div>
    </main>
  );
}
