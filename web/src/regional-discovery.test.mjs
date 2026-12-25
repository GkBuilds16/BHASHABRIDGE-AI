import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";

const source = fs.readFileSync(new URL("./regional-discovery.ts", import.meta.url), "utf8");
const compiled = ts.transpile(source, { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 });
const discovery = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
const languages = [
  { code: "en-IN", english: "English", native: "English", saaras: true, translate: true, mayura: true, bulbul: true },
  { code: "kn-IN", english: "Kannada", native: "ಕನ್ನಡ", saaras: true, translate: true, mayura: true, bulbul: true },
  { code: "as-IN", english: "Assamese", native: "অসমীয়া", saaras: true, translate: true, mayura: false, bulbul: false }
];

test("manual region selection produces state-level recommendations; district text cannot refine them", () => {
  const result = discovery.recommendationsFor("Karnataka", languages);
  assert.deepEqual(result.map(item => item.languageName), ["Kannada", "English"]);
  assert.equal(result[0].kind, "regional");
  assert.match(result[0].reason, /Census 2011/);
  assert.equal(result[0].capability, "full-voice");
});

test("states without matching 2011 boundary data fall back to the additional option", () => {
  const result = discovery.recommendationsFor("Telangana", languages);
  assert.equal(result.length, 1);
  assert.equal(result[0].kind, "additional");
  assert.match(result[0].reason, /not a claim about local prevalence/);
});

test("no district recommendation is emitted when the documented data is only used at state level", () => {
  const result = discovery.recommendationsFor("Karnataka", languages);
  assert.ok(result.every(item => item.state === "Karnataka"));
  assert.ok(!result.some(item => "district" in item));
});

test("regional and additional labels are distinct and schedule language classification is separate", () => {
  const result = discovery.recommendationsFor("Karnataka", languages);
  assert.equal(result[0].kind, "regional");
  assert.equal(result[1].kind, "additional");
  const component = fs.readFileSync(new URL("./RegionalDiscovery.tsx", import.meta.url), "utf8");
  assert.match(component, /Eighth Schedule/);
  assert.match(component, /not a state-specific official-language claim/);
});

test("voice eligibility reads the registry fields separately and unsupported languages stay unsupported", () => {
  assert.equal(discovery.capabilityFor("kn-IN", languages), "full-voice");
  assert.equal(discovery.capabilityFor("as-IN", languages), "full-voice");
  assert.equal(discovery.capabilityFor("lus-IN", languages), "unsupported");
  assert.equal(discovery.capabilityFor("kn-IN", languages.map(item => ({ ...item, saaras: false }))), "text-only");
});

test("phrases render only from reviewed data and missing phrase categories return empty", () => {
  assert.equal(discovery.phrasesFor("kn-IN", "Greetings")[0].text, "ನಮಸ್ಕಾರ");
  assert.equal(discovery.phrasesFor("kn-IN", "Emergency").length, 0);
  assert.equal(discovery.phrasesFor("as-IN", "Greetings").length, 0);
});

test("location is one-shot and exact coordinates are not written to browser storage", () => {
  const component = fs.readFileSync(new URL("./RegionalDiscovery.tsx", import.meta.url), "utf8");
  assert.equal((component.match(/getCurrentPosition\(/g) ?? []).length, 1);
  assert.match(component, /permission was declined/i);
  assert.match(component, /not sent to Sarvam or stored by BashaBridge/);
  assert.doesNotMatch(component, /localStorage|sessionStorage|watchPosition/);
});

test("phrase action pre-fills the existing translator without touching conversation history", () => {
  const app = fs.readFileSync(new URL("./App.tsx", import.meta.url), "utf8");
  assert.match(app, /setSource\(language\); setTarget\("en-IN"\); setMode\("text"\); setTyped\(phrase\)/);
  assert.match(app, /navigate\("\/translate\?mode=text"\)/);
  assert.match(app, /setConversationSessions/);
});
