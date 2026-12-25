import { mayuraPair } from "./languages.js";

export type TranslationStyle = "natural" | "formal";
export type TranslationRoute = { model: "mayura:v1" | "sarvam-translate:v1"; mode: "modern-colloquial" | "formal"; style: TranslationStyle };
export type RouteDecision = { route: TranslationRoute } | { error: string };

export function resolveTranslationRoute(source: string, target: string, style: TranslationStyle, length: number): RouteDecision {
  if (source === "auto" && (target !== "en-IN" || style === "formal")) {
    return { error: "Select the source language for formal translation and for targets other than English." };
  }
  const useMayura = style === "natural" && (source === "auto" || Boolean(mayuraPair(source, target)));
  if (useMayura && length > 1000) return { error: "Mayura accepts up to 1,000 characters. Shorten this message or choose formal translation." };
  if (style === "natural" && !useMayura) {
    return { error: "Natural conversational translation is verified for Mayura only on English↔Indian language pairs. Choose formal style for this language pair." };
  }
  if (!useMayura && length > 2000) return { error: "Sarvam-Translate accepts up to 2,000 characters." };
  return { route: { model: useMayura ? "mayura:v1" : "sarvam-translate:v1", mode: useMayura ? "modern-colloquial" : "formal", style: useMayura ? "natural" : "formal" } };
}
