import type { Question, Topic, TopicSummary } from '../types';

import javascript from './topics/javascript.json';
import react from './topics/react.json';
import typescript from './topics/typescript.json';
import css from './topics/css.json';
import performance from './topics/performance.json';
import systemDesign from './topics/system-design.json';
import nextjs from './topics/nextjs.json';
import testing from './topics/testing.json';
import accessibility from './topics/accessibility.json';
import security from './topics/security.json';
import browser from './topics/browser.json';
import networking from './topics/networking.json';
import pwa from './topics/pwa.json';
import tooling from './topics/tooling.json';
import i18n from './topics/i18n.json';
import seo from './topics/seo.json';
import aiAssisted from './topics/ai-assisted-development.json';

export const topics: Topic[] = [
  javascript,
  typescript,
  react,
  nextjs,
  css,
  performance,
  testing,
  accessibility,
  security,
  systemDesign,
  browser,
  networking,
  pwa,
  tooling,
  i18n,
  seo,
  aiAssisted,
] as unknown as Topic[];

export const allQuestions: Question[] = topics.flatMap((t) => t.questions);

export const topicSummaries: TopicSummary[] = topics.map((t) => ({
  id: t.id,
  title: t.title,
  icon: t.icon,
  description: t.description,
  color: t.color,
  accent: t.accent,
  count: t.questions.length,
}));

export function getTopicById(id: string): Topic | undefined {
  return topics.find((t) => t.id === id);
}

export function getQuestionsByTopic(topicId: string): Question[] {
  return getTopicById(topicId)?.questions ?? [];
}

export function getQuestionById(id: string): Question | undefined {
  return allQuestions.find((q) => q.id === id);
}
