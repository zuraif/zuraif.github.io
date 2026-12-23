export type AssistantActionKind =
  | 'project'
  | 'tab'
  | 'stack'
  | 'message'
  | 'url';

export interface AssistantAction {
  label: string;
  kind: AssistantActionKind;
  target: string;
}

export interface KnowledgeEntry {
  id: string;
  title: string;
  category: string;
  priority?: number;
  questionVariants?: string[];
  keywords?: string[];
  answer: string;
  projectSlugs?: string[];
  actions?: AssistantAction[];
  followUps?: string[];
}

export interface KnowledgeComparison {
  id: string;
  slugA: string;
  slugB: string;
  title?: string;
  summary: string;
}

export interface KnowledgeRoleFit {
  id: string;
  role: string;
  matchLevel: string;
  keywords: string[];
  summary: string;
  projectSlugs: string[];
  honestGap?: string;
}

export interface KnowledgePack {
  schemaVersion: number;
  meta: {
    name: string;
    subtitle: string;
    greeting: string;
    scopeNote: string;
    fallbackMessage: string;
    starterQuestions: string[];
  };
  synonyms: Record<string, string[]>;
  entries: KnowledgeEntry[];
  comparisons: KnowledgeComparison[];
  roleFits: KnowledgeRoleFit[];
}

export interface AssistantResponse {
  answer: string;
  sourceLabel: string;
  confidence: 'high' | 'medium' | 'fallback';
  engine: 'local' | 'remote';
  actions: AssistantAction[];
  followUps: string[];
  activeProjectSlug?: string;
  handoffQuery?: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  sourceLabel?: string;
  confidence?: 'high' | 'medium' | 'fallback';
  engine?: 'local' | 'remote';
  actions?: AssistantAction[];
  followUps?: string[];
  handoffQuery?: string;
}
