import { useEffect, useRef, useState } from "react";
import { ArrowRight, Lightbulb, LoaderCircle, Sparkles, Wifi, WifiOff } from "lucide-react";
import "./NoggimigoPanel.css";

type LessonId = string;
type Prompt = { completed?: boolean; lesson_id?: string; title?: string; question?: string; progress?: string; message?: string };
type SessionPayload = {
  session_id: string;
  lesson_id: string;
  lesson: { title: string; subject: string; topic: string; objective: string };
  prompt: Prompt;
  model_enabled: boolean;
  model_provider?: string | null;
  result?: { status: string; feedback: string; advanced?: boolean; completed?: boolean; model_message?: string; model_fallback?: boolean };
};

const lessonMap: Record<LessonId, string> = {
  fractions: "fractions_intro",
  "equivalent-fractions": "equivalent_fractions",
  "algebra-balance": "algebra_intro",
  photosynthesis: "photosynthesis_intro",
  circuits: "circuits_intro",
  phonics: "phonics_intro",
  "emotion-compass": "emotion_compass_intro",
};

const apiBase = (import.meta.env.VITE_NOGGIMIGO_API_URL || "http://localhost:8000").replace(/\/$/, "");

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBase}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!response.ok) {
    const detail = await response.json().catch(() => null);
    throw new Error(detail?.detail || `Noggimigo request failed (${response.status}).`);
  }
  return response.json() as Promise<T>;
}

function discardSession(sessionId: string) {
  // DELETE returns 204; do not route it through request(), which expects JSON.
  void fetch(`${apiBase}/api/sessions/${encodeURIComponent(sessionId)}`, {
    method: "DELETE",
    keepalive: true,
  }).catch(() => undefined);
}

export function NoggimigoPanel({ lessonId }: { lessonId: LessonId }) {
  const [session, setSession] = useState<SessionPayload | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [hint, setHint] = useState("");
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<SessionPayload["result"] | null>(null);
  const requestEpoch = useRef(0);

  const supported = Boolean(lessonMap[lessonId]);

  useEffect(() => {
    if (!lessonMap[lessonId]) {
      setSession(null);
      setFeedback(null);
      setHint("");
      setAnswer("");
      setError("");
      setBusy(false);
      return;
    }
    const controller = new AbortController();
    const effectEpoch = ++requestEpoch.current;
    let createdSessionId: string | null = null;
    setSession(null);
    setFeedback(null);
    setHint("");
    setAnswer("");
    setError("");
    setBusy(true);
    request<SessionPayload>("/api/sessions", {
      method: "POST",
      body: JSON.stringify({ lesson_id: lessonMap[lessonId] }),
    }).then((payload) => {
      createdSessionId = payload.session_id;
      if (controller.signal.aborted) {
        // The server may finish creating a session after this effect is cleaned up.
        discardSession(payload.session_id);
        return;
      }
      setSession(payload);
    }).catch((reason: unknown) => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Noggimigo is unavailable.");
    }).finally(() => {
      if (!controller.signal.aborted) setBusy(false);
    });
    return () => {
      controller.abort();
      requestEpoch.current += 1;
      if (createdSessionId) discardSession(createdSessionId);
    };
  }, [lessonId]);

  const askForHint = async () => {
    if (!session) return;
    const epoch = requestEpoch.current;
    setBusy(true);
    setError("");
    try {
      const payload = await request<SessionPayload & { result: { feedback: string } }>(
        `/api/sessions/${session.session_id}/hint`, { method: "POST" },
      );
      if (epoch !== requestEpoch.current) return;
      setSession(payload);
      setHint(payload.result.feedback);
      setFeedback(null);
    } catch (reason) {
      if (epoch === requestEpoch.current) {
        setError(reason instanceof Error ? reason.message : "The hint could not be loaded.");
      }
    } finally {
      if (epoch === requestEpoch.current) setBusy(false);
    }
  };

  const submit = async () => {
    if (!session || !answer.trim()) return;
    const epoch = requestEpoch.current;
    setBusy(true);
    setError("");
    try {
      const payload = await request<SessionPayload>(
        `/api/sessions/${session.session_id}/answer`,
        { method: "POST", body: JSON.stringify({ answer: answer.trim() }) },
      );
      if (epoch !== requestEpoch.current) return;
      setSession(payload);
      setFeedback(payload.result || null);
      setHint("");
      if (payload.result?.advanced) setAnswer("");
    } catch (reason) {
      if (epoch === requestEpoch.current) {
        setError(reason instanceof Error ? reason.message : "Your answer could not be checked.");
      }
    } finally {
      if (epoch === requestEpoch.current) setBusy(false);
    }
  };

  return (
    <section className="noggimigo-panel" aria-label="Noggimigo learning companion">
      <div className="noggimigo-panel-heading">
        <svg className="noggimigo-panel-mascot" viewBox="0 0 160 170" aria-hidden="true"><path className="mascot-shadow" d="M37 146 Q80 157 123 146"/><path className="mascot-body" d="M34 117 C22 99 24 66 42 45 C53 32 68 27 82 31 C91 10 115 8 128 23 C139 36 130 51 122 59 C140 77 140 111 122 131 C104 151 57 151 34 117Z"/><path className="mascot-crest" d="M82 32 C89 12 112 8 126 23 C137 35 128 49 119 58 C108 45 96 37 82 32Z"/><ellipse className="mascot-eye" cx="62" cy="84" rx="5" ry="7"/><ellipse className="mascot-eye" cx="101" cy="84" rx="5" ry="7"/><path className="mascot-cheek" d="M43 101 Q51 106 58 101 M107 101 Q115 106 123 101"/></svg>
        <div className="noggimigo-heading-copy"><strong>Noggimigo</strong><small>Your curious practice companion</small></div>
        <span className={error ? "noggimigo-status offline" : "noggimigo-status"} title={error ? "Connection unavailable" : "Connected to the tutoring runtime"}>
          {error ? <WifiOff size={13}/> : <Wifi size={13}/>}
          {error ? "Offline" : session ? "Ready" : busy ? "Connecting" : "Standby"}
        </span>
      </div>
      {!supported ? <p className="noggimigo-unavailable" role="status">Guided practice for this subject is not in Noggimigo’s supported curriculum yet. Current engine lessons: fractions, algebra and patterns.</p> : null}
      {busy && !session && supported ? <div className="noggimigo-loading"><LoaderCircle size={16}/> Starting your lesson…</div> : null}
      {error ? <p className="noggimigo-error" role="status">{error} Check that the Noggin API is running and the site origin is allowed.</p> : null}
      {session ? <>
        <div className="noggimigo-progress"><span><i/> {session.lesson.topic}</span><span>{session.prompt.progress || (session.prompt.completed ? "Complete" : "YOUR TURN")}</span></div>
        <div className="noggimigo-prompt"><span className="noggimigo-prompt-label">A QUESTION TO EXPLORE</span><p className="noggimigo-question">{session.prompt.completed ? "You have reached the end of this guided practice." : session.prompt.question}</p></div>
        {hint ? <div className="noggimigo-hint"><Lightbulb size={15}/><span>{hint}</span></div> : null}
        {feedback ? <div className={feedback.advanced ? "noggimigo-feedback success" : "noggimigo-feedback"}>
          <strong>{feedback.status === "CORRECT" ? "That's correct." : feedback.status === "COMPLETE" ? "Practice complete." : "Let's try another way."}</strong>
          <p>{feedback.model_message || feedback.feedback}</p>
          {feedback.model_fallback ? <small>Using the verified deterministic tutor response.</small> : null}
        </div> : null}
        {!session.prompt.completed ? <div className="noggimigo-answer-row">
          <input aria-label="Your answer for Noggimigo" value={answer} onChange={(event) => setAnswer(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void submit(); }} placeholder="Try an answer…" maxLength={200}/>
          <button onClick={() => void submit()} disabled={busy || !answer.trim()} aria-label="Submit answer"><ArrowRight size={16}/></button>
        </div> : null}
        <button className="noggimigo-hint-button" onClick={() => void askForHint()} disabled={busy || !!session.prompt.completed}>
          {busy ? <LoaderCircle size={14} className="spin"/> : <Lightbulb size={14}/>} Ask for a hint
        </button>
        <div className="noggimigo-footnote"><span className="noggimigo-footnote-mark">✳</span><small>{session.model_enabled ? `Local ${session.model_provider || "language"} model enabled · answers remain deterministically verified.` : "Guided practice active · optional local model is off."}</small></div>
      </> : null}
    </section>
  );
}
