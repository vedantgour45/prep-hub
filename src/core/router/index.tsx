import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Routes, Route, useParams } from 'react-router-dom';
import { RootLayout } from '../../components/layouts/RootLayout';
import { Topics } from '../../pages/topic/Topics';
import { TopicPage } from '../../pages/topic/TopicPage';
import {
  CATEGORY_DISPLAY,
  VISUALIZER_CATEGORY,
} from '../../data/visualizerCategory';

const QuestionPage = lazy(() =>
  import('../../pages/question/QuestionPage').then((m) => ({ default: m.QuestionPage })),
);

const EventVisualizer = lazy(() =>
  import('../../pages/visualizer/Visualizer').then((m) => ({ default: m.EventVisualizer })),
);
const VisualizerCategoryPage = lazy(() =>
  import('../../pages/visualizer/Visualizer').then((m) => ({ default: m.VisualizerCategory })),
);
const EventLoopVisualizer = lazy(() =>
  import('../../pages/visualizer/EventLoopVisualizer').then((m) => ({ default: m.EventLoopVisualizer })),
);
const PromiseVisualizer = lazy(() =>
  import('../../pages/visualizer/PromiseVisualizer').then((m) => ({ default: m.PromiseVisualizer })),
);
const PropDrillingVisualizer = lazy(() =>
  import('../../pages/visualizer/PropDrillingVisualizer').then((m) => ({ default: m.PropDrillingVisualizer })),
);
const ReactLifecycleVisualizer = lazy(() =>
  import('../../pages/visualizer/ReactLifecycleVisualizer').then((m) => ({ default: m.ReactLifecycleVisualizer })),
);
const ClosureVisualizer = lazy(() =>
  import('../../pages/visualizer/ClosureVisualizer').then((m) => ({ default: m.ClosureVisualizer })),
);
const DebounceThrottleVisualizer = lazy(() =>
  import('../../pages/visualizer/DebounceThrottleVisualizer').then((m) => ({ default: m.DebounceThrottleVisualizer })),
);
const BoxModelVisualizer = lazy(() =>
  import('../../pages/visualizer/BoxModelVisualizer').then((m) => ({ default: m.BoxModelVisualizer })),
);
const HoistingVisualizer = lazy(() =>
  import('../../pages/visualizer/HoistingVisualizer').then((m) => ({ default: m.HoistingVisualizer })),
);
const FlexboxVisualizer = lazy(() =>
  import('../../pages/visualizer/FlexboxVisualizer').then((m) => ({ default: m.FlexboxVisualizer })),
);
const HttpCycleVisualizer = lazy(() =>
  import('../../pages/visualizer/HttpCycleVisualizer').then((m) => ({ default: m.HttpCycleVisualizer })),
);
const BrowserStorageVisualizer = lazy(() =>
  import('../../pages/visualizer/BrowserStorageVisualizer').then((m) => ({ default: m.BrowserStorageVisualizer })),
);
const DOMTreeVisualizer = lazy(() =>
  import('../../pages/visualizer/DOMTreeVisualizer').then((m) => ({ default: m.DOMTreeVisualizer })),
);
const CSSGridVisualizer = lazy(() =>
  import('../../pages/visualizer/CSSGridVisualizer').then((m) => ({ default: m.CSSGridVisualizer })),
);
const ReactHooksVisualizer = lazy(() =>
  import('../../pages/visualizer/ReactHooksVisualizer').then((m) => ({ default: m.ReactHooksVisualizer })),
);
const CORSVisualizer = lazy(() =>
  import('../../pages/visualizer/CORSVisualizer').then((m) => ({ default: m.CORSVisualizer })),
);
const PrototypeChainVisualizer = lazy(() =>
  import('../../pages/visualizer/PrototypeChainVisualizer').then((m) => ({ default: m.PrototypeChainVisualizer })),
);
const RenderingPipelineVisualizer = lazy(() =>
  import('../../pages/visualizer/RenderingPipelineVisualizer').then((m) => ({ default: m.RenderingPipelineVisualizer })),
);
const ZIndexVisualizer = lazy(() =>
  import('../../pages/visualizer/ZIndexVisualizer').then((m) => ({ default: m.ZIndexVisualizer })),
);
const JWTAuthVisualizer = lazy(() =>
  import('../../pages/visualizer/JWTAuthVisualizer').then((m) => ({ default: m.JWTAuthVisualizer })),
);
const ReduxFlowVisualizer = lazy(() =>
  import('../../pages/visualizer/ReduxFlowVisualizer').then((m) => ({ default: m.ReduxFlowVisualizer })),
);
const VirtualDOMVisualizer = lazy(() =>
  import('../../pages/visualizer/VirtualDOMVisualizer').then((m) => ({ default: m.VirtualDOMVisualizer })),
);
const CSSSpecificityVisualizer = lazy(() =>
  import('../../pages/visualizer/CSSSpecificityVisualizer').then((m) => ({ default: m.CSSSpecificityVisualizer })),
);
const EventDelegationVisualizer = lazy(() =>
  import('../../pages/visualizer/EventDelegationVisualizer').then((m) => ({ default: m.EventDelegationVisualizer })),
);
const WebSocketVisualizer = lazy(() =>
  import('../../pages/visualizer/WebSocketVisualizer').then((m) => ({ default: m.WebSocketVisualizer })),
);
const AccessibilityVisualizer = lazy(() =>
  import('../../pages/visualizer/AccessibilityVisualizer').then((m) => ({ default: m.AccessibilityVisualizer })),
);
const CachingVisualizer = lazy(() =>
  import('../../pages/visualizer/CachingVisualizer').then((m) => ({ default: m.CachingVisualizer })),
);
const SecurityVulnerabilityVisualizer = lazy(() =>
  import('../../pages/visualizer/SecurityVulnerabilityVisualizer').then((m) => ({ default: m.SecurityVulnerabilityVisualizer })),
);
const MainThreadVisualizer = lazy(() =>
  import('../../pages/visualizer/MainThreadVisualizer').then((m) => ({ default: m.MainThreadVisualizer })),
);
const FiberVisualizer = lazy(() =>
  import('../../pages/visualizer/FiberVisualizer').then((m) => ({ default: m.FiberVisualizer })),
);
const HydrationVisualizer = lazy(() =>
  import('../../pages/visualizer/HydrationVisualizer').then((m) => ({ default: m.HydrationVisualizer })),
);
const StaleClosureVisualizer = lazy(() =>
  import('../../pages/visualizer/StaleClosureVisualizer').then((m) => ({ default: m.StaleClosureVisualizer })),
);
const IntersectionObserverVisualizer = lazy(() =>
  import('../../pages/visualizer/IntersectionObserverVisualizer').then((m) => ({ default: m.IntersectionObserverVisualizer })),
);
const WebWorkerVisualizer = lazy(() =>
  import('../../pages/visualizer/WebWorkerVisualizer').then((m) => ({ default: m.WebWorkerVisualizer })),
);
const ContainerQueriesVisualizer = lazy(() =>
  import('../../pages/visualizer/ContainerQueriesVisualizer').then((m) => ({ default: m.ContainerQueriesVisualizer })),
);
const PromiseApiVisualizer = lazy(() =>
  import('../../pages/visualizer/PromiseApiVisualizer').then((m) => ({ default: m.PromiseApiVisualizer })),
);
const StreamingSSRVisualizer = lazy(() =>
  import('../../pages/visualizer/StreamingSSRVisualizer').then((m) => ({ default: m.StreamingSSRVisualizer })),
);

function Fallback() {
  return (
    <div className="pt-20 text-center text-sm text-[hsl(var(--subtle-foreground))]">
      Loading…
    </div>
  );
}

// Single segment after /visualizer is either a category page or a legacy id
// redirect. Legacy ids redirect to their categorised path so old bookmarks work.
function VisualizerSegment() {
  const { slug } = useParams<{ slug: string }>();
  if (!slug) return <Navigate to="/visualizer" replace />;
  if (CATEGORY_DISPLAY[slug]) {
    return <VisualizerCategoryPage />;
  }
  const cat = VISUALIZER_CATEGORY[slug];
  return <Navigate to={cat ? `/visualizer/${cat}/${slug}` : '/visualizer'} replace />;
}

export function Router() {
  return (
    <BrowserRouter>
      <RootLayout>
        <Suspense fallback={<Fallback />}>
          <Routes>
            <Route path="/" element={<Navigate to="/topics" replace />} />
            <Route path="/topics" element={<Topics />} />
            <Route path="/topic/:topicId" element={<TopicPage />} />
            <Route path="/question/:questionId" element={<QuestionPage />} />

            <Route path="/visualizer" element={<EventVisualizer />} />

            <Route path="/visualizer/html/dom-tree" element={<DOMTreeVisualizer />} />
            <Route path="/visualizer/html/accessibility" element={<AccessibilityVisualizer />} />

            <Route path="/visualizer/css/box-model" element={<BoxModelVisualizer />} />
            <Route path="/visualizer/css/flexbox" element={<FlexboxVisualizer />} />
            <Route path="/visualizer/css/css-grid" element={<CSSGridVisualizer />} />
            <Route path="/visualizer/css/z-index" element={<ZIndexVisualizer />} />
            <Route path="/visualizer/css/css-specificity" element={<CSSSpecificityVisualizer />} />
            <Route path="/visualizer/css/container-queries" element={<ContainerQueriesVisualizer />} />

            <Route path="/visualizer/javascript/event-loop" element={<EventLoopVisualizer />} />
            <Route path="/visualizer/javascript/promise-lifecycle" element={<PromiseVisualizer />} />
            <Route path="/visualizer/javascript/closures" element={<ClosureVisualizer />} />
            <Route path="/visualizer/javascript/hoisting" element={<HoistingVisualizer />} />
            <Route path="/visualizer/javascript/prototype-chain" element={<PrototypeChainVisualizer />} />
            <Route path="/visualizer/javascript/debounce-throttle" element={<DebounceThrottleVisualizer />} />
            <Route path="/visualizer/javascript/event-delegation" element={<EventDelegationVisualizer />} />
            <Route path="/visualizer/javascript/promise-apis" element={<PromiseApiVisualizer />} />

            <Route path="/visualizer/react/prop-drilling" element={<PropDrillingVisualizer />} />
            <Route path="/visualizer/react/render-lifecycle" element={<ReactLifecycleVisualizer />} />
            <Route path="/visualizer/react/virtual-dom" element={<VirtualDOMVisualizer />} />
            <Route path="/visualizer/react/react-hooks" element={<ReactHooksVisualizer />} />
            <Route path="/visualizer/react/redux-flow" element={<ReduxFlowVisualizer />} />
            <Route path="/visualizer/react/fiber" element={<FiberVisualizer />} />
            <Route path="/visualizer/react/hydration" element={<HydrationVisualizer />} />
            <Route path="/visualizer/react/stale-closure" element={<StaleClosureVisualizer />} />

            <Route path="/visualizer/networking/http-req-res" element={<HttpCycleVisualizer />} />
            <Route path="/visualizer/networking/websockets" element={<WebSocketVisualizer />} />
            <Route path="/visualizer/networking/streaming-ssr" element={<StreamingSSRVisualizer />} />

            <Route path="/visualizer/web-api/local-storage" element={<BrowserStorageVisualizer />} />
            <Route path="/visualizer/web-api/caching" element={<CachingVisualizer />} />
            <Route path="/visualizer/web-api/intersection-observer" element={<IntersectionObserverVisualizer />} />

            <Route path="/visualizer/security/jwt-auth" element={<JWTAuthVisualizer />} />
            <Route path="/visualizer/security/cors" element={<CORSVisualizer />} />
            <Route path="/visualizer/security/vulnerabilities" element={<SecurityVulnerabilityVisualizer />} />

            <Route path="/visualizer/performance/rendering-pipeline" element={<RenderingPipelineVisualizer />} />
            <Route path="/visualizer/performance/performance" element={<MainThreadVisualizer />} />
            <Route path="/visualizer/performance/web-workers" element={<WebWorkerVisualizer />} />

            <Route path="/visualizer/:slug" element={<VisualizerSegment />} />
          </Routes>
        </Suspense>
      </RootLayout>
    </BrowserRouter>
  );
}
