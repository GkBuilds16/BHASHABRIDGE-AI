import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { AudioLines, ArrowDownUp, ArrowRight, AudioWaveform, Check, ChevronDown, CircleHelp, Copy, FileAudio, Headphones, Heart, History, Languages as LanguagesIcon, LockKeyhole, Mic, MicOff, Settings2, Share2, ShieldCheck, Sparkles, Square, Volume2, Waves, X } from "lucide-react";
import { FamilyConversation, FamilyHome, FamilyProfiles } from "./FamilyPages";
import { defaultPreferences, readPreferences, type Entry, type FamilyPreferences, type Language } from "./familyTypes";
const fallback: Language[] = [
  ["as-IN", "Assamese", "অসমীয়া", 0], ["bn-IN", "Bengali", "বাংলা", 1], ["brx-IN", "Bodo", "बड़ो", 0], ["doi-IN", "Dogri", "डोगरी", 0], ["en-IN", "English", "English", 1], ["gu-IN", "Gujarati", "ગુજરાતી", 1], ["hi-IN", "Hindi", "हिन्दी", 1], ["kn-IN", "Kannada", "ಕನ್ನಡ", 1], ["ks-IN", "Kashmiri", "कॉशुर", 0], ["kok-IN", "Konkani", "कोंकणी", 0], ["mai-IN", "Maithili", "मैथिली", 0], ["ml-IN", "Malayalam", "മലയാളം", 1], ["mni-IN", "Manipuri", "মৈতৈলোন্", 0], ["mr-IN", "Marathi", "मराठी", 1], ["ne-IN", "Nepali", "नेपाली", 0], ["od-IN", "Odia", "ଓଡ଼ିଆ", 1], ["pa-IN", "Punjabi", "ਪੰਜਾਬੀ", 1], ["sa-IN", "Sanskrit", "संस्कृतम्", 0], ["sat-IN", "Santali", "ᱥᱟᱱᱛᱟᱲᱤ", 0], ["sd-IN", "Sindhi", "سنڌي", 0], ["ta-IN", "Tamil", "தமிழ்", 1], ["te-IN", "Telugu", "తెలుగు", 1], ["ur-IN", "Urdu", "اردو", 0]
].map(([code, english, native, enabled]) => ({ code: String(code), english: String(english), native: String(native), saaras: true, translate: true, mayura: Boolean(enabled), bulbul: Boolean(enabled) }));
const localEntries = () => { try { return JSON.parse(localStorage.getItem("familybridge-history") || localStorage.getItem("bb-history") || "[]") as Entry[]; } catch { return []; } };
const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE ?? "", timeout: 90_000 });

export default function App() {
  const loc = useLocation();
  const navigate = useNavigate();
  const [languages, setLanguages] = useState<Language[]>(fallback);
  const [prefs, setPrefs] = useState<FamilyPreferences>(readPreferences);
  const [mode, setMode] = useState<"voice" | "family" | "live" | "text">("voice");
  const [source, setSource] = useState(() => readPreferences().preferredLanguage || defaultPreferences.preferredLanguage);
  const [target, setTarget] = useState(() => readPreferences().recipientLanguage || defaultPreferences.recipientLanguage);
  const [style, setStyle] = useState<"natural" | "formal">("formal");
  const [typed, setTyped] = useState("");
  const [transcript, setTranscript] = useState("");
  const [translation, setTranslation] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const [quality, setQuality] = useState<{ rms: number; clipping: number; silence: number } | null>(null);
  const [processing, setProcessing] = useState("browser");
  const [entries, setEntries] = useState<Entry[]>(localEntries);
  const [audioUrl, setAudioUrl] = useState("");
  const [ttsUrl, setTtsUrl] = useState("");
  const [importantTerms, setImportantTerms] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem("familybridge-terms") || "[]") as string[]; } catch { return []; } });
  const [termDraft, setTermDraft] = useState("");
  const [health, setHealth] = useState<boolean | null>(null);
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const ttsAudio = useRef<HTMLAudioElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const started = useRef(0);
  const activeLanguage = (code: string) => languages.find(l => l.code === code) ?? fallback.find(l => l.code === code)!;
  const naturalAvailable = useMemo(() => {
    const s = source === "auto" ? null : activeLanguage(source);
    return source === "auto" ? target === "en-IN" : Boolean(s?.mayura && activeLanguage(target)?.mayura && (source === "en-IN" || target === "en-IN"));
  }, [source, target, languages]);
  const supportedMode = style === "formal" || naturalAvailable;

  useEffect(() => { api.get("/api/health").then(r => setHealth(r.data.sarvamConfigured)).catch(() => setHealth(false)); api.get("/api/languages").then(r => setLanguages(r.data)).catch(() => {}); }, []);
  useEffect(() => { if (loc.pathname === "/voice") setMode("family"); else if (loc.pathname === "/conversation") setMode("live"); else if (loc.pathname === "/translate") setMode("voice"); }, [loc.pathname]);
  useEffect(() => () => { streamRef.current?.getTracks().forEach(t => t.stop()); if (audioUrl) URL.revokeObjectURL(audioUrl); }, [audioUrl]);
  useEffect(() => { if (ttsUrl) void ttsAudio.current?.play().catch(() => {}); }, [ttsUrl]);

  const analyze = async (blob: Blob) => {
    try {
      const ctx = new AudioContext();
      const data = await ctx.decodeAudioData(await blob.arrayBuffer());
      const channel = data.getChannelData(0);
      let sum = 0, clipped = 0, silent = 0;
      for (let i = 0; i < channel.length; i++) { const v = Math.abs(channel[i]); sum += v * v; if (v >= 0.985) clipped++; if (v < 0.008) silent++; }
      const result = { rms: Math.sqrt(sum / Math.max(1, channel.length)), clipping: clipped / channel.length, silence: silent / channel.length };
      setQuality(result); await ctx.close();
      if (result.rms < 0.012) setNotice("This recording is very quiet. You can still try it, or record again closer to the microphone.");
      else if (result.clipping > 0.015) setNotice("Some audio is clipped. A little more distance from the microphone may help.");
      else if (result.silence > 0.8) setNotice("There is a lot of silence in this recording. Check the clip before continuing.");
      else setNotice("Audio checked. These signal checks describe volume and clipping, not speech recognition confidence.");
    } catch { setQuality(null); setNotice("The browser could not inspect this file’s audio levels. Transcription can still be attempted."); }
  };
  const stopRecording = () => { if (recorder.current?.state === "recording") recorder.current.stop(); setIsRecording(false); };
  const startRecording = async () => {
    setError(""); setNotice(""); setQuality(null); setDuration(0); setTranscript(""); setTranslation(""); setTtsUrl(""); setRecordedBlob(null);
    try {
      const supported = navigator.mediaDevices.getSupportedConstraints();
      const audio: MediaTrackConstraints = { echoCancellation: supported.echoCancellation, autoGainControl: supported.autoGainControl, noiseSuppression: processing !== "standard" && supported.noiseSuppression };
      const stream = await navigator.mediaDevices.getUserMedia({ audio, video: false }); streamRef.current = stream;
      const preferred = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find(t => MediaRecorder.isTypeSupported(t));
      const rec = new MediaRecorder(stream, preferred ? { mimeType: preferred } : undefined); recorder.current = rec; chunks.current = [];
      rec.ondataavailable = e => { if (e.data.size) chunks.current.push(e.data); };
      rec.onstop = async () => { stream.getTracks().forEach(t => t.stop()); const blob = new Blob(chunks.current, { type: rec.mimeType || "audio/webm" }); setDuration(Math.max(1, Math.round((Date.now() - started.current) / 1000))); setAudioUrl(URL.createObjectURL(blob)); await analyze(blob); window.dispatchEvent(new CustomEvent("bb-audio", { detail: { blob, duration: Math.max(1, (Date.now() - started.current) / 1000) } })); };
      started.current = Date.now(); rec.start(250); setIsRecording(true);
    } catch { setError("Microphone access was not available. Allow microphone access or upload a recording instead."); }
  };
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  useEffect(() => { const listener = (e: Event) => setRecordedBlob((e as CustomEvent).detail.blob); window.addEventListener("bb-audio", listener); return () => window.removeEventListener("bb-audio", listener); }, []);

  const makeSpeech = async (text: string, languageCode = target) => {
    setBusy("speak");
    try { const r = await api.post("/api/speak", { text, languageCode }); setTtsUrl(`data:${r.data.mimeType};base64,${r.data.audio}`); return true; }
    catch (e) { setError(axios.isAxiosError(e) ? `Translation is ready, but voice could not be generated: ${e.response?.data?.error ?? e.message}` : "Translation is ready, but voice could not be generated."); return false; }
    finally { setBusy(""); }
  };

  const runTranscription = async (blob: Blob, secs: number) => {
    if (secs > 30) { setError("Saaras quick transcription is limited to 30 seconds. Record a shorter message."); return; }
    setBusy("transcribe"); setError(""); setTranscript(""); setTranslation(""); setTtsUrl("");
    try {
      const form = new FormData();
      const extension = blob.type.includes("mp4") ? "m4a" : blob.type.includes("mpeg") || blob.type.includes("mp3") ? "mp3" : blob.type.includes("wav") ? "wav" : blob.type.includes("ogg") ? "ogg" : blob.type.includes("webm") ? "webm" : "audio";
      form.append("audio", blob, `recording.${extension}`); form.append("durationSeconds", String(secs)); form.append("languageCode", source); form.append("mode", "codemix");
      const r = await api.post("/api/transcribe", form); const recognized = String(r.data.transcript ?? ""); setTranscript(recognized);
      if (source === "auto" && r.data.languageCode && languages.some(l => l.code === r.data.languageCode)) setSource(r.data.languageCode);
      if (r.data.languageProbability != null) setNotice(`Detected language confidence: ${Math.round(r.data.languageProbability * 100)}%. This is language detection confidence, not word accuracy.`);
      if (!recognized.trim()) { setError("No speech was recognized in this clip. Check the recording or try again."); return; }
      if (style === "natural" && !naturalAvailable) { setError("Natural conversation style is available for Mayura’s verified English↔Indian language pairs. Choose Formal for this language pair."); return; }
      setBusy("translate");
      const detected = source === "auto" ? (languages.some(l => l.code === r.data.languageCode) ? r.data.languageCode : null) : source;
      if (!detected) { setError("The speech language was not detected clearly enough to choose a translation route. Please select the language and try again."); return; }
      const translated = await api.post("/api/translate", { text: recognized, sourceLanguage: detected, targetLanguage: target, style });
      setTranslation(translated.data.translatedText);
      const row: Entry = { id: crypto.randomUUID(), source: detected, target, transcript: recognized, translation: translated.data.translatedText, created: Date.now(), model: translated.data.model };
      const next = [row, ...entries].slice(0, 100); setEntries(next); localStorage.setItem("familybridge-history", JSON.stringify(next));
      if (prefs.speechOutput === "audio") await makeSpeech(translated.data.translatedText);
    }
    catch (e) { setError(axios.isAxiosError(e) ? e.response?.data?.error ?? e.message : "Transcription failed."); }
    finally { setBusy(""); }
  };
  const translateText = async (text: string, voiceMessage = mode !== "text") => {
    if (!text.trim()) { setError("Add a message or record a short voice note first."); return; }
    if (source === "auto" && target !== "en-IN") { setError("Auto-detection is available here for conversational translation to English. Choose a source language for this target."); return; }
    if (style === "natural" && !supportedMode) { setError("Natural conversation style is available for Mayura’s verified English↔Indian language pairs. Choose Formal for this language pair."); return; }
    setBusy("translate"); setError(""); setTranslation(""); setTtsUrl("");
    try { const r = await api.post("/api/translate", { text: text.trim(), sourceLanguage: source, targetLanguage: target, style }); setTranslation(r.data.translatedText); const row: Entry = { id: crypto.randomUUID(), source, target, transcript: text.trim(), translation: r.data.translatedText, created: Date.now(), model: r.data.model }; const next = [row, ...entries].slice(0, 100); setEntries(next); localStorage.setItem("familybridge-history", JSON.stringify(next)); if (voiceMessage && prefs.speechOutput === "audio") await makeSpeech(r.data.translatedText); }
    catch (e) { setError(axios.isAxiosError(e) ? e.response?.data?.error ?? e.message : "Translation failed."); }
    finally { setBusy(""); }
  };
  const speak = async () => { if (!translation) return; setError(""); await makeSpeech(translation); };
  const onUpload = async (file?: File) => { if (!file) return; setError(""); setTranscript(""); setTranslation(""); setTtsUrl(""); const url = URL.createObjectURL(file); setAudioUrl(url); await analyze(file); const seconds = await fileDuration(file); setDuration(seconds); setRecordedBlob(file); };
  const fileDuration = (file: Blob) => new Promise<number>(resolve => { const el = document.createElement("audio"); el.preload = "metadata"; el.onloadedmetadata = () => { URL.revokeObjectURL(el.src); resolve(Math.ceil(el.duration || 0)); }; el.onerror = () => resolve(0); el.src = URL.createObjectURL(file); });
  const beginTranslation = () => { if (mode === "text") { void translateText(typed, false); return; } if (transcript.trim()) { void translateText(transcript, true); return; } if (recordedBlob) { void runTranscription(recordedBlob, duration); return; } setError("Record or upload a short audio clip first."); };
  const swap = () => { if (source === "auto") { setSource(target); setTarget("en-IN"); } else { setSource(target); setTarget(source); } };
  const removeEntry = (id: string) => { const next = entries.filter(e => e.id !== id); setEntries(next); localStorage.setItem("familybridge-history", JSON.stringify(next)); };
  const clearHistory = () => { setEntries([]); localStorage.removeItem("familybridge-history"); localStorage.removeItem("bb-history"); };
  const onCopy = async () => { await navigator.clipboard.writeText(translation); setCopied(true); window.setTimeout(() => setCopied(false), 1500); };
  const onShare = async () => { const message = `${prefs.yourName}: ${translation}`; if (navigator.share) { try { await navigator.share({ title: "FamilyBridge message", text: message }); } catch { /* user dismissed the share sheet */ } } else { await onCopy(); setShared(true); window.setTimeout(() => setShared(false), 1800); } };
  const addImportantTerm = () => { const value = termDraft.trim(); if (!value) return; const next = [...new Set([...importantTerms, value])].slice(0, 20); setImportantTerms(next); localStorage.setItem("familybridge-terms", JSON.stringify(next)); setTermDraft(""); };
  const removeImportantTerm = (value: string) => { const next = importantTerms.filter(term => term !== value); setImportantTerms(next); localStorage.setItem("familybridge-terms", JSON.stringify(next)); };
  const openEntry = (entry: Entry) => { setSource(entry.source); setTarget(entry.target); setTranscript(entry.transcript); setTranslation(entry.translation); setMode("voice"); navigate("/translate"); };
  const playEntry = (entry: Entry) => { openEntry(entry); void makeSpeech(entry.translation, entry.target); };
  const replyIn = (from: string, to: string) => { setSource(from); setTarget(to); setTranscript(""); setTranslation(""); setRecordedBlob(null); setMode("family"); navigate("/voice"); };
  const showWork = loc.pathname === "/translate" || loc.pathname === "/voice";
  const savePreferences = (next: FamilyPreferences) => { setPrefs(next); setSource(next.preferredLanguage); setTarget(next.recipientLanguage); localStorage.setItem("familybridge-preferences", JSON.stringify(next)); };
  const sourceForCheck = mode === "text" ? typed : transcript;
  const sourceNumbers = sourceForCheck.match(/[\p{N}]+(?:[.,:/-][\p{N}]+)*/gu) ?? [];
  const missingNumbers = sourceNumbers.filter(value => translation && !translation.includes(value));
  const missingTerms = importantTerms.filter(value => translation && !translation.toLocaleLowerCase().includes(value.toLocaleLowerCase()));

  return <div className={`app ${mode === "family" || loc.pathname === "/" ? "family" : ""} text-${prefs.textSize}`}>
    <header className="topbar"><Link className="brand" to="/"><span className="brand-mark"><AudioLines size={20}/></span><span>Family<span className="brand-accent">Bridge</span><small>AI</small></span></Link><nav className="main-nav"><NavLink to="/" className={({isActive}) => isActive ? "active" : ""}>Home</NavLink><NavLink to="/translate" className={({isActive}) => isActive ? "active" : ""}>Translate</NavLink><NavLink to="/conversation" className={({isActive}) => isActive ? "active" : ""}>Family messages</NavLink><NavLink to="/voice" className={({isActive}) => isActive ? "active" : ""}>Voice notes</NavLink><NavLink to="/family" className={({isActive}) => isActive ? "active" : ""}>Profiles</NavLink></nav><div className="top-actions"><div className={`connection ${health ? "ok" : "offline"}`}><span/> {health ? "Sarvam key configured" : health === null ? "Checking service" : "API key needed"}</div><Link to="/privacy" className="icon-btn" title="Privacy and settings"><ShieldCheck size={18}/></Link><Link className="profile" to="/family" aria-label="Family language profiles">{prefs.yourName.slice(0,1).toUpperCase()}</Link></div></header>
    <div className="layout"><aside className="sidebar"><div className="side-label">YOUR FAMILY</div><NavLink to="/" className={({isActive}) => `side-link ${isActive ? "selected" : ""}`}><Heart size={17}/> Family home</NavLink><NavLink to="/voice" className={({isActive}) => `side-link ${isActive ? "selected" : ""}`}><Mic size={17}/> Voice message</NavLink><NavLink to="/conversation" className={({isActive}) => `side-link ${isActive ? "selected" : ""}`}><LanguagesIcon size={17}/> Conversation <span className="count">{entries.length}</span></NavLink><NavLink to="/translate" className={({isActive}) => `side-link ${isActive ? "selected" : ""}`}><FileAudio size={17}/> Text translation</NavLink><NavLink to="/family" className={({isActive}) => `side-link ${isActive ? "selected" : ""}`}><Heart size={17}/> Language profiles</NavLink><NavLink to="/history" className="side-link"><History size={17}/> History</NavLink><div className="side-bottom"><div className="side-label">YOUR PRIVACY</div><div className="privacy-mini"><LockKeyhole size={16}/><span>Message text stays in this browser. Audio is not saved on our servers.</span></div><NavLink to="/privacy" className="side-link subtle"><Settings2 size={17}/> Settings & privacy</NavLink></div></aside>
    <main className="content">{loc.pathname === "/" ? <FamilyHome prefs={prefs} entries={entries}/> : loc.pathname === "/family" ? <FamilyProfiles value={prefs} languages={languages} onSave={savePreferences}/> : loc.pathname === "/conversation" ? <FamilyConversation entries={entries} prefs={prefs} languages={languages} onReply={replyIn} onOpen={openEntry} onPlay={playEntry}/> : showWork ? <>
      <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-dot"/> YOUR WORDS, THEIR LANGUAGE</div><h1>{mode === "family" ? `A voice message for ${prefs.recipientName}.` : mode === "text" ? "A message they can understand." : "Say it in the language you speak."}</h1><p>{mode === "family" ? `Speak ${activeLanguage(source).english} and let ${prefs.recipientName} hear it in ${activeLanguage(target).english}.` : mode === "text" ? "Write your message, then check both sides before sharing." : "FamilyBridge keeps the original and translated message together."}</p></div><Link className="quiet-btn" to="/family"><Heart size={16}/>Family profiles</Link></div>
      <div className="mode-switch"><button className={mode === "family" || mode === "voice" ? "selected" : ""} onClick={() => setMode(loc.pathname === "/voice" ? "family" : "voice")}><Mic size={15}/>Voice message</button><button className={mode === "text" ? "selected" : ""} onClick={() => setMode("text")}><LanguagesIcon size={15}/>Text message</button></div>
      <div className="workspace-grid"><section className="work-panel"><div className="language-bar"><LanguagePicker value={source} onChange={setSource} languages={languages} auto/><button className="swap-btn" onClick={swap} aria-label="Swap languages"><ArrowDownUp size={16}/></button><LanguagePicker value={target} onChange={setTarget} languages={languages}/><span className="style-wrap"><button className="style-btn" disabled={style === "formal" && !naturalAvailable} onClick={() => setStyle(style === "natural" ? "formal" : "natural")} title={naturalAvailable ? "Switch translation style" : "Natural style is only available for verified Mayura English and Indian language pairs"}><Sparkles size={14}/>{style === "natural" ? "Natural" : "Formal"}<ChevronDown size={13}/></button></span></div>
      {mode === "text" ? <div className="text-entry"><label htmlFor="text">YOUR MESSAGE</label><textarea id="text" value={typed} onChange={e => setTyped(e.target.value)} placeholder="Type the message you want to translate…" maxLength={2000}/><div className="text-foot"><span>Meaning and names matter. Edit either side anytime.</span><span>{typed.length}/2,000</span></div></div> : <div className={`capture ${mode === "family" ? "capture-family" : ""}`}><div className="capture-top"><div className="capture-label"><span className={`mic-led ${isRecording ? "recording" : ""}`}/>{isRecording ? "LISTENING" : "YOUR MESSAGE"}</div>{duration > 0 && <span className="duration">{String(Math.floor(duration / 60)).padStart(2,"0")}:{String(duration % 60).padStart(2,"0")}</span>}</div><div className="mic-zone"><div className={`wave-ring ${isRecording ? "active" : ""}`}><button className="mic-button" onClick={isRecording ? stopRecording : startRecording} aria-label={isRecording ? "Stop recording" : "Start recording"}>{isRecording ? <Square size={22} fill="currentColor"/> : <Mic size={25}/>}</button></div><div className="mic-copy"><strong>{isRecording ? "I’m listening…" : "Tap to speak"}</strong><span>{isRecording ? "Tap the square when you’re done" : "Up to 30 seconds · One person at a time"}</span></div></div><div className="capture-divider"><span/>or<span/></div><label className="upload-btn"><FileAudio size={16}/> Upload a recording<input type="file" accept="audio/*,.webm,.m4a,.mp3,.wav" onChange={e => void onUpload(e.target.files?.[0])}/></label><div className="audio-mode"><div><Waves size={15}/><span>Noise handling</span></div><select value={processing} onChange={e => setProcessing(e.target.value)} aria-label="Noise handling"><option value="standard">Standard</option><option value="browser">Browser noise suppression</option><option value="strong" disabled>Strong enhancement · not installed</option></select></div></div>}
      {audioUrl && mode !== "text" && <div className="audio-preview"><audio controls src={audioUrl}/>{quality && <div className="quality-row"><span className={`quality-light ${quality.rms < .012 || quality.clipping > .015 ? "warn" : ""}`}/><span>Signal check</span><span className="quality-detail">Level {quality.rms.toFixed(3)} · clipped {(quality.clipping * 100).toFixed(1)}% · quiet {(quality.silence * 100).toFixed(0)}%</span></div>}</div>}
      <div className="processing-note"><div className="note-icon"><Waves size={15}/></div><div><strong>Noise-aware by design</strong><span>Browser mic suppression is used when supported. Audio checks flag volume and clipping; they don’t predict word accuracy.</span></div><button title="Learn about our audio pipeline" onClick={() => window.location.href = "/privacy"}><CircleHelp size={16}/></button></div>
      {error && <div className="alert error"><X size={16}/>{error}<button onClick={() => setError("")} aria-label="Dismiss"><X size={14}/></button></div>}{notice && <div className="alert note"><CircleHelp size={16}/>{notice}</div>}
      <button className="translate-btn" onClick={beginTranslation} disabled={Boolean(busy) || isRecording}>{busy ? <><span className="spinner"/>{busy === "transcribe" ? "Listening to your message…" : busy === "speak" ? "Making their voice message…" : "Carrying your meaning across…"}</> : <>{mode === "text" ? "Translate message" : prefs.speechOutput === "audio" ? "Translate & make voice message" : "Translate message"}<ArrowRight size={17}/></>}</button>
      <div className="privacy-hint"><LockKeyhole size={13}/> Audio is processed for this request. FamilyBridge does not store recordings on its server.</div>
      </section>
      <section className="result-panel"><div className="result-head"><div><span className="result-overline">YOUR MESSAGE, IN TWO LANGUAGES</span><h2>Meaning, carried over.</h2></div><span className={`result-state ${translation ? "complete" : ""}`}><span/>{translation ? "READY" : "WAITING"}</span></div><div className="result-body"><div className="result-card original"><div className="card-head"><span className="card-language"><span className="lang-orb">{activeLanguage(source)?.native.slice(0,1)}</span><span><small>ORIGINAL · {source === "auto" ? "AUTO-DETECT" : activeLanguage(source)?.english.toUpperCase()}</small><b>{prefs.yourName}</b></span></span>{transcript && <button className="edit-btn" onClick={() => { const t = window.prompt("Edit the recognized transcript", transcript); if (t !== null) setTranscript(t); }}>Edit</button>}</div><textarea className="result-text" value={mode === "text" ? typed : transcript} onChange={e => mode === "text" ? setTyped(e.target.value) : setTranscript(e.target.value)} placeholder={mode === "text" ? "Your message appears here…" : "Your words will appear here after recording."} aria-label="Editable original message"/></div><div className="transfer"><span/><div><ArrowRight size={14}/></div><span/></div><div className="result-card translated"><div className="card-head"><span className="card-language"><span className="lang-orb target-orb">{activeLanguage(target)?.native.slice(0,1)}</span><span><small>FOR {prefs.recipientName.toUpperCase()} · {activeLanguage(target)?.english.toUpperCase()}</small><b>Translated message</b></span></span>{translation && <span className="model-tag"><Sparkles size={12}/>{style === "natural" && supportedMode ? "MAYURA" : "SARVAM"}</span>}</div><textarea className="result-text translated-text" value={translation} onChange={e => setTranslation(e.target.value)} placeholder="The translated message will appear here." aria-label="Editable translated message"/></div></div><div className="result-actions"><button className="play-action" disabled={!translation || busy === "speak"} onClick={() => void speak()}>{busy === "speak" ? <span className="spinner"/> : <Volume2 size={17}/>} Listen / replay</button><button className="circle-action" disabled={!translation} onClick={() => void onCopy()} title="Copy translation">{copied ? <Check size={17}/> : <Copy size={17}/>}</button><button className="circle-action" disabled={!translation} onClick={() => void onShare()} title="Share translated message"><Share2 size={16}/></button><span className="action-spacer"/><span className="service-label">{shared ? "COPIED TO CLIPBOARD" : translation ? "EDIT BOTH MESSAGES BEFORE SHARING" : "YOUR MESSAGE WILL APPEAR HERE"}</span></div><div className="result-foot"><div className="foot-mark"><Headphones size={15}/></div><p><strong>Take a moment to check.</strong> Names, places and numbers can change across scripts. Review them before you send.</p></div><MeaningGuard terms={importantTerms} draft={termDraft} setDraft={setTermDraft} add={addImportantTerm} remove={removeImportantTerm} sourceText={sourceForCheck} translatedText={translation} numbers={missingNumbers} missingTerms={missingTerms}/>{ttsUrl && <div className="tts-player"><div><Volume2 size={14}/><span>Voice message for {prefs.recipientName} · Bulbul v4 Flash</span><a href={ttsUrl} download="familybridge-message.wav">Download</a></div><audio ref={ttsAudio} controls src={ttsUrl}/></div>}</section></div>
      <div className="below-grid"><div className="tip-card"><span className="tip-icon"><AudioLines size={17}/></span><div><strong>Give your voice some room</strong><span>Move closer to the mic in a noisy space. Stronger filtering can sometimes remove soft speech.</span></div></div><div className="tip-card"><span className="tip-icon amber"><Heart size={17}/></span><div><strong>Family mode keeps it simple</strong><span>Clearer, bigger messages for conversations that matter.</span></div><button onClick={() => setMode("family")}>Try it <ArrowRight size={14}/></button></div></div>
      </> : loc.pathname === "/history" ? <HistoryPage entries={entries} langs={languages} onDelete={removeEntry} onClear={clearHistory} onOpen={openEntry}/>: loc.pathname === "/privacy" ? <PrivacyPage/> : <div className="empty-page"><AudioWaveform size={24}/><h1>No language barrier between generations.</h1><Link to="/translate">Open translator <ArrowRight size={16}/></Link></div>}</main></div>
    <footer className="footer"><span>© 2026 FamilyBridge AI</span><span>No language barrier between generations.</span><span><span className={`footer-dot ${health ? "" : "offline"}`}/>{health ? "Sarvam key configured" : "Configure a server-side Sarvam API key to translate"}</span></footer>
  </div>;
}

function LanguagePicker({ value, onChange, languages, auto = false }: { value: string; onChange: (v: string) => void; languages: Language[]; auto?: boolean }) {
  const [open, setOpen] = useState(false); const [search, setSearch] = useState(""); const ref = useRef<HTMLDivElement>(null); const selected = languages.find(l => l.code === value);
  useEffect(() => { const fn = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); }; window.addEventListener("mousedown", fn); return () => window.removeEventListener("mousedown", fn); }, []);
  const options = languages.filter(l => l.english.toLowerCase().includes(search.toLowerCase()) || l.native.includes(search));
  return <div className="picker" ref={ref}><button className="language-select" onClick={() => { setOpen(!open); setSearch(""); }}><span className="picker-script">{value === "auto" ? "✳" : selected?.native.slice(0,2)}</span><span className="picker-text"><small>{auto ? "SPEAKING IN" : "TRANSLATE TO"}</small><strong>{value === "auto" ? "Auto detect" : selected?.english}</strong></span><ChevronDown size={15}/></button>{open && <div className="picker-menu"><input autoFocus value={search} onChange={e => setSearch(e.target.value)} placeholder="Search languages…"/>{auto && <button className="picker-option" onClick={() => { onChange("auto"); setOpen(false); }}>✳ <span>Auto detect</span><small>Speech</small></button>}<div className="picker-list">{options.map(l => <button className={`picker-option ${l.code === value ? "chosen" : ""}`} key={l.code} onClick={() => { onChange(l.code); setOpen(false); }}><span className="option-native">{l.native.slice(0,2)}</span><span>{l.english}</span><small>{l.native}</small></button>)}</div></div>}</div>;
}

function HistoryPage({ entries, langs, onDelete, onClear, onOpen }: { entries: Entry[]; langs: Language[]; onDelete: (id:string)=>void; onClear: ()=>void; onOpen:(e:Entry)=>void }) {
  return <div className="subpage"><div className="eyebrow"><span className="eyebrow-dot"/> STORED ON THIS DEVICE</div><div className="subpage-head"><div><h1>Recent conversations</h1><p>Your history stays in this browser and can be cleared whenever you like.</p></div>{entries.length > 0 && <button className="quiet-btn" onClick={onClear}><X size={15}/>Clear history</button>}</div>{entries.length ? <div className="history-list">{entries.map(e => <article key={e.id} className="history-row"><div className="history-route">{langs.find(l=>l.code===e.source)?.native} <ArrowRight size={14}/> {langs.find(l=>l.code===e.target)?.native}</div><div className="history-copy"><strong>{e.transcript}</strong><span>{e.translation}</span></div><time>{new Date(e.created).toLocaleString()}</time><button className="circle-action" onClick={() => onOpen(e)} title="Open translation"><ArrowRight size={16}/></button><button className="circle-action danger" onClick={() => onDelete(e.id)} title="Delete entry"><X size={15}/></button></article>)}</div> : <div className="empty-state"><History size={25}/><h2>No conversations saved here yet.</h2><span>When you translate a message, it appears here for quick reference.</span><Link className="translate-btn compact" to="/">Start a translation <ArrowRight size={16}/></Link></div>}</div>;
}
function PrivacyPage() { return <div className="subpage privacy-page"><div className="eyebrow"><span className="eyebrow-dot"/> PRIVACY & SETTINGS</div><h1>Your conversations are personal.</h1><p className="lead">FamilyBridge sends only the content needed to provide the feature you choose.</p><div className="privacy-cards"><article><LockKeyhole size={20}/><h2>Audio handling</h2><p>Audio is sent to Sarvam for transcription. FamilyBridge does not write recordings to disk or keep them after the request. Sarvam’s retention terms apply to provider processing.</p></article><article><History size={20}/><h2>Translation history</h2><p>History is saved in this browser’s local storage. It is not synced to an account. Clear it from the History page or your browser storage.</p></article><article><MicOff size={20}/><h2>Microphone access</h2><p>The microphone starts only after you tap the record control. Your browser shows its own microphone indicator while capture is active.</p></article><article><Settings2 size={20}/><h2>Noise processing</h2><p>Browser echo cancellation, gain control and noise suppression are requested when available. Signal checks report level, clipping and silence; they are not confidence scores.</p></article></div><div className="service-card"><div className="service-icon"><ShieldCheck size={18}/></div><div><strong>Service connection</strong><span>Speech, translation and optional voice generation use Sarvam AI. A server-side API key is required. Never enter a key in this page.</span></div><span className="status-chip">SERVER ONLY</span></div><Link to="/" className="translate-btn compact">Back to family home <ArrowRight size={16}/></Link></div>; }

function MeaningGuard({ terms, draft, setDraft, add, remove, sourceText, translatedText, numbers, missingTerms }: { terms: string[]; draft: string; setDraft: (value: string) => void; add: () => void; remove: (value: string) => void; sourceText: string; translatedText: string; numbers: string[]; missingTerms: string[] }) {
  return <section className="meaning-guard"><div className="meaning-heading"><div className="meaning-icon"><ShieldCheck size={16}/></div><div><strong>MeaningGuard</strong><span>A manual review aid for details that matter.</span></div></div><form className="term-form" onSubmit={e => { e.preventDefault(); add(); }}><label htmlFor="important-term">Add an important name or term</label><div><input id="important-term" maxLength={64} value={draft} onChange={e => setDraft(e.target.value)} placeholder="e.g. Ammamma or Ravi"/><button type="submit" disabled={!draft.trim()}>Add</button></div></form>{terms.length > 0 && <div className="term-list">{terms.map(term => <span className={`term-chip ${translatedText && missingTerms.includes(term) ? "term-review" : ""}`} key={term}>{term}<span>{!translatedText ? "waiting" : missingTerms.includes(term) ? "review" : "present"}</span><button onClick={() => remove(term)} aria-label={`Remove ${term}`}>×</button></span>)}</div>}<div className="guard-checks">{sourceText && translatedText && <div><span className={numbers.length ? "guard-warn" : "guard-ok"}>{numbers.length ? "Review" : "Check"}</span><span>{numbers.length ? `Numbers to review: ${numbers.join(", ")}` : "No source numerals were dropped by the exact-text check."}</span></div>}<p>Exact text checks can miss transliteration or a valid change of script. They are not a translation accuracy score; compare the original and translated messages yourself.</p></div></section>;
}
