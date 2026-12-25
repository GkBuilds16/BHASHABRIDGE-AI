# Languages Around You: data and method

## Language data

Regional suggestions use the Office of the Registrar General & Census Commissioner, India, **C-16: Population by mother tongue, India â€” 2011**. The catalog describes tables at India, state, district, tahsil and town levels. This implementation uses a conservative set of state-level leading mother-tongue records only. It does not use district or town results, publish percentages, or treat mother tongue as proof of a person's current language ability. Census 2011 is historical and is not a current population estimate.

Source: [Census of India C-16 catalog and downloads](https://censusindia.gov.in/nada/index.php/catalog/10191). The state selection excludes newer administrative units and states whose boundaries were materially reorganized after 2011 (including Telangana and Jammu and Kashmir). For an unmatched region, the UI avoids a regional prevalence claim and offers English as an additional cross-region travel option only. The state list shown in the interface is broader than the evidence subset; a region without a matching record does not receive an invented local recommendation.

The interface separately identifies languages listed in the **Eighth Schedule to the Constitution**. This is a constitutional scheduled-language status, not a claim that the language is an official language in the selected state. State and Union Territory official-language status is not inferred by this feature.

Source: [Constitution of India, Eighth Schedule](https://www.legislative.gov.in/static/uploads/2025/08/7af1daa22d65f9d04c00ae9b9aa5a799.pdf#page=628). The product labels the Census year and explains that a language is not spoken by everyone in a region.

## Recommendation method

The feature maps a manually selected or reverse-geocoded state to one state-level Census mother-tongue suggestion where the 2011 boundary is usable. It adds English only as an optional cross-region travel language and explicitly says that this is not a local prevalence claim. No percentages or district-level claims are shown. Manually entered district and nearby-place values are displayed for the user but do not alter recommendations.

## Model capability verification

Capabilities come from the existing `/api/languages` response and `server/src/languages.ts` fallback. The feature does not infer service support from a language name. For the displayed regional-to-English direction, complete voice translation requires the regional language's Saaras flag, Translate support on both sides, and English Bulbul output. A language with Translate but without those voice stages is labeled text-only or partial; a language missing Translate is unsupported. Phrase playback is separately disabled unless that language's Bulbul flag is true. Provider flags describe configured product support, not live availability or guaranteed quality.

## Verified phrases

The small phrase set contains only Hindi and Kannada greeting and a Kannada â€œExcuse meâ€ phrase from NITI Aayog's *Ek Bharat Shreshtha Bharat* Hindiâ€“Kannada phrase guide, published in 2020 (PDF p. 62). Other languages and situations show a clear â€œno reviewed phrase availableâ€ message. No emergency phrase is included. Machine translation is available through the existing translator after a user chooses a verified phrase; it is not used to seed this phrase set.

Source: [NITI Aayog, Ek Bharat Shreshtha Bharat](https://www.niti.gov.in/sites/default/files/2020-03/EkBharatShreshthaBharat.pdf#page=63).

## Location and privacy

Location is optional. The user presses **Use current region**, sees the data-sharing explanation, and then the browser presents its permission prompt. On approval, a single approximate-accuracy browser position is sent to the configured reverse-geocoder (default: OpenStreetMap Nominatim) to identify a state. The UI requests state-level resolution and uses only the returned state string. It does not send coordinates to Sarvam, write them to local storage, or track location. The state/district/place entered or detected lives only in the component's in-memory state and is cleared on page reload.

The [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/) requires an identifying referrer or user agent, suitable attribution, a maximum of one request per second for the application, and the ability to switch services. BashaBridge displays Nominatim attribution, makes at most one lookup per explicit click, and supports replacing the endpoint through `VITE_REVERSE_GEOCODER_URL`. The client throttle is per page and is not a global application traffic limiter; deployments must review traffic expectations and add an appropriate shared proxy or provider before public high-volume use. If lookup is denied, unavailable, or fails, the manual state selector remains available. The app does not repeatedly prompt or watch position.

## Known limitations

- 2011 Census categories and boundaries are historical; user language practices are more varied than a single suggestion.
- State-level suggestions do not identify a district's language mix. No district-level ranking is currently shown.
- Unmatched/reorganized states receive no local prevalence suggestion.
- The phrase list is intentionally tiny, not a phrasebook; emergency wording is omitted.
- Capability registry flags are not a runtime health check. Sarvam may be unreachable or a request may fail.
- Reverse geocoding depends on a third-party service and network availability after explicit user permission.

