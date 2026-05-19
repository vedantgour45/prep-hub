export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type PlaygroundLanguage =
  | 'javascript'
  | 'typescript'
  | 'react'
  | 'html'
  | 'css'
  | 'none';

export interface FollowUp {
  question: string;
  answer: string;
}

export interface PlaygroundFiles {
  language: PlaygroundLanguage;
  files: Record<string, string>;
  entry?: string;
}

export interface Question {
  id: string;
  topicId: string;
  title: string;
  difficulty: Difficulty;
  frequency: number;
  timeToComplete: number;
  tags?: string[];
  answer: string;
  codeSnippet?: string;
  playground?: PlaygroundFiles;
  realWorldUsage?: string;
  commonMistakes?: string[];
  followUps?: FollowUp[];
  relatedVisualizer?: string;
}

export interface Topic {
  id: string;
  title: string;
  icon: string;
  description: string;
  color: string;
  accent: string;
  defaultPlayground: PlaygroundLanguage;
  questions: Question[];
}

export interface TopicSummary {
  id: string;
  title: string;
  icon: string;
  description: string;
  color: string;
  accent: string;
  count: number;
  lastUpdated?: string;
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  difficulty: Difficulty;
  starterCode: string;
  solution: string;
  explanation: string;
}
