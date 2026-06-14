/**
 * Short interview-style explainers shown alongside each visualizer.
 * Keys are the visualizer IDs used in visualizer routes / components.
 */
export const VISUALIZER_ANSWERS: Record<string, string> = {
  "event-loop":
    "The Event Loop is a fundamental mechanism that allows JavaScript to perform non-blocking asynchronous operations. Since JavaScript is single-threaded, it uses the event loop to manage the execution of multiple tasks without blocking the main thread. It manages the execution of code by constantly checking the microtask (Task/Callback queue) queue and microtask queue. When the call stack is empty, it picks up tasks from the queue and executes them. Event loop as a gate keeper.",
  "promise-lifecycle":
    "Promise is an object representing the eventual completion or failure of an async operation. \nOnce a promise is resolved .then() is used to handle further operations and we use .catch() to handle the errors while .finally() runs regardless of the result. \n\n Prior to promises events and callback functions were used but they had limited functionalities and created unmanageable code. Multiple callback functions would create callback hell that leads to unmanageable code, solution to this is promise.\n\nA Promise is in one of these states:\npending: initial state, neither fulfilled nor rejected.\nfulfilled: meaning that the operation was completed successfully.\nrejected: meaning that the operation failed.",
  "prop-drilling":
    "Passing the same prop through multiple intermediate components that don't use it. Solutions: Context (for genuinely global data), component composition (pass JSX as children), or a store (Zustand, Redux). Don't reach for Context just to skip a single layer.",
  "render-lifecycle":
    "React calls your component, builds a virtual DOM, diffs against the previous one (reconciliation), commits DOM mutations, then runs effects. State changes or parent re-renders schedule new render passes. useLayoutEffect runs synchronously before paint; useEffect runs after.",
  closures:
    "A closure in JavaScript is a function that remembers its outer scope even after that outer function has finished executing. Basically a function along with its lexical scope forms a closure. Powers module patterns, currying, callbacks with state, and React hooks.",
  "debounce-throttle":
    "Debounce: delay execution until N ms after the last call. Use for search inputs. Throttle: execute at most once per N ms. Use for scroll/drag handlers. Both reduce work but they're not interchangeable.",
  "box-model":
    "Every element renders as content + padding + border + margin. With box-sizing: border-box (modern default), width includes padding and border. Margins collapse vertically between block siblings.",
  hoisting:
    "JS moves declarations to the top of their scope. `var` is hoisted to undefined; `let`/`const` are in a temporal dead zone - accessing them before declaration throws. Function declarations are fully hoisted (callable above).",
  flexbox:
    "One-dimensional layout. display: flex on a parent arranges children along the main axis. justify-content (main), align-items (cross), gap (spacing). flex: 1 = grow + shrink + 0 basis.",
  "http-req-res":
    "DNS → TCP handshake → TLS handshake → request → server processes → response. HTTP/2 multiplexes many requests over one connection; HTTP/3 (QUIC) merges TLS and transport for 1-RTT.",
  "browser-storage":
    "Cookies: 4KB, sent every request, server-set, auth. localStorage: 5-10MB, sync strings, persists. sessionStorage: cleared on tab close. IndexedDB: huge, async, structured, transactional.",
  "dom-tree":
    "The Document Object Model is the in-memory tree representation of a parsed HTML document. JS reads/manipulates the page via the DOM API. Each operation crosses the JS-to-browser boundary; framework virtual DOMs batch real DOM operations.",
  "css-grid":
    "Two-dimensional layout. display: grid with grid-template-columns/rows + fr units. repeat(auto-fit, minmax(200px, 1fr)) builds responsive grids without media queries. Place items by line numbers or named areas.",
  "react-hooks":
    "Hooks let function components hold state and effects. React tracks them by call order in a per-component slot list - must be called in the same order every render. useState, useEffect, useMemo, useRef are the core.",
  cors: "Same-Origin Policy blocks JS from reading responses across origins. CORS lets servers opt in via Access-Control-Allow-Origin. Non-simple requests trigger an OPTIONS preflight first. Browsers enforce it; servers can ignore.",
  "prototype-chain":
    "Prototypes are a mechanism by which JavaScript objects inherit properties from one another. Every object has its own property called `[[Prototype]]`.\nBecause the prototype itself is also another object, the prototype has its own prototype. When you access a property, the engine walks up the chain until it finds it (or hits null). This creates a prototype chain with inherited properties and methods. The prototype chain ends when a prototype has null for its own prototype.\n\n`Object.create(proto)` creates an object with that prototype. Class syntax is sugar over prototypes - `class Dog extends Animal` sets `Dog.prototype`'s prototype to `Animal.prototype`.",
  "rendering-pipeline":
    "Parse HTML → DOM. Parse CSS → CSSOM. Combine → render tree. Layout, paint, composite. Layout properties (width, top) re-run the pipeline; transform/opacity skip to composite - fastest to animate.",
  "z-index":
    "z-index orders sibling positioned elements within a stacking context. New contexts are created by position+z-index, opacity<1, transform, filter, isolation: isolate. A high z-index inside one context can't surpass a sibling context.",
  "jwt-auth":
    "JSON Web Token: three base64 parts (header.payload.signature) representing claims signed by the server. Browser sends in Authorization. Stateless, scalable, but can't easily be revoked before expiry. Pair short-lived access tokens with refresh tokens.",
  "redux-flow":
    "Unidirectional: UI dispatches an action → reducer (pure function) returns new state → subscribed components re-render. Side effects live in middleware. Modern Redux = RTK with Immer and createSlice; minimal boilerplate.",
  "virtual-dom":
    "An in-memory tree of plain JS objects describing the UI. On state changes, React builds a new tree, diffs against the previous one (reconciliation), and applies minimal DOM operations. JS objects are cheap; DOM mutations aren't.",
  "css-specificity":
    "Inline > IDs > classes/attrs/pseudo-classes > elements. Higher score wins; equal specificity tiebreak by source order. :where() = zero specificity, :is() = takes its highest argument's specificity. @layer wins regardless of specificity.",
  "event-delegation":
    "Attach one listener to a parent and inspect event.target. Saves memory, works for dynamically added children. Uses event bubbling. event.target.closest('.match') finds the relevant ancestor.",
  websockets:
    "Bidirectional, full-duplex over a single TCP connection. For chat, collaboration, multiplayer. SSE is the one-way alternative - server pushes events over HTTP. Polling is the slow fallback.",
  accessibility:
    "Semantic HTML gives free keyboard handling, focus, and screen reader semantics. ARIA fills gaps for custom widgets. Test with NVDA/VoiceOver + keyboard only. Color contrast 4.5:1 for text. Focus visible always.",
  caching:
    "Cache-Control: max-age (browser/CDN duration), immutable (never revalidate, for hashed assets), no-cache (revalidate before use), no-store (never cache). Hash filenames + immutable + 1 year for static; no-cache for HTML.",
  vulnerabilities:
    "XSS: injected script runs in the user's context. CSRF: trick browser to make state-changing requests. Defenses: framework escaping, CSP, SameSite cookies, sanitization at boundaries, validate inputs server-side, never trust the client.",
  "main-thread":
    "JS, layout, paint, and user input all share the main thread. A task >50ms blocks input (hurts INP). Mitigate: chunk work with setTimeout(0)/scheduler.yield, use Web Workers for sustained CPU, defer non-critical JS.",
};
