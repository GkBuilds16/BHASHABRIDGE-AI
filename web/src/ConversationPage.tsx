import { useMemo, useState } from "react";
import { ArrowDownUp, Check, Copy, Mic, Pause, Play, RotateCcw, Square, Trash2, Volume2, X } from "lucide-react";
import { checkMeaning } from "./meaning-guard";
import type { Language } from "./familyTypes";
import type { ConversationSession, SpeakerSide } from "./conversation";
import { extractInfoSuggestions, infoCategories, type InfoCaptureStore, type InfoCategory, type InfoSuggestion, type SavedInfo } from "./info-capture";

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
  capture: InfoCaptureStore;
  recording: boolean; recordingReady: boolean; busy: boolean; error: string; notice: string;
  onSelectIndian: (value: string) => void; onSelectSpeaker: (value: SpeakerSide) => void; onSwap: () => void;
  onSituation: (value: string) => void; onStart: () => void; onPause: () => void; onResume: () => void; onEnd: () => void;
  onClear: () => void; onView: (session: ConversationSession) => void; onRecord: () => void; onStop: () => void;
  onSubmit: () => void; onEdit: (sessionId: string, turnId: string, field: "transcript" | "translation", value: string) => void;
  onPlay: (text: string, language: string) => void; onCopy: (text: string) => void;
  onConfirmInfo: (suggestion: InfoSuggestion, value: string, category: InfoCategory) => void;
  onRejectInfo: (suggestionId: string) => void; onEditSavedInfo: (id: string, value: string, category: InfoCategory) => void;
  onDeleteSavedInfo: (id: string) => void; onClearSavedInfo: () => void;
};

export function ConversationPage(p: Props) {
  const [confirmed, setConfirmed] = useState<string[]>([]);
  const [infoDrafts, setInfoDrafts] = useState<Record<string, { value: string; category: InfoCategory }>>({});
  const [savedCategory, setSavedCategory] = useState<InfoCategory | "All">("All");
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
      return <article id={`turn-${active.id}-${turn.id}`} className={`conversation-turn from-${turn.speaker}`} key={turn.id}><div className="turn-meta"><strong>{turn.speaker === "you" ? `You · ${p.languages.find(l => l.code === turn.sourceLanguage)?.english}` : `Other person · ${p.languages.find(l => l.code === turn.sourceLanguage)?.english}`}</strong><time>{new Date(turn.created).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time><span>{turn.status}</span></div>
        {turn.machineTranscript !== turn.transcript && <small className="machine-reference">Recognized by Saaras: {turn.machineTranscript}</small>}
        <label className="turn-text"><small>ORIGINAL · {turn.sourceLanguage}</small><textarea disabled={p.busy} value={turn.transcript} aria-label="Edit original transcript" onChange={e => p.onEdit(active.id, turn.id, "transcript", e.target.value)}/></label>
        <label className="turn-text translated"><small>TRANSLATION · {turn.targetLanguage}</small><textarea disabled={p.busy} value={turn.translation} aria-label="Edit translated text" onChange={e => p.onEdit(active.id, turn.id, "translation", e.target.value)}/></label>
        <div className="turn-actions"><button onClick={() => p.onPlay(turn.translation, turn.targetLanguage)}><Volume2 size={16}/>Play translation</button><button onClick={() => p.onCopy(`${turn.transcript}\n${turn.translation}`)}><Copy size={15}/>Copy turn</button></div>
        {extractInfoSuggestions(active, turn).filter(suggestion => !p.capture.rejected.includes(suggestion.id) && !p.capture.saved.some(item => item.id === suggestion.id)).map(suggestion => {
          const draft = infoDrafts[suggestion.id] ?? { value: suggestion.value, category: suggestion.category };
          return <details className="capture-suggestion" key={suggestion.id}><summary><span>{draft.category}: {draft.value}</span><small>Suggestion · review before saving</small></summary><div className="capture-review"><div className="review-fields"><label>Suggested information<input maxLength={500} value={draft.value} onChange={e => setInfoDrafts(items => ({ ...items, [suggestion.id]: { ...draft, value: e.target.value } }))}/></label><label>Category<select value={draft.category} onChange={e => setInfoDrafts(items => ({ ...items, [suggestion.id]: { ...draft, category: e.target.value as InfoCategory } }))}>{infoCategories.map(category => <option key={category}>{category}</option>)}</select></label></div><p className="review-note">{suggestion.reviewNote}</p><div className="capture-context"><strong>Original machine transcript</strong><p>{suggestion.machineTranscript}</p><strong>Current original transcript</strong><p>{suggestion.editedTranscript}</p><strong>Machine-generated translation</strong><p>{suggestion.machineTranslation}</p><strong>Current translation</strong><p>{suggestion.translatedTranscript}</p><small>Matched text: “{suggestion.evidence}” · {suggestion.evidenceLanguage}</small></div><div className="capture-review-actions"><button className="confirm-info" disabled={!draft.value.trim() || draft.value.length > 500} onClick={() => p.onConfirmInfo(suggestion, draft.value, draft.category)}><Check size={14}/>Confirm and save</button><button className="reject-info" onClick={() => p.onRejectInfo(suggestion.id)}><X size={14}/>Reject</button></div></div></details>;
        })}
        {related.map(w => <div className="turn-warning" key={w.key}><strong>MeaningGuard · review needed</strong><span>{w.message}</span><div><small>Original: {w.sourceEvidence}</small><small>Translation: {w.translationEvidence}</small></div><button onClick={() => setConfirmed(list => list.includes(w.key) ? list : [...list, w.key])}>{confirmed.includes(w.key) ? <><Check size={14}/>Reviewed</> : "I checked this detail"}</button></div>)}
      </article>;
    })}</div> : <div className="empty-state conversation-empty"><Mic size={24}/><h2>{p.viewing ? "This conversation has no turns." : "Your conversation will appear here."}</h2><span>Completed turns stay on this device. Failed requests leave earlier turns intact.</span></div>}
    <SavedInformation store={p.capture} category={savedCategory} onCategory={setSavedCategory} onCopy={p.onCopy} onEdit={p.onEditSavedInfo} onDelete={p.onDeleteSavedInfo} onClear={p.onClearSavedInfo} onView={(sessionId, turnId) => { const session = p.sessions.find(item => item.id === sessionId); if (session) { p.onView(session); window.setTimeout(() => document.getElementById(`turn-${sessionId}-${turnId}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 50); } }}/>
    <section className="conversation-history"><div><h2>Conversation history</h2><span>Stored only in this browser</span></div>{p.sessions.length ? p.sessions.slice().reverse().map(s => <button key={s.id} className={active?.id === s.id ? "selected" : ""} onClick={() => p.onView(s)}><time>{new Date(s.created).toLocaleString()}</time><span>{s.turns.length} turns · {s.state}</span></button>) : <p>No saved conversations yet.</p>}</section>
  </div>;
}

function SavedInformation({ store, category, onCategory, onCopy, onEdit, onDelete, onClear, onView }: { store: InfoCaptureStore; category: InfoCategory | "All"; onCategory: (category: InfoCategory | "All") => void; onCopy: (text: string) => void; onEdit: (id: string, value: string, category: InfoCategory) => void; onDelete: (id: string) => void; onClear: () => void; onView: (sessionId: string, turnId: string) => void }) {
  const saved = category === "All" ? store.saved : store.saved.filter(item => item.category === category);
  return <details className="saved-information"><summary><span>Saved Information</span><small>{store.saved.length} confirmed {store.saved.length === 1 ? "item" : "items"} · browser-local</small></summary><div className="saved-info-content"><div className="saved-info-toolbar"><label>Filter by category<select value={category} onChange={e => onCategory(e.target.value as InfoCategory | "All")}><option>All</option>{infoCategories.map(item => <option key={item}>{item}</option>)}</select></label><button className="quiet-btn" disabled={!store.saved.length} onClick={onClear}><Trash2 size={14}/>Delete all saved information</button></div>{saved.length ? saved.map(item => <SavedInformationCard key={item.id} item={item} onCopy={onCopy} onEdit={onEdit} onDelete={onDelete} onView={onView}/>) : <p className="saved-info-empty">{store.saved.length ? "No saved items in this category." : "No confirmed information yet. Review suggestions within conversation turns to save useful details."}</p>}</div></details>;
}

function SavedInformationCard({ item, onCopy, onEdit, onDelete, onView }: { item: SavedInfo; onCopy: (text: string) => void; onEdit: (id: string, value: string, category: InfoCategory) => void; onDelete: (id: string) => void; onView: (sessionId: string, turnId: string) => void }) {
  const [value, setValue] = useState(item.value);
  const [category, setCategory] = useState(item.category);
  return <article className="saved-info-card"><div className="saved-info-heading"><strong>{category}</strong><span className="confirmed-badge"><Check size={12}/>Confirmed by you</span></div><input maxLength={500} aria-label="Edit saved information" value={value} onChange={e => setValue(e.target.value)}/><select aria-label="Change saved information category" value={category} onChange={e => setCategory(e.target.value as InfoCategory)}>{infoCategories.map(option => <option key={option}>{option}</option>)}</select><button className="save-info-edit" disabled={!value.trim() || value.length > 500} onClick={() => onEdit(item.id, value, category)}>Save edits</button><div className="saved-info-context"><small>Extracted suggestion ({item.extractedCategory}): {item.extractedValue}</small><small>Confirmed on {new Date(item.savedAt).toLocaleString()} · source transcript</small><p>{item.editedTranscript}</p><small>Machine-generated translation</small><p>{item.machineTranslation}</p><small>Current translation</small><p>{item.translatedTranscript}</p></div><div className="saved-info-actions"><button onClick={() => onCopy(value)}><Copy size={14}/>Copy</button><button onClick={() => onView(item.sessionId, item.turnId)}><Play size={14}/>View source turn</button><button className="delete-info" onClick={() => onDelete(item.id)}><Trash2 size={14}/>Delete</button></div></article>;
}
