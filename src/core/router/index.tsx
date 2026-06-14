import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Routes, Route, useParams } from 'react-router-dom';
import { RootLayout } from '../../components/layouts/RootLayout';
import { Topics } from '../../pages/topic/Topics';
import { TopicPage } from '../../pages/topic/TopicPage';
import {
  CATEGORY_DISPLAY,
  VISUALIZER_CATEGORY,
} from '../../data/visualizerCategory';

import { LandingPage } from '../../pages/landing/LandingPage';

const QuestionPage = lazy(() =>
  import('../../pages/question/QuestionPage').then((m) => ({ default: m.QuestionPage })),
);

const InterviewSetup = lazy(() =>
  import('../../pages/interview/InterviewSetup').then((m) => ({ default: m.InterviewSetup })),
);
const InterviewSession = lazy(() =>
  import('../../pages/interview/InterviewSession').then((m) => ({ default: m.InterviewSession })),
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
const ScriptLoadingVisualizer = lazy(() =>
  import('../../pages/visualizer/ScriptLoadingVisualizer').then((m) => ({ default: m.ScriptLoadingVisualizer })),
);
const PositioningVisualizer = lazy(() =>
  import('../../pages/visualizer/PositioningVisualizer').then((m) => ({ default: m.PositioningVisualizer })),
);
const ThisBindingVisualizer = lazy(() =>
  import('../../pages/visualizer/ThisBindingVisualizer').then((m) => ({ default: m.ThisBindingVisualizer })),
);
const TypeNarrowingVisualizer = lazy(() =>
  import('../../pages/visualizer/TypeNarrowingVisualizer').then((m) => ({ default: m.TypeNarrowingVisualizer })),
);
const GenericsVisualizer = lazy(() =>
  import('../../pages/visualizer/GenericsVisualizer').then((m) => ({ default: m.GenericsVisualizer })),
);
const KeysReconciliationVisualizer = lazy(() =>
  import('../../pages/visualizer/KeysReconciliationVisualizer').then((m) => ({ default: m.KeysReconciliationVisualizer })),
);
const MemoizationVisualizer = lazy(() =>
  import('../../pages/visualizer/MemoizationVisualizer').then((m) => ({ default: m.MemoizationVisualizer })),
);
const SuspenseBoundariesVisualizer = lazy(() =>
  import('../../pages/visualizer/SuspenseBoundariesVisualizer').then((m) => ({ default: m.SuspenseBoundariesVisualizer })),
);
const TransitionsVisualizer = lazy(() =>
  import('../../pages/visualizer/TransitionsVisualizer').then((m) => ({ default: m.TransitionsVisualizer })),
);
const ControlledUncontrolledVisualizer = lazy(() =>
  import('../../pages/visualizer/ControlledUncontrolledVisualizer').then((m) => ({ default: m.ControlledUncontrolledVisualizer })),
);
const MiddlewarePipelineVisualizer = lazy(() =>
  import('../../pages/visualizer/MiddlewarePipelineVisualizer').then((m) => ({ default: m.MiddlewarePipelineVisualizer })),
);
const RenderingStrategiesVisualizer = lazy(() =>
  import('../../pages/visualizer/RenderingStrategiesVisualizer').then((m) => ({ default: m.RenderingStrategiesVisualizer })),
);
const ISRRevalidationVisualizer = lazy(() =>
  import('../../pages/visualizer/ISRRevalidationVisualizer').then((m) => ({ default: m.ISRRevalidationVisualizer })),
);
const AppRouterLayoutsVisualizer = lazy(() =>
  import('../../pages/visualizer/AppRouterLayoutsVisualizer').then((m) => ({ default: m.AppRouterLayoutsVisualizer })),
);
const QueryLifecycleVisualizer = lazy(() =>
  import('../../pages/visualizer/QueryLifecycleVisualizer').then((m) => ({ default: m.QueryLifecycleVisualizer })),
);
const UrlToPixelsVisualizer = lazy(() =>
  import('../../pages/visualizer/UrlToPixelsVisualizer').then((m) => ({ default: m.UrlToPixelsVisualizer })),
);
const WebVitalsVisualizer = lazy(() =>
  import('../../pages/visualizer/WebVitalsVisualizer').then((m) => ({ default: m.WebVitalsVisualizer })),
);
const AsyncAwaitVisualizer = lazy(() =>
  import('../../pages/visualizer/AsyncAwaitVisualizer').then((m) => ({ default: m.AsyncAwaitVisualizer })),
);
const ReferencesCopiesVisualizer = lazy(() =>
  import('../../pages/visualizer/ReferencesCopiesVisualizer').then((m) => ({ default: m.ReferencesCopiesVisualizer })),
);
const TypeCoercionVisualizer = lazy(() =>
  import('../../pages/visualizer/TypeCoercionVisualizer').then((m) => ({ default: m.TypeCoercionVisualizer })),
);
const StateBatchingVisualizer = lazy(() =>
  import('../../pages/visualizer/StateBatchingVisualizer').then((m) => ({ default: m.StateBatchingVisualizer })),
);
const EffectTimingVisualizer = lazy(() =>
  import('../../pages/visualizer/EffectTimingVisualizer').then((m) => ({ default: m.EffectTimingVisualizer })),
);
const ContextRerendersVisualizer = lazy(() =>
  import('../../pages/visualizer/ContextRerendersVisualizer').then((m) => ({ default: m.ContextRerendersVisualizer })),
);
const StructuralTypingVisualizer = lazy(() =>
  import('../../pages/visualizer/StructuralTypingVisualizer').then((m) => ({ default: m.StructuralTypingVisualizer })),
);
const UtilityTypesVisualizer = lazy(() =>
  import('../../pages/visualizer/UtilityTypesVisualizer').then((m) => ({ default: m.UtilityTypesVisualizer })),
);
const DiscriminatedUnionsVisualizer = lazy(() =>
  import('../../pages/visualizer/DiscriminatedUnionsVisualizer').then((m) => ({ default: m.DiscriminatedUnionsVisualizer })),
);
const AnyUnknownNeverVisualizer = lazy(() =>
  import('../../pages/visualizer/AnyUnknownNeverVisualizer').then((m) => ({ default: m.AnyUnknownNeverVisualizer })),
);
const MappedConditionalTypesVisualizer = lazy(() =>
  import('../../pages/visualizer/MappedConditionalTypesVisualizer').then((m) => ({ default: m.MappedConditionalTypesVisualizer })),
);
const QueryDedupVisualizer = lazy(() =>
  import('../../pages/visualizer/QueryDedupVisualizer').then((m) => ({ default: m.QueryDedupVisualizer })),
);
const FocusRefetchVisualizer = lazy(() =>
  import('../../pages/visualizer/FocusRefetchVisualizer').then((m) => ({ default: m.FocusRefetchVisualizer })),
);
const OptimisticUpdatesVisualizer = lazy(() =>
  import('../../pages/visualizer/OptimisticUpdatesVisualizer').then((m) => ({ default: m.OptimisticUpdatesVisualizer })),
);
const QueryInvalidationVisualizer = lazy(() =>
  import('../../pages/visualizer/QueryInvalidationVisualizer').then((m) => ({ default: m.QueryInvalidationVisualizer })),
);
const InfiniteQueriesVisualizer = lazy(() =>
  import('../../pages/visualizer/InfiniteQueriesVisualizer').then((m) => ({ default: m.InfiniteQueriesVisualizer })),
);
const AsyncThunksVisualizer = lazy(() =>
  import('../../pages/visualizer/AsyncThunksVisualizer').then((m) => ({ default: m.AsyncThunksVisualizer })),
);
const ImmutabilityVisualizer = lazy(() =>
  import('../../pages/visualizer/ImmutabilityVisualizer').then((m) => ({ default: m.ImmutabilityVisualizer })),
);
const MemoizedSelectorsVisualizer = lazy(() =>
  import('../../pages/visualizer/MemoizedSelectorsVisualizer').then((m) => ({ default: m.MemoizedSelectorsVisualizer })),
);
const ServerComponentsVisualizer = lazy(() =>
  import('../../pages/visualizer/ServerComponentsVisualizer').then((m) => ({ default: m.ServerComponentsVisualizer })),
);
const UseClientBoundaryVisualizer = lazy(() =>
  import('../../pages/visualizer/UseClientBoundaryVisualizer').then((m) => ({ default: m.UseClientBoundaryVisualizer })),
);
const ServerActionsVisualizer = lazy(() =>
  import('../../pages/visualizer/ServerActionsVisualizer').then((m) => ({ default: m.ServerActionsVisualizer })),
);
const NextMiddlewareVisualizer = lazy(() =>
  import('../../pages/visualizer/NextMiddlewareVisualizer').then((m) => ({ default: m.NextMiddlewareVisualizer })),
);
const ESModulesVisualizer = lazy(() =>
  import('../../pages/visualizer/ESModulesVisualizer').then((m) => ({ default: m.ESModulesVisualizer })),
);
const GarbageCollectionVisualizer = lazy(() =>
  import('../../pages/visualizer/GarbageCollectionVisualizer').then((m) => ({ default: m.GarbageCollectionVisualizer })),
);
const GeneratorsVisualizer = lazy(() =>
  import('../../pages/visualizer/GeneratorsVisualizer').then((m) => ({ default: m.GeneratorsVisualizer })),
);
const ArrayMethodsVisualizer = lazy(() =>
  import('../../pages/visualizer/ArrayMethodsVisualizer').then((m) => ({ default: m.ArrayMethodsVisualizer })),
);
const VirtualizedListVisualizer = lazy(() =>
  import('../../pages/visualizer/VirtualizedListVisualizer').then((m) => ({ default: m.VirtualizedListVisualizer })),
);
const LayoutThrashingVisualizer = lazy(() =>
  import('../../pages/visualizer/LayoutThrashingVisualizer').then((m) => ({ default: m.LayoutThrashingVisualizer })),
);
const CodeSplittingVisualizer = lazy(() =>
  import('../../pages/visualizer/CodeSplittingVisualizer').then((m) => ({ default: m.CodeSplittingVisualizer })),
);
const ServiceWorkerCachingVisualizer = lazy(() =>
  import('../../pages/visualizer/ServiceWorkerCachingVisualizer').then((m) => ({ default: m.ServiceWorkerCachingVisualizer })),
);
const AbortControllerVisualizer = lazy(() =>
  import('../../pages/visualizer/AbortControllerVisualizer').then((m) => ({ default: m.AbortControllerVisualizer })),
);
const RealtimeStrategiesVisualizer = lazy(() =>
  import('../../pages/visualizer/RealtimeStrategiesVisualizer').then((m) => ({ default: m.RealtimeStrategiesVisualizer })),
);
const HttpVersionsVisualizer = lazy(() =>
  import('../../pages/visualizer/HttpVersionsVisualizer').then((m) => ({ default: m.HttpVersionsVisualizer })),
);
const OAuthPKCEVisualizer = lazy(() =>
  import('../../pages/visualizer/OAuthPKCEVisualizer').then((m) => ({ default: m.OAuthPKCEVisualizer })),
);
const CookieAttributesVisualizer = lazy(() =>
  import('../../pages/visualizer/CookieAttributesVisualizer').then((m) => ({ default: m.CookieAttributesVisualizer })),
);
const AutocompleteDesignVisualizer = lazy(() =>
  import('../../pages/visualizer/AutocompleteDesignVisualizer').then((m) => ({ default: m.AutocompleteDesignVisualizer })),
);
const InfiniteFeedVisualizer = lazy(() =>
  import('../../pages/visualizer/InfiniteFeedVisualizer').then((m) => ({ default: m.InfiniteFeedVisualizer })),
);
const RetryBackoffVisualizer = lazy(() =>
  import('../../pages/visualizer/RetryBackoffVisualizer').then((m) => ({ default: m.RetryBackoffVisualizer })),
);
const StateDecisionVisualizer = lazy(() =>
  import('../../pages/visualizer/StateDecisionVisualizer').then((m) => ({ default: m.StateDecisionVisualizer })),
);
const CSSCascadeVisualizer = lazy(() =>
  import('../../pages/visualizer/CSSCascadeVisualizer').then((m) => ({ default: m.CSSCascadeVisualizer })),
);
const MarginCollapseVisualizer = lazy(() =>
  import('../../pages/visualizer/MarginCollapseVisualizer').then((m) => ({ default: m.MarginCollapseVisualizer })),
);
const CSSUnitsVisualizer = lazy(() =>
  import('../../pages/visualizer/CSSUnitsVisualizer').then((m) => ({ default: m.CSSUnitsVisualizer })),
);
const CSSAnimationsVisualizer = lazy(() =>
  import('../../pages/visualizer/CSSAnimationsVisualizer').then((m) => ({ default: m.CSSAnimationsVisualizer })),
);
const SelectorPlaygroundVisualizer = lazy(() =>
  import('../../pages/visualizer/SelectorPlaygroundVisualizer').then((m) => ({ default: m.SelectorPlaygroundVisualizer })),
);
const CriticalRenderingPathVisualizer = lazy(() =>
  import('../../pages/visualizer/CriticalRenderingPathVisualizer').then((m) => ({ default: m.CriticalRenderingPathVisualizer })),
);
const ResponsiveImagesVisualizer = lazy(() =>
  import('../../pages/visualizer/ResponsiveImagesVisualizer').then((m) => ({ default: m.ResponsiveImagesVisualizer })),
);
const ResourceHintsVisualizer = lazy(() =>
  import('../../pages/visualizer/ResourceHintsVisualizer').then((m) => ({ default: m.ResourceHintsVisualizer })),
);
const ShadowDOMVisualizer = lazy(() =>
  import('../../pages/visualizer/ShadowDOMVisualizer').then((m) => ({ default: m.ShadowDOMVisualizer })),
);
const FormValidationVisualizer = lazy(() =>
  import('../../pages/visualizer/FormValidationVisualizer').then((m) => ({ default: m.FormValidationVisualizer })),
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
            <Route path="/" element={<LandingPage />} />
            <Route path="/topics" element={<Topics />} />
            <Route path="/topic/:topicId" element={<TopicPage />} />
            <Route path="/question/:questionId" element={<QuestionPage />} />

            <Route path="/interview" element={<InterviewSetup />} />
            <Route path="/interview/session" element={<InterviewSession />} />

            <Route path="/visualizer" element={<EventVisualizer />} />

            <Route path="/visualizer/html/dom-tree" element={<DOMTreeVisualizer />} />
            <Route path="/visualizer/html/accessibility" element={<AccessibilityVisualizer />} />
            <Route path="/visualizer/html/script-loading" element={<ScriptLoadingVisualizer />} />
            <Route path="/visualizer/html/critical-rendering-path" element={<CriticalRenderingPathVisualizer />} />
            <Route path="/visualizer/html/responsive-images" element={<ResponsiveImagesVisualizer />} />
            <Route path="/visualizer/html/resource-hints" element={<ResourceHintsVisualizer />} />
            <Route path="/visualizer/html/shadow-dom" element={<ShadowDOMVisualizer />} />
            <Route path="/visualizer/html/form-validation" element={<FormValidationVisualizer />} />

            <Route path="/visualizer/css/box-model" element={<BoxModelVisualizer />} />
            <Route path="/visualizer/css/flexbox" element={<FlexboxVisualizer />} />
            <Route path="/visualizer/css/css-grid" element={<CSSGridVisualizer />} />
            <Route path="/visualizer/css/z-index" element={<ZIndexVisualizer />} />
            <Route path="/visualizer/css/css-specificity" element={<CSSSpecificityVisualizer />} />
            <Route path="/visualizer/css/container-queries" element={<ContainerQueriesVisualizer />} />
            <Route path="/visualizer/css/positioning" element={<PositioningVisualizer />} />
            <Route path="/visualizer/css/css-cascade" element={<CSSCascadeVisualizer />} />
            <Route path="/visualizer/css/margin-collapse" element={<MarginCollapseVisualizer />} />
            <Route path="/visualizer/css/css-units" element={<CSSUnitsVisualizer />} />
            <Route path="/visualizer/css/css-animations" element={<CSSAnimationsVisualizer />} />
            <Route path="/visualizer/css/selector-playground" element={<SelectorPlaygroundVisualizer />} />

            <Route path="/visualizer/javascript/event-loop" element={<EventLoopVisualizer />} />
            <Route path="/visualizer/javascript/promise-lifecycle" element={<PromiseVisualizer />} />
            <Route path="/visualizer/javascript/closures" element={<ClosureVisualizer />} />
            <Route path="/visualizer/javascript/hoisting" element={<HoistingVisualizer />} />
            <Route path="/visualizer/javascript/prototype-chain" element={<PrototypeChainVisualizer />} />
            <Route path="/visualizer/javascript/debounce-throttle" element={<DebounceThrottleVisualizer />} />
            <Route path="/visualizer/javascript/event-delegation" element={<EventDelegationVisualizer />} />
            <Route path="/visualizer/javascript/promise-apis" element={<PromiseApiVisualizer />} />
            <Route path="/visualizer/javascript/this-binding" element={<ThisBindingVisualizer />} />
            <Route path="/visualizer/javascript/async-await" element={<AsyncAwaitVisualizer />} />
            <Route path="/visualizer/javascript/references-copies" element={<ReferencesCopiesVisualizer />} />
            <Route path="/visualizer/javascript/type-coercion" element={<TypeCoercionVisualizer />} />
            <Route path="/visualizer/javascript/es-modules" element={<ESModulesVisualizer />} />
            <Route path="/visualizer/javascript/garbage-collection" element={<GarbageCollectionVisualizer />} />
            <Route path="/visualizer/javascript/generators" element={<GeneratorsVisualizer />} />
            <Route path="/visualizer/javascript/array-methods" element={<ArrayMethodsVisualizer />} />

            <Route path="/visualizer/typescript/type-narrowing" element={<TypeNarrowingVisualizer />} />
            <Route path="/visualizer/typescript/generics" element={<GenericsVisualizer />} />
            <Route path="/visualizer/typescript/structural-typing" element={<StructuralTypingVisualizer />} />
            <Route path="/visualizer/typescript/utility-types" element={<UtilityTypesVisualizer />} />
            <Route path="/visualizer/typescript/discriminated-unions" element={<DiscriminatedUnionsVisualizer />} />
            <Route path="/visualizer/typescript/any-unknown-never" element={<AnyUnknownNeverVisualizer />} />
            <Route path="/visualizer/typescript/mapped-conditional-types" element={<MappedConditionalTypesVisualizer />} />

            <Route path="/visualizer/react/prop-drilling" element={<PropDrillingVisualizer />} />
            <Route path="/visualizer/react/render-lifecycle" element={<ReactLifecycleVisualizer />} />
            <Route path="/visualizer/react/virtual-dom" element={<VirtualDOMVisualizer />} />
            <Route path="/visualizer/react/react-hooks" element={<ReactHooksVisualizer />} />
            <Route path="/visualizer/react/fiber" element={<FiberVisualizer />} />
            <Route path="/visualizer/react/hydration" element={<HydrationVisualizer />} />
            <Route path="/visualizer/react/stale-closure" element={<StaleClosureVisualizer />} />
            <Route path="/visualizer/react/keys-reconciliation" element={<KeysReconciliationVisualizer />} />
            <Route path="/visualizer/react/memoization" element={<MemoizationVisualizer />} />
            <Route path="/visualizer/react/suspense-boundaries" element={<SuspenseBoundariesVisualizer />} />
            <Route path="/visualizer/react/transitions" element={<TransitionsVisualizer />} />
            <Route path="/visualizer/react/controlled-uncontrolled" element={<ControlledUncontrolledVisualizer />} />
            <Route path="/visualizer/react/state-batching" element={<StateBatchingVisualizer />} />
            <Route path="/visualizer/react/effect-timing" element={<EffectTimingVisualizer />} />
            <Route path="/visualizer/react/context-rerenders" element={<ContextRerendersVisualizer />} />
            <Route path="/visualizer/react/server-components" element={<ServerComponentsVisualizer />} />

            {/* redux-flow moved from /react to /redux - keep old bookmarks working */}
            <Route path="/visualizer/react/redux-flow" element={<Navigate to="/visualizer/redux/redux-flow" replace />} />
            <Route path="/visualizer/redux/redux-flow" element={<ReduxFlowVisualizer />} />
            <Route path="/visualizer/redux/middleware-pipeline" element={<MiddlewarePipelineVisualizer />} />
            <Route path="/visualizer/redux/async-thunks" element={<AsyncThunksVisualizer />} />
            <Route path="/visualizer/redux/immutability" element={<ImmutabilityVisualizer />} />
            <Route path="/visualizer/redux/memoized-selectors" element={<MemoizedSelectorsVisualizer />} />

            <Route path="/visualizer/nextjs/rendering-strategies" element={<RenderingStrategiesVisualizer />} />
            <Route path="/visualizer/nextjs/isr-revalidation" element={<ISRRevalidationVisualizer />} />
            <Route path="/visualizer/nextjs/app-router-layouts" element={<AppRouterLayoutsVisualizer />} />
            <Route path="/visualizer/nextjs/use-client-boundary" element={<UseClientBoundaryVisualizer />} />
            <Route path="/visualizer/nextjs/server-actions" element={<ServerActionsVisualizer />} />
            <Route path="/visualizer/nextjs/nextjs-middleware" element={<NextMiddlewareVisualizer />} />

            <Route path="/visualizer/server-state/query-lifecycle" element={<QueryLifecycleVisualizer />} />
            <Route path="/visualizer/server-state/query-dedup" element={<QueryDedupVisualizer />} />
            <Route path="/visualizer/server-state/focus-refetch" element={<FocusRefetchVisualizer />} />
            <Route path="/visualizer/server-state/optimistic-updates" element={<OptimisticUpdatesVisualizer />} />
            <Route path="/visualizer/server-state/query-invalidation" element={<QueryInvalidationVisualizer />} />
            <Route path="/visualizer/server-state/infinite-queries" element={<InfiniteQueriesVisualizer />} />

            <Route path="/visualizer/networking/http-req-res" element={<HttpCycleVisualizer />} />
            <Route path="/visualizer/networking/websockets" element={<WebSocketVisualizer />} />
            <Route path="/visualizer/networking/streaming-ssr" element={<StreamingSSRVisualizer />} />
            <Route path="/visualizer/networking/url-to-pixels" element={<UrlToPixelsVisualizer />} />
            <Route path="/visualizer/networking/realtime-strategies" element={<RealtimeStrategiesVisualizer />} />
            <Route path="/visualizer/networking/http-versions" element={<HttpVersionsVisualizer />} />

            <Route path="/visualizer/web-api/local-storage" element={<BrowserStorageVisualizer />} />
            <Route path="/visualizer/web-api/caching" element={<CachingVisualizer />} />
            <Route path="/visualizer/web-api/intersection-observer" element={<IntersectionObserverVisualizer />} />
            <Route path="/visualizer/web-api/service-worker-caching" element={<ServiceWorkerCachingVisualizer />} />
            <Route path="/visualizer/web-api/abort-controller" element={<AbortControllerVisualizer />} />

            <Route path="/visualizer/security/jwt-auth" element={<JWTAuthVisualizer />} />
            <Route path="/visualizer/security/cors" element={<CORSVisualizer />} />
            <Route path="/visualizer/security/vulnerabilities" element={<SecurityVulnerabilityVisualizer />} />
            <Route path="/visualizer/security/oauth-pkce" element={<OAuthPKCEVisualizer />} />
            <Route path="/visualizer/security/cookie-attributes" element={<CookieAttributesVisualizer />} />

            <Route path="/visualizer/performance/rendering-pipeline" element={<RenderingPipelineVisualizer />} />
            <Route path="/visualizer/performance/performance" element={<MainThreadVisualizer />} />
            <Route path="/visualizer/performance/web-workers" element={<WebWorkerVisualizer />} />

            <Route path="/visualizer/system-design/autocomplete-design" element={<AutocompleteDesignVisualizer />} />
            <Route path="/visualizer/system-design/infinite-feed" element={<InfiniteFeedVisualizer />} />
            <Route path="/visualizer/system-design/retry-backoff" element={<RetryBackoffVisualizer />} />
            <Route path="/visualizer/system-design/state-decision" element={<StateDecisionVisualizer />} />
            <Route path="/visualizer/performance/web-vitals" element={<WebVitalsVisualizer />} />
            <Route path="/visualizer/performance/virtualized-list" element={<VirtualizedListVisualizer />} />
            <Route path="/visualizer/performance/layout-thrashing" element={<LayoutThrashingVisualizer />} />
            <Route path="/visualizer/performance/code-splitting" element={<CodeSplittingVisualizer />} />

            <Route path="/visualizer/:slug" element={<VisualizerSegment />} />
          </Routes>
        </Suspense>
      </RootLayout>
    </BrowserRouter>
  );
}
