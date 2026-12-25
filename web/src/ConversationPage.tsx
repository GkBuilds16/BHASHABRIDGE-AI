import { useMemo, useState } from "react";
import { ArrowDownUp, Check, Copy, Mic, Pause, Play, RotateCcw, Square, Volume2, X } from "lucide-react";
import { checkMeaning } from "./meaning-guard";
import type { Language } from "./familyTypes";
import type { ConversationSession, SpeakerSide } from "./conversation";

const situations = ["Asking for directions", "Public transport", "Shopping", "Restaurants and food", "Accommodation", "Everyday conversations", "Emergency communication"];
const phraseHints: Record<string, string> = {
  "Asking for directions": "Try: “How do I get to …?”",
  "Public transport": "Try: “Does this bus or train stop at …?”",
  Shopping: "Try: “How much does this cost?”",
  "Restaurants and food": "Try: “Does this contain …?”",
  Accommodation: "Try: “I have a booking under ….”",
  "Everyday conversations": "Choose a speaker, then record one short turn.",
  "Emergency communication": "Machine translation can be imperfect. Contact local emergency services and seek a qualified interpreter when possible."
};

type Props = {
  sessions: ConversationSession[]; session: ConversationSession | null; viewing: ConversationSession | null;
  languages: Language[]; indianLanguage: string; speaker: SpeakerSide; situation: string;
  recording: boolean; recordingReady: boolean; busy: boolean; error: string; notice: string;
  onSelectIndian: (value: string) => void; onSelectSpeaker: (value: SpeakerSide) => void; onSwap: () => void;
  onSituation: (value: string) => void; onStart: () => void; onPause: () => void; onResume: () => void; onEnd: () => void;
  onClear: () => void; onView: (session: ConversationSession) => void; onRecord: () => void; onStop: () => void;
  onSubmit: () => void; onEdit: (sessionId: string, turnId: string, field: "transcript" | "translation", value: string) => void;
  onPlay: (text: string, language: string) => void; onCopy: (text: string) => void;
};

export function ConversationPage(p: Props) {
  const [confirmed, setConfirmed] = useState<string[]>([]);
  const active = p.viewing ?? p.session;
  const indian = p.languages.find(l => l.code === p.indianLanguage);
  const warnings = useMemo(() => active?.turns.flatMap(turn => checkMeaning({ sourceText: turn.transcript, translatedText: turn.translation, sourceLanguage: turn.sourceLanguage, targetLanguage: turn.targetLanguage }).map(w => ({ ...w, key: `${turn.id}:${w.kind}:${w.fragment}` }))) ?? [], [active?.turns]);
  return <div className="conversation-page">
    <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-dot"/> TRAVELLER MODE · TWO-WAY CONVERSATION</div><h1>Talk together, <span>one turn at a time.</span></h1><p>Choose who is speaking. BashaBridge will translate each turn and keep it in this browser.</p></div><button className="quiet-btn" disabled={!active?.turns.length} onClick={p.onClear}><X size={15}/>Clear conversation</button></div>
    <section className="traveller-settings">
      <label className="profile-field"><span>Indian language</span><select disabled={p.busy || p.recording} value={p.indianLanguage} onChange={e => p.onSelectIndian(e.target.value)}>{p.languages.filter(l => l.code !== "en-IN" && l.translate).map(l => <option key={l.code} value={l.code}>{l.english} · {l.native}</option>)}</select></label>
      <button className="swap-btn" aria-label="Swap speaker roles" title="Swap speaker roles" disabled={p.busy || p.recording} onClick={p.onSwap}><ArrowDownUp size={17}/></button>
      <div className="speaker-controls"><button disabled={p.busy || p.recording} className={p.speaker === "you" ? "selected" : ""} onClick={() => p.onSelectSpeaker("you")}>I speak {indian?.english}</button><button disabled={p.busy || p.recording} className={p.speaker === "other" ? "selected" : ""} onClick={() => p.onSelectSpeaker("other")}>Other person speaks English</button></div>
      <label className="profile-field situation-picker"><span>Situation (phrase guidance only)</span><select disabled={p.busy} value={p.situation} onChange={e => p.onSituation(e.target.value)}>{situations.map(s => <option key={s}>{s}</option>)}</select></label>
      <p className="phrase-hint">{phraseHints[p.situation]}</p>
    </section>
    {p.situation === "Emergency communication" && <div className="alert note emergency-note">Machine translation can be imperfect and must not replace emergency services or a qualified interpreter.</div>}
    <section className="conversation-controls" aria-label="Conversation controls">
      {!p.session && <button className="translate-btn" onClick={p.onStart}><Play size={18}/>Start conversation</button>}
      {p.session?.state === "active" && <><span className="session-state"><i/> Conversation active</span><button className="quiet-btn" disabled={p.busy || p.recording} onClick={p.onPause}><Pause size={16}/>Pause</button><button className="quiet-btn end-session" disabled={p.busy || p.recording} onClick={p.onEnd}><Square size={14}/>End conversation</button></>}
      {p.session?.state === "paused" && <><span className="session-state paused">Conversation paused</span><button className="translate-btn compact" disabled={p.busy} onClick={p.onResume}><Play size={15}/>Resume</button><button className="quiet-btn end-session" disabled={p.busy} onClick={p.onEnd}><Square size={14}/>End</button></>}
      {p.session?.state === "ended" && <><span className="session-state">Conversation ended</span><button className="translate-btn compact" onClick={p.onStart}><RotateCcw size={15}/>New conversation</button></>}
    </section>
    {p.error && <div role="alert" className="alert error"><X size={16}/>{p.error}</div>}{p.notice && <div role="status" className="alert note">{p.notice}</div>}
    <section className="conversation-capture"><div><strong>{p.speaker === "you" ? `I speak ${indian?.english}` : "Other person speaks English"}</strong><span>Speaker is selected by you. No automatic speaker identification is used.</span></div>{p.recording ? <button className="mic-button conversation-mic recording" onClick={p.onStop} aria-label="Stop recording"><Square size={23}/></button> : <button className="mic-button conversation-mic" onClick={p.onRecord} disabled={!p.session || p.session.state !== "active" || p.busy} aria-label="Record this turn"><Mic size={24}/></button>}{p.recordingReady && !p.recording && <button className="translate-btn compact" onClick={p.onSubmit} disabled={p.busy}><ArrowDownUp size={15}/>{p.busy ? "Translating turn…" : "Translate this turn"}</button>}</section>
    {active?.turns.length ? <div className="conversation-thread">{active.turns.map(turn => {
      const related = warnings.filter(w => w.key.startsWith(`${turn.id}:`));
      return <article className={`conversation-turn from-${turn.speaker}`} key={turn.id}><div className="turn-meta"><strong>{turn.speaker === "you" ? `You · ${p.languages.find(l => l.code === turn.sourceLanguage)?.english}` : `Other person · ${p.languages.find(l => l.code === turn.sourceLanguage)?.english}`}</strong><time>{new Date(turn.created).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time><span>{turn.status}</span></div>
        {turn.machineTranscript !== turn.transcript && <small className="machine-reference">Recognized by Saaras: {turn.machineTranscript}</small>}
        <label className="turn-text"><small>ORIGINAL · {turn.sourceLanguage}</small><textarea disabled={p.busy} value={turn.transcript} aria-label="Edit original transcript" onChange={e => p.onEdit(active.id, turn.id, "transcript", e.target.value)}/></label>
        <label className="turn-text translated"><small>TRANSLATION · {turn.targetLanguage}</small><textarea disabled={p.busy} value={turn.translation} aria-label="Edit translated text" onChange={e => p.onEdit(active.id, turn.id, "translation", e.target.value)}/></label>
        <div className="turn-actions"><button onClick={() => p.onPlay(turn.translation, turn.targetLanguage)}><Volume2 size={16}/>Play translation</button><button onClick={() => p.onCopy(`${turn.transcript}\n${turn.translation}`)}><Copy size={15}/>Copy turn</button></div>
        {related.map(w => <div className="turn-warning" key={w.key}><strong>MeaningGuard · review needed</strong><span>{w.message}</span><div><small>Original: {w.sourceEvidence}</small><small>Translation: {w.translationEvidence}</small></div><button onClick={() => setConfirmed(list => list.includes(w.key) ? list : [...list, w.key])}>{confirmed.includes(w.key) ? <><Check size={14}/>Reviewed</> : "I checked this detail"}</button></div>)}
      </article>;
    })}</div> : <div className="empty-state conversation-empty"><Mic size={24}/><h2>{p.viewing ? "This conversation has no turns." : "Your conversation will appear here."}</h2><span>Completed turns stay on this device. Failed requests leave earlier turns intact.</span></div>}
    <section className="conversation-history"><div><h2>Conversation history</h2><span>Stored only in this browser</span></div>{p.sessions.length ? p.sessions.slice().reverse().map(s => <button key={s.id} className={active?.id === s.id ? "selected" : ""} onClick={() => p.onView(s)}><time>{new Date(s.created).toLocaleString()}</time><span>{s.turns.length} turns · {s.state}</span></button>) : <p>No saved conversations yet.</p>}</section>
  </div>;
}
