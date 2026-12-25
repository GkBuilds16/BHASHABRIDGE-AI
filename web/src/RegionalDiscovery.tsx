import { useState } from "react";
import { ArrowRight, Copy, MapPin, Navigation, Volume2 } from "lucide-react";
import type { Language } from "./familyTypes";
import { phrasesFor, recommendationsFor, situations } from "./regional-discovery";

const allRegions = ["Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal"];
const geocoder = import.meta.env.VITE_REVERSE_GEOCODER_URL ?? "https://nominatim.openstreetmap.org/reverse";
let lastGeocoderRequestAt = 0;

export function RegionalDiscovery({ languages, onUseLanguage, onUsePhrase, onPlay }: { languages: Language[]; onUseLanguage: (language: string) => void; onUsePhrase: (language: string, phrase: string) => void; onPlay: (text: string, language: string) => void }) {
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [place, setPlace] = useState("");
  const [situation, setSituation] = useState("Greetings");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const recommendations = recommendationsFor(state, languages);

  const detect = () => {
    setMessage("");
    if (!navigator.geolocation) { setMessage("Location detection is unavailable in this browser. Choose a state below."); return; }
    if (Date.now() - lastGeocoderRequestAt < 1000) { setMessage("Please wait a moment before requesting another location lookup."); return; }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(async position => {
      try {
        if (Date.now() - lastGeocoderRequestAt < 1000) throw new Error("lookup rate limited");
        lastGeocoderRequestAt = Date.now();
        const url = new URL(geocoder);
        url.searchParams.set("format", "jsonv2");
        url.searchParams.set("zoom", "5");
        url.searchParams.set("lat", String(position.coords.latitude));
        url.searchParams.set("lon", String(position.coords.longitude));
        const response = await fetch(url.toString(), { headers: { Accept: "application/json" } });
        if (!response.ok) throw new Error("lookup failed");
        const result = await response.json() as { address?: { state?: string } };
        const detected = result.address?.state;
        const match = allRegions.find(region => region.toLowerCase() === detected?.toLowerCase());
        if (!match) throw new Error("state unavailable");
        setState(match); setDistrict(""); setPlace("");
        setMessage(`Approximate state detected: ${match}. District is not inferred; recommendations use state-level 2011 Census data.`);
      } catch {
        setMessage("The one-time lookup could not identify a state. Choose it manually; your coordinates were not saved.");
      } finally { setBusy(false); }
    }, error => {
      setBusy(false);
      setMessage(error.code === error.PERMISSION_DENIED ? "Location permission was declined. You can choose a region manually." : "Location is unavailable. You can choose a region manually.");
    }, { enableHighAccuracy: false, maximumAge: 0, timeout: 12000 });
  };

  const capabilityText = (value: string) => ({ "full-voice": "Full voice translation available: regional to English", "text-only": "Text translation only", partial: "Partial voice support", unsupported: "Not currently supported" }[value] ?? "Not currently supported");
  return <section className="regional-card" aria-labelledby="regional-title">
    <div className="regional-head"><div><span className="section-kicker">LOCAL LANGUAGE DISCOVERY</span><h2 id="regional-title">Languages Around You</h2><p>Optional, state-level suggestions based on Census 2011. Language use varies across people and places. Voice status is for regional-to-English translation.</p></div><span className="regional-icon"><MapPin size={18}/></span></div>
    <div className="regional-location"><div className="regional-location-actions"><button type="button" className="regional-detect" onClick={detect} disabled={busy}><Navigation size={15}/>{busy ? "Checkingâ€¦" : "Use current region"}</button><span>One request after you choose; no continuous tracking. Lookup by OpenStreetMap Nominatim.</span></div><p className="regional-consent">If you continue, your browser will ask permission. After approval, the location coordinates provided by your browser are sent once to OpenStreetMap Nominatim to identify your state. They are not sent to Sarvam or stored by BashaBridge. You can skip this and select manually.</p>
      <div className="regional-fields"><label>State or union territory<select value={state} onChange={event => { setState(event.target.value); setDistrict(""); setMessage(""); }}><option value="">Choose a region</option>{allRegions.map(region => <option key={region}>{region}</option>)}</select></label><label>District (optional)<input value={district} onChange={event => setDistrict(event.target.value)} placeholder="Enter district" maxLength={80}/></label><label>Nearby place (optional)<input value={place} onChange={event => setPlace(event.target.value)} placeholder="Town or area" maxLength={80}/></label></div>
      <p className="regional-note">{message || (state ? `${state}${district ? ` Â· ${district} (entered by you)` : ""}${place ? ` Â· ${place} (entered by you)` : ""}. Recommendations remain state-level.` : "Choose a state to see recommendations. District and nearby place are not used to infer languages.")}</p>
    </div>
    {state && <div className="regional-results">{recommendations.length ? recommendations.map((item, index) => <article className="regional-language" key={`${item.languageCode}-${index}`}><div className="regional-language-top"><div><span className={`regional-kind ${item.kind}`}>{item.kind === "regional" ? "Regionally prominent Â· Census 2011" : "Additional travel option"}</span><h3>{item.languageName}<small>{languages.find(language => language.code === item.languageCode)?.native}</small></h3></div><span className={`regional-capability ${item.capability}`}>{capabilityText(item.capability)}</span></div><p>{item.reason}</p><p className="regional-status">{item.kind === "regional" ? "Regional relevance is based on mother-tongue listings; this is not a claim that everyone speaks it." : "No local prevalence claim."}{["as-IN", "bn-IN", "brx-IN", "doi-IN", "gu-IN", "hi-IN", "kn-IN", "ks-IN", "kok-IN", "mai-IN", "ml-IN", "mni-IN", "mr-IN", "ne-IN", "od-IN", "pa-IN", "sa-IN", "sat-IN", "sd-IN", "ta-IN", "te-IN", "ur-IN"].includes(item.languageCode) && item.kind === "regional" ? " Also listed in the Constitutionâ€™s Eighth Schedule (scheduled language; not a state-specific official-language claim)." : ""}</p>
        <div className="regional-phrase"><label>Quick phrase<select value={situation} onChange={event => setSituation(event.target.value)}>{situations.map(value => <option key={value}>{value}</option>)}</select></label>{phrasesFor(item.languageCode, situation).length ? phrasesFor(item.languageCode, situation).map(phrase => <div className="regional-phrase-item" key={phrase.text}><div><strong lang={item.languageCode.slice(0, 2)}>{phrase.text}</strong><span>{phrase.english}</span><small>Verified reference: {phrase.source}</small></div><div className="regional-phrase-actions"><button type="button" aria-label={`Copy ${phrase.text}`} onClick={() => void navigator.clipboard?.writeText(phrase.text)}><Copy size={15}/></button><button type="button" disabled={!languages.find(language => language.code === item.languageCode)?.bulbul} aria-label={`Play ${phrase.text}`} title={languages.find(language => language.code === item.languageCode)?.bulbul ? "Play phrase" : "Bulbul speech is not listed for this language"} onClick={() => onPlay(phrase.text, item.languageCode)}><Volume2 size={15}/></button><button type="button" onClick={() => onUsePhrase(item.languageCode, phrase.text)}>Use in translator <ArrowRight size={13}/></button></div></div>) : <p className="regional-no-phrase">No reviewed phrase is available for {item.languageName} in â€œ{situation}â€ yet. This avoids showing an unverified translation.</p>}</div>
        <button className="regional-use" type="button" onClick={() => onUseLanguage(item.languageCode)}>{item.capability === "unsupported" ? "Choose a supported language" : "Open in translator"} <ArrowRight size={14}/></button>
      </article>) : <p>No state-level language record is available for this region. You can select any supported language in the translator.</p>}</div>}
    <small className="regional-source">Sources: Census of India C-16, 2011 (state and district mother-tongue tables); NITI Aayog Ek Bharat Shreshtha Bharat phrase guide (2020). Current state boundaries do not match every 2011 boundary.</small>
  </section>;
}





