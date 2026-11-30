 "use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeftRight, Expand, Grip, Link2, Maximize2, Minimize2,
  MonitorPlay, Move, Pause, Play, Settings2, Volume2, X
} from "lucide-react";

type VideoSource = { url: string; kind: "youtube" | "direct"; title: string };

const YOUTUBE_ID = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;

function parseSource(raw: string): VideoSource | null {
  const url = raw.trim();
  if (!url) return null;
  const match = url.match(YOUTUBE_ID);
  if (match) return { url: `https://www.youtube.com/embed/${match[1]}?enablejsapi=1&rel=0`, kind: "youtube", title: "YouTube video" };
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return { url: parsed.toString(), kind: "direct", title: "Video" };
  } catch {
    return null;
  }
}

function VideoSurface({ source, label, muted = false }: { source: VideoSource | null; label: string; muted?: boolean }) {
  if (!source) {
    return (
      <div className="empty-player">
        <div className="empty-icon"><MonitorPlay size={27} /></div>
        <strong>{label} is ready</strong>
        <span>Add a YouTube link or direct video URL to get started.</span>
      </div>
    );
  }
  if (source.kind === "youtube") {
    return (
      <iframe
        className="video-frame"
        src={source.url}
        title={label}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    );
  }
  return <video className="video-frame" src={source.url} controls playsInline preload="metadata" muted={muted} />;
}

export default function Home() {
  const [main, setMain] = useState<VideoSource | null>(null);
  const [pip, setPip] = useState<VideoSource | null>(null);
  const [mainInput, setMainInput] = useState("");
  const [pipInput, setPipInput] = useState("");
  const [error, setError] = useState("");
  const [pipSize, setPipSize] = useState(34);
  const [pipPosition, setPipPosition] = useState({ x: 0, y: 0 });
  const [positionReady, setPositionReady] = useState(false);
  const [pipVisible, setPipVisible] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [mainPlaying, setMainPlaying] = useState(false);
  const [pipPlaying, setPipPlaying] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const pipRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ x: 0, y: 0, left: 0, top: 0 });
  const resizeRef = useRef({  x: 0, y: 0, width: 0, edge: "se" });
  const [showSources, setShowSources] = useState(true);

  useEffect(() => {
    const setDefaultPosition = () => {
      if (!stageRef.current || positionReady) return;
      const rect = stageRef.current.getBoundingClientRect();
      setPipPosition({ x: Math.max(12, rect.width - 24), y: Math.max(12, rect.height - 24) });
      setPositionReady(true);
    };
    setDefaultPosition();
    window.addEventListener("resize", setDefaultPosition);
    return () => window.removeEventListener("resize", setDefaultPosition);
  }, [positionReady]);

  const addSource = (slot: "main" | "pip") => {
    const raw = slot === "main" ? mainInput : pipInput;
    const parsed = parseSource(raw);
    if (!parsed) {
      setError("Enter a valid YouTube link or direct video URL (MP4, WebM, etc.).");
      return;
    }
    setError("");
    if (slot === "main") setMain(parsed);
    else {
      setPip(parsed);
      setPipVisible(true);
    }
  };

  const handlePaste = (
    slot: "main" | "pip",
    event: React.ClipboardEvent<HTMLInputElement>
  ) => {
    const pastedText = event.clipboardData.getData("text").trim();
    if (!pastedText) return;

    event.preventDefault();

    if (slot === "main") setMainInput(pastedText);
    else setPipInput(pastedText);

    const parsed = parseSource(pastedText);

    if (!parsed) {
      setError("Enter a valid YouTube link or direct video URL (MP4, WebM, etc.).");
      return;
    }

    setError("");

    if (slot === "main") {
      setMain(parsed);
    } else {
      setPip(parsed);
      setPipVisible(true);
    }
  };

  const swapVideos = () => {
    setMain(pip);
    setPip(main);
    setMainInput("");
    setPipInput("");
    setMainPlaying(pipPlaying);
    setPipPlaying(mainPlaying);
  };

  const toggleFullscreen = async () => {
    if (!stageRef.current) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stageRef.current.requestFullscreen();
    } catch {
      setError("Fullscreen is not available in this browser.");
    }
  };

  const startDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!stageRef.current || !pipRef.current) return;
    event.preventDefault();
    const stage = stageRef.current.getBoundingClientRect();
    const floating = pipRef.current.getBoundingClientRect();
    dragRef.current = { x: event.clientX, y: event.clientY, left: floating.left - stage.left, top: floating.top - stage.top };
    setIsDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveFloating = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
  if (!stageRef.current) return;

  const stage = stageRef.current.getBoundingClientRect();

  if (isDragging) {
    const width = (pipSize / 100) * stage.width;
    const height = width * 9 / 16;

    const left = Math.min(
      Math.max(0, dragRef.current.left + event.clientX - dragRef.current.x),
      stage.width - width
    );

    const top = Math.min(
      Math.max(0, dragRef.current.top + event.clientY - dragRef.current.y),
      stage.height - height
    );

    setPipPosition({
      x: left + width,
      y: top + height
    });
  }

  if (isResizing) {
    const { x, y, width, edge } = resizeRef.current;

    const dx = event.clientX - x;
    const dy = event.clientY - y;

    const horizontalDelta = edge.includes("e")
      ? dx
      : edge.includes("w")
        ? -dx
        : 0;

    const verticalDelta = edge.includes("s")
      ? dy * 16 / 9
      : edge.includes("n")
        ? -dy * 16 / 9
        : 0;

    const delta = horizontalDelta && verticalDelta
      ? (horizontalDelta + verticalDelta) / 2
      : horizontalDelta || verticalDelta;

    const nextWidth = Math.min(
      65,
      Math.max(20, width + (delta / stage.width) * 100)
    );

    setPipSize(nextWidth);

    setPipPosition(prev => ({
      x: edge.includes("e")
        ? Math.min(stage.width, Math.max(0, prev.x + dx))
        : prev.x,
      y: edge.includes("s")
        ? Math.min(stage.height, Math.max(0, prev.y + dy))
        : prev.y
    }));
  }
}, [isDragging, isResizing, pipSize]);

const stopPointer = () => {
  setIsDragging(false);
  setIsResizing(false);
};

const startResize = (
  event: React.PointerEvent<HTMLButtonElement>,
  edge: string
) => {
  event.stopPropagation();
  event.preventDefault();

  resizeRef.current = {
    x: event.clientX,
    y: event.clientY,
    width: pipSize,
    edge
  };

  setIsResizing(true);
  event.currentTarget.setPointerCapture(event.pointerId);
};

  const pipStyle = positionReady && stageRef.current
    ? { right: `${Math.max(0, stageRef.current.clientWidth - pipPosition.x)}px`, bottom: `${Math.max(0, stageRef.current.clientHeight - pipPosition.y)}px`, width: `${pipSize}%` }
    : { right: "18px", bottom: "18px", width: `${pipSize}%` };

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark"><MonitorPlay size={19} /></span><span>Stream<span className="brand-accent">Plex</span></span></a>
        <div className="topbar-right"><span className="status-dot" /> <span>Adesh Mandawale</span></div>
      </header>

      <section className="intro">
        <div className="eyebrow"><span /> YOUR SCREEN, TWO PERSPECTIVES</div>
        <h1>Two videos. <span>One view.</span></h1>
        <p>Keep your main video front and center while the second one floats wherever you need it.</p>
      </section>

      <section className="workspace">
        <div className="workspace-heading">
          <div><span className="section-kicker">WORKSPACE</span><h2>Now playing</h2></div>
          <div className="workspace-actions">
            <button className="button button-quiet" onClick={swapVideos} disabled={!main && !pip}><ArrowLeftRight size={15} /> Swap videos</button>
            <button className="button button-primary" onClick={toggleFullscreen}><Expand size={15} /> Fullscreen</button>
          </div>
        </div>

        <div className="stage" ref={stageRef} onPointerMove={moveFloating} onPointerUp={stopPointer} onPointerCancel={stopPointer}>
          <div className="main-player">
            <VideoSurface source={main} label="Main video" />
            {main && <div className="player-label"><span className="live-dot" /> MAIN VIDEO</div>}
          </div>

          {pip && pipVisible && (
            <div
              ref={pipRef}
              className={`floating-player ${isDragging ? "dragging" : ""}`}
              style={pipStyle}
            >
              <div className="floating-toolbar" onPointerDown={startDrag}>
                <div className="floating-title"><Grip size={14} /><span>FLOATING VIDEO</span></div>
                <div className="floating-tools">
                  <button aria-label="Hide floating video" title="Hide floating video" onPointerDown={e => e.stopPropagation()} onClick={() => setPipVisible(false)}><Minimize2 size={13} /></button>
                  <button aria-label="Close floating video" title="Remove floating video" onPointerDown={e => e.stopPropagation()} onClick={() => { setPip(null); setPipVisible(true); }}><X size={14} /></button>
                </div>
              </div>
              <div className="floating-content"><VideoSurface source={pip} label="Floating video" /></div>
              {["n", "s", "e", "w", "ne", "nw", "se", "sw"].map(edge => (
  <button
    key={edge}
    type="button"
    className={`resize-handle resize-${edge}`}
    aria-label={`Resize floating video from ${edge}`}
    onPointerDown={e => startResize(e, edge)}
  />
))}
            </div>
          )}

          {pip && !pipVisible && <button className="restore-pip" onClick={() => setPipVisible(true)}><MonitorPlay size={15} /> Show floating video</button>}

          {!main && !pip && <div className="stage-hint"><Move size={16} /> Add two video links below to start watching</div>}
        </div>

        <div className="stage-footer">
          <div className="legend"><span className="legend-main" /> Main player <span className="legend-pip" /> Floating player</div>
          <span>Drag the floating player to reposition · Drag its corner to resize</span>
        </div>
      </section>

      <section className="source-section">
        <div className="source-heading">
          <div><span className="section-kicker">VIDEO INPUTS</span><h2>Choose your videos</h2><p>Paste a YouTube link or a direct video URL.</p></div>
          <button className="text-button" onClick={() => setShowSources(!showSources)}><Settings2 size={15} /> {showSources ? "Hide inputs" : "Show inputs"}</button>
        </div>
        {showSources && <div className="source-grid">
          <div className="source-card">
            <div className="source-card-top"><div className="source-icon main-icon"><MonitorPlay size={18} /></div><div><h3>Main video</h3><span>Large player · Fullscreen ready</span></div><span className={`source-state ${main ? "loaded" : ""}`}>{main ? "LOADED" : "EMPTY"}</span></div>
            <form onSubmit={e => { e.preventDefault(); addSource("main"); }} className="url-form">
              <div className="input-wrap"><Link2 size={16} /><input value={mainInput} onChange={e => setMainInput(e.target.value)} onPaste={e => handlePaste("main", e)} placeholder="Paste YouTube or video URL..." aria-label="Main video URL" /></div>
            </form>
            {main && <div className="loaded-line"><span className="check-mark">✓</span> {main.kind === "youtube" ? "YouTube video" : "Direct video"} loaded <button onClick={() => setMain(null)}>Remove</button></div>}
          </div>
          <div className="source-card">
            <div className="source-card-top"><div className="source-icon pip-icon"><Expand size={18} /></div><div><h3>Floating video</h3><span>Movable · Resizable · Overlay</span></div><span className={`source-state ${pip ? "loaded" : ""}`}>{pip ? "LOADED" : "EMPTY"}</span></div>
            <form onSubmit={e => { e.preventDefault(); addSource("pip"); }} className="url-form">
              <div className="input-wrap"><Link2 size={16} /><input value={pipInput} onChange={e => setPipInput(e.target.value)} onPaste={e => handlePaste("pip", e)} placeholder="Paste YouTube or video URL..." aria-label="Floating video URL" /></div>
            </form>
            {pip && <div className="loaded-line"><span className="check-mark">✓</span> {pip.kind === "youtube" ? "YouTube video" : "Direct video"} loaded <button onClick={() => setPip(null)}>Remove</button></div>}
          </div>
        </div>}
        {error && <div className="error-message" role="alert">{error}</div>}
      </section>

      
      <footer><a className="footer-brand" href="#">Stream<span>Plex</span></a><span>Made for watching Team SouL💚💙.</span></footer>
    </main>
  );
}
