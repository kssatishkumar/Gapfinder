import { useEffect, useId, useRef, useState } from 'react';
import type { Mermaid as MermaidApi } from 'mermaid';

// Mermaid is large, so it loads only when a diagram is on screen, and is set up once.
let loader: Promise<MermaidApi> | null = null;
function loadMermaid() {
  return (loader ??= import('mermaid').then(({ default: m }) => {
    const css = getComputedStyle(document.documentElement);
    const v = (name: string) => css.getPropertyValue(name).trim();
    m.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: 'base',
      // Mermaid 12 defaults to the ELK layout, which ignores the flowchart spacing below and is a much bigger download.
      layout: 'dagre',
      fontFamily: v('--font-body'),
      flowchart: { htmlLabels: true, curve: 'basis', padding: 10, nodeSpacing: 14, rankSpacing: 48, wrappingWidth: 320 },
      themeVariables: {
        fontSize: '15px',
        lineColor: v('--color-neutral-400'),
        primaryColor: v('--color-neutral-100'),
        primaryTextColor: v('--color-text'),
        primaryBorderColor: v('--color-neutral-300'),
        clusterBkg: v('--color-surface'),
        clusterBorder: v('--color-neutral-200'),
        titleColor: v('--color-neutral-700'),
      },
      // Node classes diagrams can use (`:::accent` etc.), coloured like the app's tags.
      themeCSS: `
        .node.dark rect, .node.dark path { fill: ${v('--color-text')}; stroke: ${v('--color-text')}; }
        .node.dark .nodeLabel { color: ${v('--color-bg')}; font-weight: 700; }
        .node.accent rect { fill: ${v('--color-accent-100')}; stroke: ${v('--color-accent-500')}; }
        .node.accent .nodeLabel { color: ${v('--color-accent-800')}; }
        .node.neutral rect { fill: ${v('--color-neutral-100')}; stroke: ${v('--color-neutral-500')}; }
        .node.neutral .nodeLabel { color: ${v('--color-neutral-800')}; }
        .node.accent2 rect { fill: ${v('--color-accent-2-100')}; stroke: ${v('--color-accent-2-500')}; }
        .node.accent2 .nodeLabel { color: ${v('--color-accent-2-800')}; }
        .node.muted rect { fill: ${v('--color-surface')}; stroke: ${v('--color-neutral-200')}; }
        .node.muted .nodeLabel { color: ${v('--color-neutral-600')}; }
        .node.keep rect { fill: ${v('--color-neutral-100')}; stroke: ${v('--color-neutral-400')}; }
        .node.keep .nodeLabel { color: ${v('--color-neutral-800')}; }
        .node.help rect { fill: ${v('--color-accent-2-100')}; stroke: ${v('--color-accent-2-500')}; }
        .node.help .nodeLabel { color: ${v('--color-accent-2-800')}; }
        .node.change rect { fill: ${v('--color-accent-100')}; stroke: ${v('--color-accent-500')}; }
        .node.change .nodeLabel { color: ${v('--color-accent-800')}; }
        .node.fresh rect { fill: ${v('--color-accent-2-700')}; stroke: ${v('--color-accent-2-700')}; }
        .node.fresh .nodeLabel { color: ${v('--color-bg')}; }
        .node rect { rx: 12px; ry: 12px; }
        .flowchart-link { stroke-width: 1.5px; }
        .cluster rect { rx: 14px; ry: 14px; stroke-dasharray: 4 3; }
        .cluster-label .nodeLabel { font-weight: 700; font-size: 13px; letter-spacing: .02em; }
      `,
    });
    return m;
  }));
}

/** Renders Mermaid code to SVG. Renders nothing if Mermaid can't load or the code is invalid. */
export function Mermaid({ code, minHeight = 0, onDone }: { code: string; minHeight?: number; onDone?: () => void }) {
  // Called once the diagram has drawn (or failed), e.g. to scroll after the layout has settled.
  const done = useRef(onDone);
  done.current = onDone;
  const ref = useRef<HTMLDivElement>(null);
  const id = 'mmd-' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');

  useEffect(() => {
    let live = true;
    loadMermaid()
      .then(m => m.render(id, code))
      .then(({ svg }) => { if (live && ref.current) { ref.current.innerHTML = svg; setState('ready'); } })
      .catch(() => { if (live) setState('failed'); })
      .finally(() => { if (live) requestAnimationFrame(() => done.current?.()); });
    return () => { live = false; };
  }, [code, id]);

  if (state === 'failed') return null;
  // minHeight only holds the space while loading, so the page doesn't jump.
  return <div ref={ref} className="mermaid-diagram" style={{ minHeight: state === 'loading' ? minHeight : 0 }} />;
}
