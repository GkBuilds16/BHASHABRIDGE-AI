# Language support registry

The backend registry is exposed by `/api/languages` and is used by the capability-aware selectors and request validation. Saaras and Sarvam-Translate currently list all 22 scheduled Indian languages plus English (23 languages). Mayura and Bulbul list a smaller set. “Supported” reflects documentation, not a locally measured quality guarantee.

| Language | Native name | REST code | Saaras v4 | Sarvam-Translate | Mayura | Bulbul v4 Flash |
|---|---|---:|:---:|:---:|:---:|:---:|
| Assamese | অসমীয়া | `as-IN` | ✓ | ✓ | — | — |
| Bengali | বাংলা | `bn-IN` | ✓ | ✓ | ✓ | ✓ |
| Bodo | बड़ो | `brx-IN` | ✓ | ✓ | — | — |
| Dogri | डोगरी | `doi-IN` | ✓ | ✓ | — | — |
| English | English | `en-IN` | ✓ | ✓ | ✓ | ✓ |
| Gujarati | ગુજરાતી | `gu-IN` | ✓ | ✓ | ✓ | ✓ |
| Hindi | हिन्दी | `hi-IN` | ✓ | ✓ | ✓ | ✓ |
| Kannada | ಕನ್ನಡ | `kn-IN` | ✓ | ✓ | ✓ | ✓ |
| Kashmiri | कॉशुर | `ks-IN` | ✓ | ✓ | — | — |
| Konkani | कोंकणी | `kok-IN` | ✓ | ✓ | — | — |
| Maithili | मैथिली | `mai-IN` | ✓ | ✓ | — | — |
| Malayalam | മലയാളം | `ml-IN` | ✓ | ✓ | ✓ | ✓ |
| Manipuri | মৈতৈলোন্ | `mni-IN` | ✓ | ✓ | — | — |
| Marathi | मराठी | `mr-IN` | ✓ | ✓ | ✓ | ✓ |
| Nepali | नेपाली | `ne-IN` | ✓ | ✓ | — | — |
| Odia | ଓଡ଼ିଆ | `od-IN` | ✓ | ✓ | ✓ | ✓ |
| Punjabi | ਪੰਜਾਬੀ | `pa-IN` | ✓ | ✓ | ✓ | ✓ |
| Sanskrit | संस्कृतम् | `sa-IN` | ✓ | ✓ | — | — |
| Santali | ᱥᱟᱱᱛᱟᱲᱤ | `sat-IN` | ✓ | ✓ | — | — |
| Sindhi | سنڌي | `sd-IN` | ✓ | ✓ | — | — |
| Tamil | தமிழ் | `ta-IN` | ✓ | ✓ | ✓ | ✓ |
| Telugu | తెలుగు | `te-IN` | ✓ | ✓ | ✓ | ✓ |
| Urdu | اردو | `ur-IN` | ✓ | ✓ | — | — |

Mayura is only routed here for verified English↔Indian pairs (including source auto-detection to English), not Indian↔Indian pairs. Formal style routes to Sarvam-Translate. Bulbul uses one explicit persona for most listed languages; for Malayalam and Odia the code uses dedicated v4 personas (sreejith_ml_customer and ipsita_or_customer). Sarvam added these dedicated voices in its 2026-12-23 changelog; audition generated speech before advertising voice quality.

Odia is `od-IN` on Saaras REST, translation and TTS. The distinct realtime Saaras code is `or-IN`; that transport is not in this build.
