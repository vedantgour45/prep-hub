import { useCallback, useMemo, useState } from 'react';
import { VisualizerShell } from '../../components/layouts/VisualizerShell';
import {
  Actor,
  Caption,
  FlowBoard,
  FlowItem,
  FlowZone,
  InterviewAnswer,
  Panel,
  ProgressBar,
  StepControls,
  useAutoPlay,
  type FlowTone,
} from './_shared';

type Loc =
  | 'urlbar' | 'cache' | 'net'
  | 'resolver' | 'root' | 'tld' | 'authns' | 'server'
  | 'parser' | 'dom' | 'cssom' | 'rtree' | 'layout' | 'paint' | 'composite' | 'screen';
type ActorId = 'browser' | 'resolver' | 'server' | 'renderer' | null;

interface Item { id: string; label: string; loc: Loc; tone: FlowTone }
interface Frame { items: Item[]; caption: string; actor: ActorId; activeId: string | null; hot: Loc | null }

function buildTimeline(): Frame[] {
  const frames: Frame[] = [];
  let items: Item[] = [];
  const add = (id: string, label: string, loc: Loc, tone: FlowTone) => { items = [...items, { id, label, loc, tone }]; };
  const move = (id: string, loc: Loc) => { items = items.map((i) => (i.id === id ? { ...i, loc } : i)); };
  const drop = (...ids: string[]) => { items = items.filter((i) => !ids.includes(i.id)); };
  const push = (caption: string, actor: ActorId, activeId: string | null = null, hot: Loc | null = null) => {
    frames.push({ items, caption, actor, activeId, hot });
  };

  push('Press Step to type a URL and follow every hop until pixels hit the glass.', null);
  add('url', 'https://example.com', 'urlbar', 'primary');
  push('You type https://example.com and hit Enter. The browser parses scheme, host, and path.', 'browser', 'url');
  push('Browser checks its DNS and HTTP caches for example.com - cold start, both MISS.', 'browser', 'url', 'cache');

  add('dnsq', 'DNS query: example.com?', 'net', 'warning');
  push('Cache miss → the browser builds a DNS query: "what is the IP for example.com?"', 'browser', 'dnsq');
  move('dnsq', 'resolver');
  push('The query travels to the recursive resolver (your ISP, or 1.1.1.1 / 8.8.8.8).', 'resolver', 'dnsq');
  move('dnsq', 'root');
  push('Resolver asks a root server. Root does not know the answer - it refers: "ask the .com TLD servers."', 'resolver', 'dnsq');
  move('dnsq', 'tld');
  push('The .com TLD server refers again: "ask example.com\'s authoritative nameserver."', 'resolver', 'dnsq');
  move('dnsq', 'authns');
  push('The authoritative nameserver actually owns the DNS records for example.com.', 'resolver', 'dnsq');
  drop('dnsq');
  add('ip', 'A record: 93.184.216.34', 'authns', 'success');
  push('It answers with the A record. Now watch the IP travel all the way back.', 'resolver', 'ip');
  move('ip', 'resolver');
  push('The resolver caches the record (for its TTL) and forwards it to the browser.', 'resolver', 'ip');
  move('ip', 'cache');
  push('The IP lands in the browser DNS cache. We finally know WHERE to connect.', 'browser', 'ip');

  add('syn', 'TCP SYN', 'net', 'primary');
  push('TCP handshake 1/3 - the browser sends a SYN to 93.184.216.34:443.', 'browser', 'syn');
  move('syn', 'server');
  add('synack', 'TCP SYN-ACK', 'server', 'primary');
  push('2/3 - the server receives the SYN and answers with its own SYN-ACK.', 'server', 'synack');
  move('synack', 'net');
  push('The SYN-ACK travels back to the browser.', 'server', 'synack');
  drop('syn', 'synack');
  add('ack', 'TCP ACK', 'net', 'primary');
  push('3/3 - the browser sends the final ACK…', 'browser', 'ack');
  move('ack', 'server');
  push('…and the TCP connection is established. One full round trip spent.', 'server', 'ack');

  drop('ack');
  add('chello', 'TLS ClientHello', 'net', 'warning');
  push('TLS - ClientHello: supported versions, cipher suites, and SNI (the hostname).', 'browser', 'chello');
  move('chello', 'server');
  add('shello', 'ServerHello + certificate', 'server', 'warning');
  push('ServerHello picks the cipher and presents the certificate chain.', 'server', 'shello');
  move('shello', 'net');
  push('The browser verifies the cert against trusted CAs; both sides derive session keys.', 'browser', 'shello');
  drop('chello', 'shello');
  push('Encrypted channel ready. Everything from here on is ciphertext on the wire.', 'browser');

  add('get', 'GET / HTTP/2', 'net', 'primary');
  push('The browser finally sends the actual HTTP request.', 'browser', 'get');
  move('get', 'server');
  push('The server routes the request, runs app code, and builds a response.', 'server', 'get');
  drop('get');
  add('html', '200 OK · index.html', 'server', 'success');
  push('200 OK with the HTML document - streamed back in chunks.', 'server', 'html');
  move('html', 'parser');
  push('Bytes reach the renderer, which starts parsing immediately - it never waits for the full file.', 'renderer', 'html');

  drop('html');
  add('t1', 'token <head>', 'parser', 'neutral');
  add('t2', 'token <link css>', 'parser', 'neutral');
  add('t3', 'token <script>', 'parser', 'neutral');
  add('t4', 'token <body>…', 'parser', 'neutral');
  add('cssq', 'GET styles.css', 'net', 'warning');
  add('jsq', 'GET app.js', 'net', 'warning');
  push('The tokenizer emits tags. The preload scanner spots CSS + JS and spawns their fetches in parallel.', 'renderer');
  move('t1', 'dom'); move('t4', 'dom'); move('cssq', 'server'); move('jsq', 'server');
  push('Tokens become DOM nodes while the sub-resource requests hit the server.', 'renderer');
  drop('cssq', 'jsq');
  add('cssr', '200 styles.css', 'server', 'warning');
  add('jsr', '200 app.js', 'server', 'warning');
  push('The server returns both sub-resources.', 'server');
  move('cssr', 'cssom'); move('jsr', 'parser'); drop('t2', 't3');
  push('CSS is parsed into the CSSOM. app.js executes - it could document.write, so HTML parsing pauses (unless defer/async).', 'renderer', 'cssr');
  drop('jsr');
  add('rt', 'render tree', 'rtree', 'primary');
  push('DOM + CSSOM merge into the render tree: only visible nodes, each with computed styles.', 'renderer', 'rt');
  move('rt', 'layout');
  push('Layout (reflow): exact geometry - x, y, width, height - is computed for every box.', 'renderer', 'rt');
  move('rt', 'paint');
  push('Paint: boxes become draw commands - text, colors, borders, shadows - recorded into layers.', 'renderer', 'rt');
  move('rt', 'composite');
  push('Composite: the GPU stitches layers together. transform/opacity changes can skip straight to this step.', 'renderer', 'rt');
  drop('rt');
  add('px', 'PIXELS ON SCREEN', 'screen', 'success');
  push('Frame presented - pixels on screen. Total cost: DNS + TCP + TLS + HTTP + parse + render.', 'renderer', 'px');

  return frames;
}

export function UrlToPixelsVisualizer() {
  const timeline = useMemo(() => buildTimeline(), []);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reset = useCallback(() => { setStep(0); setPlaying(false); }, []);
  useAutoPlay(playing, step, timeline.length - 1, setStep, setPlaying);
  const frame = timeline[step];

  const zone = (loc: Loc, title: string, hint?: string, minH = 'min-h-[44px]') => (
    <FlowZone
      title={title}
      hint={hint}
      minH={minH}
      empty="-"
      highlight={frame.hot === loc || frame.items.some((i) => i.loc === loc && i.id === frame.activeId)}
    >
      {frame.items.filter((i) => i.loc === loc).map((i) => (
        <FlowItem key={i.id} id={i.id} tone={i.tone} active={frame.activeId === i.id}>
          {i.label}
        </FlowItem>
      ))}
    </FlowZone>
  );

  return (
    <VisualizerShell
      title="URL to pixels"
      subtitle="The complete 'what happens when you type a URL' journey: DNS, TCP, TLS, HTTP, then the rendering pipeline - every packet is a chip that physically travels."
      actions={
        <StepControls step={step} totalSteps={timeline.length - 1} playing={playing} setStep={setStep} setPlaying={setPlaying} reset={reset} />
      }
    >
      <ProgressBar current={step} total={timeline.length - 1} />
      <div className="flex flex-col gap-4 mt-4">
        <Panel title="The network journey">
          <FlowBoard className="p-4">
            <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-[hsl(var(--border-soft))] pb-3">
              <Actor label="Browser" active={frame.actor === 'browser'} />
              <Actor label="DNS resolver" active={frame.actor === 'resolver'} />
              <Actor label="Server" active={frame.actor === 'server'} />
              <Actor label="Renderer" active={frame.actor === 'renderer'} />
              <span className="ml-auto text-[11px] text-[hsl(var(--subtle-foreground))]">pulsing = who acts this step</span>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="flex flex-col gap-2">
                <p className="text-[11px] font-medium text-[hsl(var(--muted-foreground))]">Browser</p>
                {zone('urlbar', 'URL bar')}
                {zone('cache', 'Cache', 'DNS + HTTP')}
                {zone('net', 'Network stack', 'chips in flight')}
              </div>
              <div className="flex flex-col gap-2">
                <p className="text-[11px] font-medium text-[hsl(var(--muted-foreground))]">DNS resolution chain</p>
                {zone('resolver', 'Recursive resolver')}
                {zone('root', 'Root server', 'refers to TLD')}
                {zone('tld', '.com TLD', 'refers to NS')}
                {zone('authns', 'Authoritative NS', 'owns the records')}
              </div>
              <div className="flex flex-col gap-2">
                <p className="text-[11px] font-medium text-[hsl(var(--muted-foreground))]">Origin</p>
                {zone('server', 'example.com server', '93.184.216.34:443', 'min-h-[180px]')}
              </div>
            </div>
            <div className="mt-4 border-t border-[hsl(var(--border-soft))] pt-3">
              <p className="mb-2 text-[11px] font-medium text-[hsl(var(--muted-foreground))]">Inside the renderer (critical rendering path)</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {zone('parser', 'Parser', 'bytes → tokens')}
                {zone('dom', 'DOM')}
                {zone('cssom', 'CSSOM')}
                {zone('rtree', 'Render tree')}
                {zone('layout', 'Layout', 'geometry')}
                {zone('paint', 'Paint', 'draw commands')}
                {zone('composite', 'Composite', 'GPU layers')}
                {zone('screen', 'Screen')}
              </div>
            </div>
          </FlowBoard>
        </Panel>
        <Caption step={step} text={frame.caption} />
        <InterviewAnswer text="Typing a URL triggers DNS resolution (browser/OS cache, then recursive resolver walking root → TLD → authoritative), a TCP three-way handshake, and a TLS handshake before the HTTP request is even sent. The server responds with HTML, which the browser parses incrementally into the DOM while the preload scanner fetches CSS and JS in parallel; CSS becomes the CSSOM and synchronous scripts can pause parsing. DOM and CSSOM merge into the render tree, then layout computes geometry, paint records draw commands, and compositing assembles GPU layers into pixels. Each stage is an optimization target: DNS prefetch, keep-alive/HTTP2, critical CSS, and compositor-only animations (transform/opacity)." />
      </div>
    </VisualizerShell>
  );
}
