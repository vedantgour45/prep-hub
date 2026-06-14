import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import {
  CATEGORY_DISPLAY,
  SLUG_BY_DISPLAY,
  visualizerPath,
} from '../../data/visualizerCategory';
import { categoryMeta, visualizers } from '../../data/visualizers';
import { TopicCard } from '../../components/TopicCard';

export function EventVisualizer() {
  const categories = Object.keys(categoryMeta);

  return (
    <div className="mx-auto max-w-7xl px-1 pt-2">
      <header className="mb-5">
        <h1 className="text-2xl font-bold leading-[1.05] tracking-tight sm:text-3xl">
          See how it works.
        </h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
          Interactive visualizers for the concepts that come up most in
          interviews.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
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
              className="group block rounded-lg text-left focus-ring"
            >
              <TopicCard
                icon={meta.icon}
                title={category}
                description={meta.desc}
                meta={`${itemCount} ${itemCount === 1 ? 'module' : 'modules'}`}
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
  const meta = categoryMeta[display];

  return (
    <div className="mx-auto max-w-7xl px-2 pb-24 pt-6">
      <Link
        to="/visualizer"
        className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground focus-ring rounded"
      >
        <ArrowLeft className="h-4 w-4" />
        All categories
      </Link>

      <header className="mb-8">
        <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-primary">
          {display} · {catItems.length} modules
        </p>
        <h1 className="text-2xl font-bold leading-[1.05] tracking-tight sm:text-3xl">
          {display} visualizers
        </h1>
        <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">
          {meta?.desc}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        {catItems.map((vis) => (
          <Link
            key={vis.id}
            to={visualizerPath(vis.id)}
            className="group block rounded-lg text-left focus-ring"
          >
            <TopicCard
              icon={vis.icon}
              title={vis.title}
              description={vis.description}
              meta="open →"
            />
          </Link>
        ))}
      </div>
    </div>
  );
}
