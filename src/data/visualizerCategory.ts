export const VISUALIZER_CATEGORY: Record<string, string> = {
  'dom-tree': 'html',
  accessibility: 'html',

  'box-model': 'css',
  flexbox: 'css',
  'css-grid': 'css',
  'z-index': 'css',
  'css-specificity': 'css',
  'container-queries': 'css',

  'event-loop': 'javascript',
  'promise-lifecycle': 'javascript',
  closures: 'javascript',
  hoisting: 'javascript',
  'prototype-chain': 'javascript',
  'debounce-throttle': 'javascript',
  'event-delegation': 'javascript',
  'promise-apis': 'javascript',

  'prop-drilling': 'react',
  'render-lifecycle': 'react',
  'virtual-dom': 'react',
  'react-hooks': 'react',
  'redux-flow': 'react',
  fiber: 'react',
  hydration: 'react',
  'stale-closure': 'react',

  'http-req-res': 'networking',
  websockets: 'networking',
  'streaming-ssr': 'networking',

  'local-storage': 'web-api',
  caching: 'web-api',
  'intersection-observer': 'web-api',

  'jwt-auth': 'security',
  cors: 'security',
  vulnerabilities: 'security',

  'rendering-pipeline': 'performance',
  performance: 'performance',
  'web-workers': 'performance',
};

export function visualizerPath(id: string): string {
  const cat = VISUALIZER_CATEGORY[id];
  return cat ? `/visualizer/${cat}/${id}` : `/visualizer/${id}`;
}

export const CATEGORY_DISPLAY: Record<string, string> = {
  html: 'HTML',
  css: 'CSS',
  javascript: 'JavaScript',
  react: 'React',
  networking: 'Networking',
  'web-api': 'Web API',
  security: 'Security',
  performance: 'Performance',
};

export const SLUG_BY_DISPLAY: Record<string, string> = Object.fromEntries(
  Object.entries(CATEGORY_DISPLAY).map(([slug, name]) => [name, slug]),
);

export const CATEGORY_SLUGS = Object.keys(CATEGORY_DISPLAY);
