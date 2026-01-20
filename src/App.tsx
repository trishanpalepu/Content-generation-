import React, { useState } from "react";

type Scene = {
  title?: string;
  script?: string;
  notes_markdown?: string;
};

type VideoResponse = {
  video_url: string;
  category?: string;
  notes_data: Scene[];
};

type HistoryItem = {
  id: string;
  label: string;
  createdAt: string;
  video_url: string;
  category?: string;
  notes_data: Scene[];
};

const API_BASE_URL = "http://localhost:8000";

type Mode = "TOPIC" | "PPT";

const App: React.FC = () => {
  const [mode, setMode] = useState<Mode>("TOPIC");

  const [topic, setTopic] = useState("");
  const [pptFile, setPptFile] = useState<File | null>(null);

  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const [currentVideoUrl, setCurrentVideoUrl] = useState<string>("");
  const [currentNotes, setCurrentNotes] = useState<Scene[]>([]);
  const [currentCategory, setCurrentCategory] = useState<string>("");

  const [topicHistory, setTopicHistory] = useState<HistoryItem[]>([]);
  const [pptHistory, setPptHistory] = useState<HistoryItem[]>([]);

  const pushTopicHistory = (item: Omit<HistoryItem, "id" | "createdAt">) => {
    setTopicHistory((prev) => [
      {
        id: crypto.randomUUID(),
        createdAt: new Date().toLocaleString(),
        ...item,
      },
      ...prev,
    ]);
  };

  const pushPptHistory = (item: Omit<HistoryItem, "id" | "createdAt">) => {
    setPptHistory((prev) => [
      {
        id: crypto.randomUUID(),
        createdAt: new Date().toLocaleString(),
        ...item,
      },
      ...prev,
    ]);
  };

  const selectFromHistory = (item: HistoryItem, newMode: Mode) => {
    setMode(newMode);
    setCurrentVideoUrl(item.video_url);
    setCurrentNotes(item.notes_data || []);
    setCurrentCategory(item.category || "");
    setStatus(`Loaded from ${newMode === "TOPIC" ? "topic" : "PPT"} history: ${item.label}`);
    setError("");
  };

  const handleGenerateVideo = async () => {
    if (!topic.trim()) {
      setError("Please enter a topic.");
      return;
    }
    setMode("TOPIC");
    setLoading(true);
    setError("");
    setStatus("Generating topic video… this can take 1–2 minutes.");

    try {
      const res = await fetch(`${API_BASE_URL}/generate-video`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: topic.trim() }),
      });

      if (!res.ok) {
        setError(`Request failed: ${res.status} ${res.statusText}`);
        setStatus("");
        return;
      }

      const data: VideoResponse = await res.json();

      setCurrentVideoUrl(data.video_url);
      setCurrentNotes(data.notes_data || []);
      setCurrentCategory(data.category || "");
      setStatus("Topic video ready.");

      pushTopicHistory({
        label: topic.trim(),
        video_url: data.video_url,
        category: data.category,
        notes_data: data.notes_data || [],
      });
    } catch (err) {
      console.error(err);
      setError("Network or server error. Check backend logs.");
      setStatus("");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateFromPPT = async () => {
    if (!pptFile) {
      setError("Please select a PPTX file first.");
      return;
    }
    setMode("PPT");
    setLoading(true);
    setError("");
    setStatus("Uploading PPT and generating video… this can take a few minutes.");

    try {
      const formData = new FormData();
      formData.append("file", pptFile);

      const res = await fetch(`${API_BASE_URL}/generate-ppt`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        setError(`Request failed: ${res.status} ${res.statusText}`);
        setStatus("");
        return;
      }

      const data: { video_url: string; notes_data: Scene[] } = await res.json();

      setCurrentVideoUrl(data.video_url);
      setCurrentNotes(data.notes_data || []);
      setCurrentCategory("EDUCATIONAL");
      setStatus("PPT video ready.");

      pushPptHistory({
        label: pptFile.name,
        video_url: data.video_url,
        category: "EDUCATIONAL",
        notes_data: data.notes_data || [],
      });
    } catch (err) {
      console.error(err);
      setError("Network or server error. Check backend logs.");
      setStatus("");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-800 bg-slate-900/80 px-6 py-2 backdrop-blur">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-tr from-emerald-400 to-cyan-400 text-slate-950 text-sm font-bold">
            ▶
          </span>
          <span className="text-sm font-semibold tracking-wide">
            EduVideo Studio
          </span>
        </div>
        <span className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-400">
          FastAPI · Groq · MoviePy
        </span>
      </header>

      {/* Two-column layout */}
      <main className="mx-auto grid max-w-6xl gap-4 px-4 py-4 md:grid-cols-[260px,1fr]">
        {/* Left: history column */}
        <aside className="hidden h-[calc(100vh-80px)] flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-3 md:flex sticky top-[60px]">
          <div>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">
              Topic history
            </h2>
            {topicHistory.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-700/70 px-3 py-2 text-xs text-slate-500">
                Generate a topic video to see it here.
              </div>
            ) : (
              <div className="space-y-1">
                {topicHistory.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => selectFromHistory(item, "TOPIC")}
                    className="w-full rounded-full border border-slate-800 bg-slate-900/90 px-3 py-2 text-left text-xs transition hover:border-slate-600 hover:bg-slate-900"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="line-clamp-1 font-medium text-slate-100">
                        {item.label}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                      {item.createdAt}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-slate-800 pt-3">
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">
              PPT history
            </h2>
            {pptHistory.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-700/70 px-3 py-2 text-xs text-slate-500">
                Upload a PPT to see it here.
              </div>
            ) : (
              <div className="space-y-1">
                {pptHistory.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => selectFromHistory(item, "PPT")}
                    className="w-full rounded-full border border-slate-800 bg-slate-900/90 px-3 py-2 text-left text-xs transition hover:border-slate-600 hover:bg-slate-900"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="line-clamp-1 font-medium text-slate-100">
                        {item.label}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-slate-500">
                      {item.createdAt}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Right: main workspace */}
        <section className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          {/* Status row */}
          {(status || error) && (
            <div className="flex flex-wrap gap-2 text-xs">
              {status && (
                <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-emerald-200">
                  {status}
                </span>
              )}
              {error && (
                <span className="rounded-full border border-rose-500/40 bg-rose-500/10 px-3 py-1 text-rose-200">
                  {error}
                </span>
              )}
            </div>
          )}

          {/* Input panel */}
          <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-900/80 p-3">
            <div className="inline-flex rounded-full border border-slate-800 bg-slate-900/80 text-xs text-slate-300">
              <button
                className={`px-3 py-1.5 rounded-full ${
                  mode === "TOPIC"
                    ? "bg-slate-800 text-slate-100"
                    : "hover:bg-slate-800/60"
                }`}
                onClick={() => !loading && setMode("TOPIC")}
              >
                Topic video
              </button>
              <button
                className={`px-3 py-1.5 rounded-full ${
                  mode === "PPT"
                    ? "bg-slate-800 text-slate-100"
                    : "hover:bg-slate-800/60"
                }`}
                onClick={() => !loading && setMode("PPT")}
              >
                PPT video
              </button>
            </div>

            {mode === "TOPIC" ? (
              <div className="space-y-2">
                <label className="text-xs text-slate-400" htmlFor="topic-input">
                  Topic
                </label>
                <input
                  id="topic-input"
                  className="w-full rounded-full border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-slate-100 outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/70"
                  placeholder="e.g. Deadlocks in Operating Systems"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  disabled={loading}
                />
                <button
                  onClick={handleGenerateVideo}
                  disabled={loading}
                  className={`mt-1 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-slate-950 shadow-lg disabled:opacity-60 ${
                    loading
                      ? "bg-slate-500 cursor-wait"
                      : "bg-gradient-to-r from-emerald-400 to-cyan-400"
                  }`}
                >
                  {loading ? "Generating…" : "Generate topic video"}
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <label className="text-xs text-slate-400" htmlFor="ppt-input">
                  PPTX file
                </label>
                <input
                  id="ppt-input"
                  type="file"
                  accept=".pptx"
                  onChange={(e) => setPptFile(e.target.files?.[0] || null)}
                  disabled={loading}
                  className="block w-full text-xs text-slate-300"
                />
                {pptFile && (
                  <div className="mt-1 inline-flex items-center rounded-full border border-slate-700 bg-slate-950/60 px-3 py-1 text-[11px] text-slate-300">
                    {pptFile.name}
                  </div>
                )}
                <button
                  onClick={handleGenerateFromPPT}
                  disabled={loading || !pptFile}
                  className={`mt-1 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold text-slate-950 shadow-lg disabled:opacity-60 ${
                    loading
                      ? "bg-slate-500 cursor-wait"
                      : "bg-gradient-to-r from-sky-400 to-indigo-400"
                  }`}
                >
                  {loading ? "Generating…" : "Generate PPT video"}
                </button>
              </div>
            )}
          </div>

          {/* Video + notes */}
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
              {currentVideoUrl ? (
                <video
                  controls
                  src={currentVideoUrl}
                  className="w-full max-h-[420px] rounded-lg border border-slate-800 bg-black"
                />
              ) : (
                <div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-slate-700 text-xs text-slate-500">
                  No video yet. Generate a topic or PPT video.
                </div>
              )}
              {currentCategory && (
                <div className="mt-2 inline-flex items-center rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-[11px] text-slate-300">
                  Category: {currentCategory}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-slate-500">
                {mode === "TOPIC" ? "Scene notes" : "Slide notes"}
              </h2>
              {currentNotes.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-700/70 px-3 py-2 text-xs text-slate-500">
                  Notes will appear here after a video is generated.
                </div>
              ) : (
                <div className="max-h-[360px] space-y-3 overflow-y-auto pr-1">
                  {currentNotes.map((scene, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5"
                    >
                      <div className="mb-1 flex items-baseline justify-between gap-2">
                        <span className="text-[11px] uppercase tracking-[0.15em] text-slate-500">
                          {mode === "TOPIC" ? "Scene" : "Slide"} {idx + 1}
                        </span>
                        <span className="line-clamp-1 text-xs font-medium text-slate-100">
                          {scene.title || "Untitled"}
                        </span>
                      </div>
                      {scene.notes_markdown && (
                        <pre className="whitespace-pre-wrap rounded-md border border-slate-900 bg-slate-950/90 px-2 py-1.5 font-mono text-[11px] leading-relaxed text-slate-200">
                          {scene.notes_markdown}
                        </pre>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default App;
