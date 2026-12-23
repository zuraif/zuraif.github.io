import { PROJECTS } from '../data/portfolio';
import { answerLocally, retrieveContextChunks } from './assistantEngine';
import type { AssistantAction, AssistantMessage, AssistantResponse } from './assistantTypes';

/**
 * Optional future remote proxy URL (e.g. a Cloudflare Worker wrapping Gemini API).
 * When unset (default on GitHub Pages), everything runs 100% locally in-browser.
 */
const REMOTE_API_URL = (import.meta.env.VITE_ASSISTANT_API_URL as string | undefined)?.trim() || '';

export function isRemoteProviderConfigured(): boolean {
  return Boolean(REMOTE_API_URL);
}

export async function askPortfolioAssistant(
  question: string,
  history: AssistantMessage[],
  lastProjectSlug?: string
): Promise<AssistantResponse> {
  const local = answerLocally(question, lastProjectSlug);

  // Use local engine directly unless a remote proxy endpoint is configured
  if (!REMOTE_API_URL) {
    return local;
  }

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 12000);
    const contextChunks = retrieveContextChunks(question, 6);

    const res = await fetch(REMOTE_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        question,
        history: history.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        contextChunks,
      }),
    });
    window.clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = (await res.json()) as Partial<AssistantResponse> & { projectSlugs?: unknown };
    if (!data.answer || typeof data.answer !== 'string') {
      throw new Error('Malformed proxy response');
    }

    const isFallback = data.confidence === 'fallback';
    const slugActions: AssistantAction[] = Array.isArray(data.projectSlugs)
      ? data.projectSlugs
          .filter((s): s is string => typeof s === 'string')
          .map((slug) => PROJECTS.find((p) => p.slug === slug))
          .filter((p): p is NonNullable<typeof p> => Boolean(p))
          .slice(0, 3)
          .map((p) => ({ label: `Open ${p.shortTitle}`, kind: 'project' as const, target: p.slug }))
      : [];

    const fallbackActions: AssistantAction[] = isFallback
      ? [
          { label: 'Send Question to Zuraif', kind: 'message', target: question },
          { label: 'Browse All Projects', kind: 'tab', target: 'projects' },
        ]
      : slugActions.length > 0
        ? slugActions
        : local.actions.slice(0, 3);

    return {
      answer: data.answer,
      sourceLabel: data.sourceLabel || (isFallback ? 'NOT IN PORTFOLIO · HANDOFF' : 'AI · GROUNDED'),
      confidence: data.confidence || 'high',
      engine: 'remote',
      actions: Array.isArray(data.actions) && data.actions.length > 0 ? data.actions.slice(0, 3) : fallbackActions,
      followUps: Array.isArray(data.followUps) && data.followUps.length > 0 ? data.followUps.slice(0, 3) : local.followUps.slice(0, 3),
      activeProjectSlug:
        data.activeProjectSlug ??
        (slugActions[0]?.target || local.activeProjectSlug),
      handoffQuery: data.handoffQuery ?? (isFallback ? question : undefined),
    };
  } catch {
    // Never leave the visitor stuck — transparently fall back to local retrieval engine
    return local;
  }
}
