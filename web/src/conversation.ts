export type SpeakerSide = "you" | "other";
export type ConversationTurn = {
  id: string;
  speaker: SpeakerSide;
  sourceLanguage: string;
  targetLanguage: string;
  machineTranscript: string;
  transcript: string;
  machineTranslation: string;
  translation: string;
  created: number;
  status: "complete";
};
export type ConversationSession = {
  id: string;
  created: number;
  updated: number;
  state: "active" | "paused" | "ended";
  turns: ConversationTurn[];
};

export function createConversation(now = Date.now()): ConversationSession {
  return { id: crypto.randomUUID(), created: now, updated: now, state: "active", turns: [] };
}

export function changeConversationState(session: ConversationSession, state: ConversationSession["state"], now = Date.now()): ConversationSession {
  if (session.state === "ended" && state !== "ended") return session;
  return { ...session, state, updated: now };
}

export function addConversationTurn(session: ConversationSession, turn: ConversationTurn): ConversationSession {
  if (session.state !== "active") return session;
  if (session.turns.some(item => item.id === turn.id)) return session;
  return { ...session, updated: turn.created, turns: [...session.turns, turn] };
}

export function editConversationTurn(session: ConversationSession, id: string, field: "transcript" | "translation", value: string): ConversationSession {
  return { ...session, updated: Date.now(), turns: session.turns.map(turn => turn.id === id ? { ...turn, [field]: value } : turn) };
}

export function swapConversationRoles(indianLanguage: string, speaker: SpeakerSide): { source: string; target: string; speaker: SpeakerSide } {
  return speaker === "you"
    ? { source: indianLanguage, target: "en-IN", speaker: "you" }
    : { source: "en-IN", target: indianLanguage, speaker: "other" };
}

export function loadConversationSessions(storage: Pick<Storage, "getItem">): ConversationSession[] {
  try {
    const value: unknown = JSON.parse(storage.getItem("bashabridge-conversations") || "[]");
    return Array.isArray(value) ? value.filter((item): item is ConversationSession => Boolean(item && typeof item.id === "string" && Array.isArray(item.turns))) : [];
  } catch { return []; }
}

export function saveConversationSessions(storage: Pick<Storage, "setItem">, sessions: ConversationSession[]) {
  storage.setItem("bashabridge-conversations", JSON.stringify(sessions.slice(-50)));
}
