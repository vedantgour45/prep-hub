/**
 * Open-ended interview questions for the Interview mode.
 *
 * Each item is an interview-style prompt with a full prose answer a candidate
 * could actually speak in a real interview. These are NOT multiple-choice.
 *
 * To add more questions, just append to the array below. Each question needs:
 *   - id: stable kebab-case identifier (must be unique)
 *   - topicId: must match a topic id from src/data/topics/*.json
 *     (javascript, typescript, react, nextjs, css, performance, testing,
 *      accessibility, security, system-design, browser, networking, pwa,
 *      tooling, i18n, seo, ai-assisted-development)
 *   - difficulty: 'Easy' | 'Medium' | 'Hard'
 *   - question: the prompt the interviewer would ask
 *   - answer: the full spoken-style answer (no bullet points, sounds human)
 *
 * The Interview screen picks 20 questions across whichever topics the user
 * has checked on the setup screen and shuffles them into a quiz flow.
 */

import type { Difficulty } from '../types';

export interface InterviewQuestion {
  id: string;
  topicId: string;
  difficulty: Difficulty;
  question: string;
  answer: string;
}

export const interviewQuestions: InterviewQuestion[] = [
  {
    id: 'iv-react-what-and-why',
    topicId: 'react',
    difficulty: 'Easy',
    question: 'What is React and why is it efficient?',
    answer:
      "React is a JavaScript library for building user interfaces through a reusable, component-based architecture. It's efficient mainly because of two things: the virtual DOM and its declarative rendering model.\n\nInstead of touching the real DOM on every state change, React builds an in-memory representation of the UI - the virtual DOM - and when state changes, it builds a new tree, diffs it against the previous one, and computes the smallest set of real DOM operations needed. Real DOM mutations are expensive, so by batching and minimising them, React keeps updates fast.\n\nIt's also efficient from a developer-velocity standpoint - you describe what the UI should look like for a given state, and React handles the 'how.' That declarative model is easier to reason about, which means fewer bugs and faster iteration.",
  },
  {
    id: 'iv-react-internals',
    topicId: 'react',
    difficulty: 'Medium',
    question: 'How does React work internally?',
    answer:
      "At a high level, React turns your JSX into calls to React.createElement, which produces lightweight JavaScript objects describing the UI - that's the virtual DOM. When you call useState or pass new props, React schedules a render.\n\nInternally, since React 16 it uses an architecture called Fiber. Fiber represents each component as a unit of work, and the reconciler walks this Fiber tree in two phases - the render phase, where it figures out what changed (this can be paused, resumed, or thrown away), and the commit phase, where it synchronously applies DOM mutations and runs effects.\n\nThe diffing algorithm uses heuristics: it assumes elements of different types produce different trees, and it uses keys to track list items efficiently. After the commit, useLayoutEffect runs synchronously before paint, and useEffect runs asynchronously after - so the browser can paint first.\n\nThat split between render and commit is what enables features like concurrent rendering, Suspense, and time-slicing.",
  },
  {
    id: 'iv-most-challenging-task',
    topicId: 'system-design',
    difficulty: 'Medium',
    question: 'What is the most challenging task you handled in your project?',
    answer:
      "One of the more challenging things I worked on was optimising the initial load and runtime performance of a content-heavy dashboard. The page had grown organically, the bundle was over 2 MB, and INP was sitting around 400 ms - well past the threshold for a good experience.\n\nI approached it in layers. First, I profiled with the Performance tab and React DevTools to find the actual bottlenecks rather than guessing. The biggest wins came from code-splitting the heavy chart library behind React.lazy, virtualising the long list with react-window, and replacing a couple of expensive synchronous computations with memoised selectors. I also moved a large JSON dataset behind a streaming API instead of bundling it.\n\nThe hardest part wasn't the technical fix - it was getting buy-in to refactor parts the team didn't think were broken, and proving the gains with before/after metrics. We ended up cutting TTI by about 60% and INP to under 200 ms.\n\nThe lesson I took from it: measure first, then optimise the thing the profiler actually points at. Most performance work is removing things, not adding cleverness.",
  },
  {
    id: 'iv-js-coupling',
    topicId: 'javascript',
    difficulty: 'Medium',
    question: 'Is JavaScript tightly coupled or loosely coupled?',
    answer:
      "JavaScript itself is a fairly loosely coupled language - it's dynamically typed, objects are bags of properties you can add or remove at runtime, and modules only depend on each other through explicit imports. Functions are first-class, so you can pass behaviour around freely. All of that encourages loose coupling.\n\nThat said, JavaScript code in practice can absolutely be tightly coupled - that's a property of how you write it, not the language. If components reach directly into each other's internals, if modules share mutable global state, or if business logic is mixed with rendering, you end up with tight coupling. The language gives you the tools to write either; patterns like dependency injection, events, and pure functions keep things loose.\n\nSo I'd say the language leans loosely coupled, but the architecture is what actually determines whether your code is.",
  },
  {
    id: 'iv-why-typescript',
    topicId: 'typescript',
    difficulty: 'Easy',
    question: 'Why do we use TypeScript?',
    answer:
      "The main reason is to catch bugs earlier - at compile time instead of at runtime, in development instead of in production. JavaScript will happily let you read a property off undefined, pass a string where you meant a number, or rename a field and forget two call sites. TypeScript flags all of that before the code ever runs.\n\nBut the bigger long-term win is editor support and refactorability. With types, your IDE can give you accurate autocomplete, jump-to-definition, and find-all-references. Renaming a field updates every consumer. On a team or a large codebase, that's the difference between confidently refactoring and tiptoeing.\n\nTypes also act as live documentation - the function signature tells you exactly what it expects and returns without needing to read the implementation or hope the JSDoc is current.\n\nThe cost is the build step and some upfront design, but on anything beyond a small script, the trade is worth it.",
  },
  {
    id: 'iv-ts-extends-type-vs-interface',
    topicId: 'typescript',
    difficulty: 'Medium',
    question:
      'How does "extends" work in TypeScript, and what is the difference between type and interface?',
    answer:
      "`extends` in TypeScript has two distinct uses. In classes and interfaces, it does inheritance - an interface or class can extend another to inherit its members. In generic constraints and conditional types, it means 'is assignable to' - so `T extends string` means T must be assignable to string.\n\nBetween `type` and `interface`, they overlap heavily but aren't identical.\n\nInterfaces are designed for object shapes and class contracts. They support declaration merging - if you declare an interface twice, TypeScript merges them, which is useful for augmenting third-party types or extending the global Window. You extend them with `extends`.\n\nTypes are more general - they can describe object shapes too, but they can also describe unions, intersections, tuples, mapped types, conditional types - anything TypeScript can express. They don't merge; redeclaring throws an error. You compose them with `&` and `|`.\n\nMy rule of thumb: use `interface` for public object contracts that might be extended, and `type` for unions, primitives, and computed types. For everything in the middle, either works - consistency across the codebase matters more than the choice.",
  },
  {
    id: 'iv-redux-end-to-end',
    topicId: 'react',
    difficulty: 'Medium',
    question: 'How does Redux work, from installation to usage in a project?',
    answer:
      "Redux is a predictable state container built around a single immutable store and a unidirectional data flow.\n\nFor installation in a modern React project, I'd reach for Redux Toolkit - `npm install @reduxjs/toolkit react-redux`. RTK is the official recommended way; it removes most of the boilerplate that older Redux tutorials had.\n\nYou start by defining slices with `createSlice` - each slice owns a piece of state, its initial value, and the reducers that can change it. Internally RTK uses Immer, so you write reducers that look like they mutate state but actually produce a new immutable state.\n\nYou combine those slices into a store with `configureStore`. Then you wrap your app in `<Provider store={store}>` at the root.\n\nIn components, you read state with `useSelector` and dispatch actions with `useDispatch`. For async work - API calls, side effects - you use `createAsyncThunk` or RTK Query.\n\nThe flow is: component dispatches an action → the matching reducer runs and produces new state → subscribed selectors re-run → components that depend on changed slices re-render. That predictable cycle is what makes Redux DevTools' time-travel debugging possible.",
  },
  {
    id: 'iv-rtk-vs-tanstack-query',
    topicId: 'react',
    difficulty: 'Medium',
    question: 'Have you used Redux Toolkit (RTK) or TanStack Query?',
    answer:
      "Yes, I've used both, and they solve different problems even though they overlap a bit.\n\nRTK is general-purpose state management - it's great for client state that multiple components share: UI state, user preferences, auth, anything where Redux's predictability and DevTools shine. RTK Query, which ships with RTK, also handles server state with caching, invalidation, and refetching.\n\nTanStack Query (formerly React Query) is purpose-built for server state - data that lives on a server and you're caching locally. It handles caching, background refetching, stale-while-revalidate, retries, optimistic updates, pagination, and infinite scroll out of the box.\n\nMy usual pattern is TanStack Query for anything that comes from an API, because its mental model around 'queries' and 'mutations' is cleaner than treating server data as Redux slices. Then RTK or a lighter store like Zustand for genuine client state. Mixing the two keeps each tool doing what it's best at.",
  },
  {
    id: 'iv-bind-vs-apply',
    topicId: 'javascript',
    difficulty: 'Easy',
    question: 'What is the difference between bind and apply in JavaScript?',
    answer:
      "Both `bind` and `apply` let you control what `this` refers to inside a function, but they work differently.\n\n`apply` invokes the function immediately. You pass the `this` value as the first argument and the function's arguments as a single array. So `fn.apply(context, [a, b, c])` calls fn right now with `this = context`.\n\n`bind` doesn't invoke the function - it returns a new function permanently bound to the given `this`. You pass `this` and any leading arguments, and you get back a function you can call later. `const bound = fn.bind(context, a)` gives you a new function where `this` is always `context` and the first arg is pre-filled.\n\nThere's also `call`, which is like `apply` but you pass arguments individually instead of as an array.\n\nThe mnemonic I use: A for Array (apply), C for Comma (call), B for 'Bring it later' (bind).",
  },
  {
    id: 'iv-usecallback-usememo-real-world',
    topicId: 'react',
    difficulty: 'Medium',
    question:
      'What has been your experience with useCallback and useMemo in real projects?',
    answer:
      "Honestly, my experience is that they're overused. The default advice should be: don't reach for them unless you have a concrete reason.\n\n`useMemo` caches the result of an expensive computation across renders, and `useCallback` caches a function reference. They both come with their own cost - the hook itself runs every render, and there's the memory of storing the dependency array and the cached value. For cheap operations, the bookkeeping is more expensive than the work you're saving.\n\nThe places they actually pay off, in my experience, are: when a value or function is a dependency of `useEffect` or another memoised value and you need referential stability to avoid loops; when you're passing callbacks to a `React.memo`'d child that does expensive renders; or when the computation itself is genuinely expensive - sorting a 10k-item list, parsing something heavy.\n\nThe other thing I learned the hard way is that `useCallback` with a stale dependency array is worse than no `useCallback` - you get bugs that are hard to track down. So the rule I follow now is: profile first, then memoize the specific thing that showed up in the profile.",
  },
  {
    id: 'iv-useeffect-deps',
    topicId: 'react',
    difficulty: 'Easy',
    question: 'What is the role of the dependency array in useEffect?',
    answer:
      "The dependency array tells React when to re-run the effect. React compares each item in the array between renders with `Object.is`, and if any of them changed, it re-runs the effect - but first runs the cleanup from the previous run.\n\nThere are three forms. No array at all means the effect runs after every render. An empty array means run once after mount and clean up on unmount. An array with values means run on mount and again whenever any of those values change.\n\nThe single most important rule is that the array must include every reactive value the effect uses - props, state, anything from component scope. If you leave something out, you get stale closures: the effect captures an old version of that value and behaves incorrectly. The exhaustive-deps ESLint rule exists exactly for this.\n\nIf you find yourself wanting to lie to React about dependencies - usually because including them causes a loop - that's almost always a sign the logic belongs somewhere else: maybe an event handler, maybe a ref, maybe extracted out of an effect entirely.",
  },
  {
    id: 'iv-useeffect-vs-uselayouteffect',
    topicId: 'react',
    difficulty: 'Medium',
    question: 'What is the difference between useEffect and useLayoutEffect?',
    answer:
      "They have the same API, but they fire at different points in the render cycle, and that timing changes when you should use each.\n\n`useEffect` runs asynchronously, after the browser has painted. So React commits DOM changes, the browser paints, and then your effect runs. That's what you want 99% of the time - data fetching, subscriptions, logging, anything that doesn't need to block paint.\n\n`useLayoutEffect` runs synchronously after DOM mutations but before the browser paints. That means if you measure or mutate the DOM inside it, the user never sees an intermediate state. The trade-off is that you're blocking paint, so if it's slow you'll feel it.\n\nThe use case for `useLayoutEffect` is when you need to read layout - like an element's measured width - and then make a change based on it that should appear in the same paint. A common example is positioning a tooltip relative to a trigger: if you used `useEffect`, the user would briefly see the tooltip at (0, 0) before it jumps. With `useLayoutEffect`, it's positioned correctly on the first paint.\n\nDefault to `useEffect`. Reach for `useLayoutEffect` only when you have a visible flicker you need to fix.",
  },
];

/** Group questions by topicId - O(n) lookup helper used by the setup screen. */
export function getInterviewQuestionsByTopic(): Record<string, InterviewQuestion[]> {
  const map: Record<string, InterviewQuestion[]> = {};
  for (const q of interviewQuestions) {
    (map[q.topicId] ||= []).push(q);
  }
  return map;
}

/**
 * Pick `count` questions distributed across the given topicIds.
 * Strategy:
 *   1. Filter to questions whose topic was selected.
 *   2. Shuffle.
 *   3. Try to keep distribution roughly even by round-robin across topics.
 *   4. If selected pool < count, return what we have.
 */
export function pickInterviewQuestions(
  selectedTopicIds: string[],
  count: number,
): InterviewQuestion[] {
  const allow = new Set(selectedTopicIds);
  const pool = interviewQuestions.filter((q) => allow.has(q.topicId));

  // Bucket by topic
  const buckets: Record<string, InterviewQuestion[]> = {};
  for (const q of pool) (buckets[q.topicId] ||= []).push(q);

  // Shuffle each bucket
  for (const t of Object.keys(buckets)) shuffle(buckets[t]);

  // Round-robin across topics
  const picked: InterviewQuestion[] = [];
  const topicOrder = Object.keys(buckets);
  shuffle(topicOrder);
  while (picked.length < count) {
    let progressedThisRound = false;
    for (const t of topicOrder) {
      const next = buckets[t].shift();
      if (next) {
        picked.push(next);
        progressedThisRound = true;
        if (picked.length === count) break;
      }
    }
    if (!progressedThisRound) break; // pool exhausted
  }

  return picked;
}

function shuffle<T>(arr: T[]): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}
