import { Fragment } from 'react';
import { ChevronRight, Home } from 'lucide-react';
import { Link } from 'react-router-dom';

interface BreadcrumbItem {
  label: string;
  path?: string;
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="mb-6 flex items-center gap-1.5 text-[12px] text-subtle-foreground"
    >
      <Link
        to="/topics"
        aria-label="All topics"
        className="flex items-center rounded transition-colors hover:text-foreground focus-ring"
      >
        <Home className="h-3.5 w-3.5" />
      </Link>
      {items.map((item, i) => (
        <Fragment key={i}>
          <ChevronRight className="h-3 w-3 shrink-0 opacity-50" />
          {item.path ? (
            <Link
              to={item.path}
              className="max-w-[200px] truncate transition-colors hover:text-foreground focus-ring rounded"
            >
              {item.label}
            </Link>
          ) : (
            <span className="max-w-[320px] truncate text-muted-foreground">
              {item.label}
            </span>
          )}
        </Fragment>
      ))}
    </nav>
  );
}
