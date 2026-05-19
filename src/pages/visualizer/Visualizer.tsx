import { Link, useParams } from 'react-router-dom';
import {
  CATEGORY_DISPLAY,
  SLUG_BY_DISPLAY,
  visualizerPath,
} from '../../data/visualizerCategory';
import { GradientCard } from '../../components/GradientCard';
import {
  Activity, ArrowLeft, Box, BoxSelect, Braces, Cloud, Code2, Component,
  Cpu, Database, GitFork, Globe, History, Layers, Layout, LayoutTemplate, Lock,
  Maximize2, MessageSquare, MousePointer2, Palette, Share2, ShieldCheck,
  Type, UnfoldVertical, Wifi, Zap,
} from 'lucide-react';

const visualizers = [
  {
    id: 'dom-tree',
    title: 'DOM Tree',
    description: 'Visualize how HTML is parsed into a tree of nodes.',
    icon: Layout,
    color: 'text-green-600',
    category: 'HTML'
  },
  {
    id: 'accessibility',
    title: 'A11y ARIA',
    description: 'How screen readers see your application structure via ARIA.',
    icon: Type,
    color: 'text-teal-600',
    category: 'HTML'
  },
  {
    id: 'box-model',
    title: 'Box Model',
    description: 'Visualize content, padding, border, and margin interactions.',
    icon: Box,
    color: 'text-blue-600',
    category: 'CSS'
  },
  {
    id: 'flexbox',
    title: 'Flexbox',
    description: 'Interactive playground for justifying and aligning flex items.',
    icon: BoxSelect,
    color: 'text-purple-600',
    category: 'CSS'
  },
  {
    id: 'css-grid',
    title: 'CSS Grid',
    description: 'Understand tracks, areas, and gaps in a 2D grid layout.',
    icon: LayoutTemplate,
    color: 'text-indigo-600',
    category: 'CSS'
  },
  {
    id: 'z-index',
    title: 'Z-Index Stack',
    description: 'Visualize layers and how stacking contexts overlap.',
    icon: Layers,
    color: 'text-rose-600',
    category: 'CSS'
  },
  {
    id: 'css-specificity',
    title: 'Specificity',
    description: 'Calculate and visualize which style wins the specificity war.',
    icon: Palette,
    color: 'text-pink-600',
    category: 'CSS'
  },
  {
    id: 'event-loop',
    title: 'Event Loop',
    description: 'Visualize the call stack, microtask queue, and task queue.',
    icon: Activity,
    color: 'text-indigo-500',
    category: 'JavaScript'
  },
  {
    id: 'promise-lifecycle',
    title: 'Promises',
    description: 'See how promises transition from pending to fulfilled.',
    icon: ShieldCheck,
    color: 'text-green-600',
    category: 'JavaScript'
  },
  {
    id: 'closures',
    title: 'Closures',
    description: 'Visualize how functions remember their lexical environment.',
    icon: Zap,
    color: 'text-amber-500',
    category: 'JavaScript'
  },
  {
    id: 'hoisting',
    title: 'Hoisting',
    description: 'See how variables move to the top of scope during compilation.',
    icon: Maximize2,
    color: 'text-amber-600',
    category: 'JavaScript'
  },
  {
    id: 'prototype-chain',
    title: 'Prototypes',
    description: 'Trace how objects inherit properties through linkage.',
    icon: Share2,
    color: 'text-pink-600',
    category: 'JavaScript'
  },
  {
    id: 'debounce-throttle',
    title: 'Rate Limits',
    description: 'Compare how these control function execution frequency.',
    icon: UnfoldVertical,
    color: 'text-cyan-600',
    category: 'JavaScript'
  },
  {
    id: 'event-delegation',
    title: 'Delegation',
    description: 'How event bubbling allows a single parent to manage children.',
    icon: MousePointer2,
    color: 'text-orange-600',
    category: 'JavaScript'
  },
  {
    id: 'prop-drilling',
    title: 'Prop Flow',
    description: 'Visualize data flow through React component trees.',
    icon: GitFork,
    color: 'text-purple-500',
    category: 'React'
  },
  {
    id: 'render-lifecycle',
    title: 'React Life',
    description: 'Understand triggers and commit phases in React.',
    icon: Code2,
    color: 'text-orange-500',
    category: 'React'
  },
  {
    id: 'virtual-dom',
    title: 'Virtual DOM',
    description: 'See how React updates only the necessary parts of the DOM.',
    icon: Cpu,
    color: 'text-cyan-600',
    category: 'React'
  },
  {
    id: 'react-hooks',
    title: 'Hooks View',
    description: 'Visualize mount, update, and unmount effects in React.',
    icon: Component,
    color: 'text-blue-600',
    category: 'React'
  },
  {
    id: 'redux-flow',
    title: 'Redux State',
    description: 'Action -> Reducer -> Store -> View cycle in action.',
    icon: History,
    color: 'text-purple-700',
    category: 'React'
  },
  {
    id: 'http-req-res',
    title: 'HTTP Cycle',
    description: 'Visualize the journey from client to server and back.',
    icon: Globe,
    color: 'text-emerald-500',
    category: 'Networking'
  },
  {
    id: 'websockets',
    title: 'WebSockets',
    description: 'Visualize full-duplex persistent connections.',
    icon: MessageSquare,
    color: 'text-cyan-500',
    category: 'Networking'
  },
  {
    id: 'local-storage',
    title: 'Storage API',
    description: 'Compare LocalStorage, SessionStorage, and Cookies.',
    icon: Database,
    color: 'text-amber-600',
    category: 'Web API'
  },
  {
    id: 'caching',
    title: 'Caching',
    description: 'See how ETag and Cache-Control headers optimize loads.',
    icon: Cloud,
    color: 'text-sky-500',
    category: 'Web API'
  },
  {
    id: 'jwt-auth',
    title: 'JWT Auth',
    description: 'Understand the structure of tokens and the login flow.',
    icon: Lock,
    color: 'text-violet-500',
    category: 'Security'
  },
  {
    id: 'cors',
    title: 'CORS Flow',
    description: 'Visualize preflight requests and cross-origin security.',
    icon: Wifi,
    color: 'text-lime-600',
    category: 'Security'
  },
  {
    id: 'vulnerabilities',
    title: 'Attacks',
    description: 'Visualize XSS and CSRF attacks and how to prevent them.',
    icon: ShieldCheck,
    color: 'text-red-700',
    category: 'Security'
  },
  {
    id: 'rendering-pipeline',
    title: 'Renderer',
    description: 'JS -> Style -> Layout -> Paint -> Composite cycle.',
    icon: Activity,
    color: 'text-red-600',
    category: 'Performance'
  },
  {
    id: 'performance',
    title: 'Profiling',
    description: 'Identify long tasks and rendering bottlenecks.',
    icon: Zap,
    color: 'text-rose-500',
    category: 'Performance'
  },
  {
    id: 'fiber',
    title: 'React Fiber',
    description: "React's interruptible reconciler — pausable units of work.",
    icon: Component,
    color: 'text-indigo-600',
    category: 'React',
  },
  {
    id: 'hydration',
    title: 'Hydration',
    description: 'SSR HTML + client JS attach to make the page interactive.',
    icon: Activity,
    color: 'text-violet-500',
    category: 'React',
  },
  {
    id: 'stale-closure',
    title: 'Stale Closures',
    description: 'Why useEffect sometimes reads old state values.',
    icon: History,
    color: 'text-amber-600',
    category: 'React',
  },
  {
    id: 'promise-apis',
    title: 'Promise APIs',
    description: 'all vs allSettled vs race vs any — same inputs, different outcomes.',
    icon: Braces,
    color: 'text-amber-500',
    category: 'JavaScript',
  },
  {
    id: 'intersection-observer',
    title: 'IntersectionObserver',
    description: 'Lazy-load content as it enters the viewport.',
    icon: Maximize2,
    color: 'text-emerald-600',
    category: 'Web API',
  },
  {
    id: 'web-workers',
    title: 'Web Workers',
    description: 'Move CPU-heavy work off the main thread.',
    icon: Cpu,
    color: 'text-rose-600',
    category: 'Performance',
  },
  {
    id: 'container-queries',
    title: 'Container Queries',
    description: "Components respond to their container's width, not the viewport.",
    icon: Box,
    color: 'text-blue-600',
    category: 'CSS',
  },
  {
    id: 'streaming-ssr',
    title: 'Streaming SSR',
    description: 'Server flushes HTML in chunks; user sees content faster.',
    icon: Cloud,
    color: 'text-cyan-600',
    category: 'Networking',
  }
];

const categoryMeta: Record<string, { icon: unknown, color: string, desc: string }> = {
  'HTML': { icon: Layout, color: 'text-green-500', desc: 'Structure & DOM' },
  'CSS': { icon: Box, color: 'text-blue-500', desc: 'Layout & Design' },
  'JavaScript': { icon: Braces, color: 'text-amber-500', desc: 'Engines & Flow' },
  'React': { icon: Code2, color: 'text-indigo-500', desc: 'State & VDOM' },
  'Networking': { icon: Globe, color: 'text-emerald-500', desc: 'HTTP & APIs' },
  'Web API': { icon: Database, color: 'text-amber-600', desc: 'Storage & Cache' },
  'Security': { icon: Lock, color: 'text-violet-500', desc: 'Auth & XSS' },
  'Performance': { icon: Zap, color: 'text-rose-500', desc: 'Rendering Engine' }
};

export function EventVisualizer() {
  const categories = Object.keys(categoryMeta);

  return (
    <div className="pt-2 px-1 max-w-7xl mx-auto">
      <header className="mb-4 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="hidden text-xs font-medium uppercase tracking-[0.16em] text-[hsl(var(--primary))] mb-2">
            Visualizer hub
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-[1.05]">
            See how it works.
          </h1>
          <p className="mt-3 text-[15px] text-[hsl(var(--muted-foreground))] leading-relaxed">
            Interactive visualizers for the concepts that come up most in
            interviews.
          </p>
        </div>
      </header>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {categories.map((category) => {
          const meta = categoryMeta[category];
          const itemCount = visualizers.filter(
            (v) => v.category === category,
          ).length;
          const slug = SLUG_BY_DISPLAY[category] ?? category.toLowerCase();
          return (
            <Link
              key={category}
              to={`/visualizer/${slug}`}
              className="group block text-left focus-ring rounded-2xl"
            >
              <GradientCard
                title={category}
                description={meta.desc}
                footerLabel={`${itemCount} ${itemCount === 1 ? "module" : "modules"}`}
              />
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function VisualizerCategory() {
  const { slug } = useParams<{ slug: string }>();
  const display = slug ? CATEGORY_DISPLAY[slug] : null;
  if (!slug || !display) return null;
  const catItems = visualizers.filter((v) => v.category === display);
  const Meta = categoryMeta[display];

  return (
    <div className="pb-24 pt-6 px-2 max-w-7xl mx-auto">
      <Link
        to="/visualizer"
        className="inline-flex items-center gap-2 text-sm text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))] transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        All categories
      </Link>

      <header className="mb-8">
        <p className="text-xs font-medium uppercase tracking-wider text-[hsl(var(--primary))] mb-2">
          {display} · {catItems.length} modules
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-[1.05]">
          {display} visualizers
        </h1>
        <p className="mt-1 text-[15px] text-[hsl(var(--muted-foreground))] leading-relaxed">
          {Meta?.desc}
        </p>
      </header>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {catItems.map((vis) => (
          <Link
            key={vis.id}
            to={visualizerPath(vis.id)}
            className="group block text-left focus-ring rounded-2xl"
          >
            <GradientCard
              title={vis.title}
              description={vis.description}
              footerLabel="Open"
            />
          </Link>
        ))}
      </div>
    </div>
  );
}
