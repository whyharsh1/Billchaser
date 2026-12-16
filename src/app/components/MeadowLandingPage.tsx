"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const HILLS_VIDEO = "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261204_012027_448324b2-f1f7-48a8-8981-0699adc017d7.mp4";
const HILLS_STILL = "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261204_011841_525d6bab-30c3-4351-8bc6-64494d1c6e19.png&w=1600&q=88";
const CARD_HILL = "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261204_011352_4b303e86-b02b-4b54-b032-b156a30b93df.png&w=1600&q=88";
const CARD_GRASS = "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261204_011418_dc4d707b-fbde-44d3-8e67-c8d60191cc44.png&w=1800&q=88";

function Mark({ inverse = false }: { inverse?: boolean }) {
  return (
    <span className={`bc-mark ${inverse ? "bc-mark-inverse" : ""}`} aria-hidden="true">
      <svg viewBox="0 0 40 40" role="presentation">
        <path d="M20 7 30 17 24.7 17 24.7 31 15.3 31 15.3 17 10 17Z" fill="currentColor" />
        <path d="M20 7C15.7 11.2 12.3 14.2 9 18.2" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
    </span>
  );
}

function GrassField({ onPointer }: { onPointer: (value: number) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const targetTime = useRef(0.52);

  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) return;

    const vertexSource = `
      attribute vec2 a_position;
      attribute vec2 a_uv;
      varying vec2 v_uv;
      void main() {
        v_uv = a_uv;
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;
    const fragmentSource = `
      precision mediump float;
      uniform sampler2D u_texture;
      varying vec2 v_uv;
      void main() {
        vec4 color = texture2D(u_texture, v_uv);
        float channelMax = max(color.r, color.g);
        float blueDifference = color.b - channelMax;
        float alpha = 1.0 - smoothstep(0.05, 0.26, blueDifference);
        color.b = min(color.b, channelMax + 0.02);
        gl_FragColor = vec4(color.rgb * alpha, alpha);
      }
    `;

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vertex = compile(gl.VERTEX_SHADER, vertexSource);
    const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
    if (!vertex || !fragment) return;
    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const vertices = new Float32Array([
      -1, -1, 0, 1,
       1, -1, 1, 1,
      -1,  1, 0, 0,
       1,  1, 1, 0,
    ]);
    const buffer = gl.createBuffer();
    if (!buffer) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "a_position");
    const uv = gl.getAttribLocation(program, "a_uv");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(uv);
    gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 16, 8);

    const texture = gl.createTexture();
    if (!texture) return;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.uniform1i(gl.getUniformLocation(program, "u_texture"), 0);
    gl.clearColor(0, 0, 0, 0);

    let frame = 0;
    let failed = false;
    const render = () => {
      if (failed) return;
      const width = Math.max(1, Math.round(canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 1.5)));
      const height = Math.max(1, Math.round(canvas.clientHeight * Math.min(window.devicePixelRatio || 1, 1.5)));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (video.readyState >= 2) {
        try {
          if (!video.seeking && Number.isFinite(video.duration) && video.duration > 0) {
            const desired = Math.max(0, Math.min(video.duration - 0.03, targetTime.current * video.duration));
            if (Math.abs(video.currentTime - desired) > 0.045) video.currentTime = desired;
          }
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        } catch {
          failed = true;
        }
      }
      frame = window.requestAnimationFrame(render);
    };

    video.crossOrigin = "anonymous";
    video.muted = true;
    video.pause();
    video.load();
    frame = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(frame);
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
    };
  }, []);

  return (
    <div className="bc-grass-field" aria-hidden="true">
      <img className="bc-grass-still" src={HILLS_STILL} alt="" />
      <canvas ref={canvasRef} className="bc-grass-canvas" />
      <video ref={videoRef} className="bc-grass-video" src={HILLS_VIDEO} crossOrigin="anonymous" muted playsInline preload="auto" />
      <div className="bc-css-hill bc-css-hill-back" />
      <div className="bc-css-hill bc-css-hill-front" />
      <div className="bc-grass-tufts" />
      <div className="bc-flower-sprigs" />
    </div>
  );
}

type Point = { x: number; y: number };

function WorkflowPreview() {
  const [points, setPoints] = useState<Point[]>([
    { x: 42, y: 78 },
    { x: 332, y: 216 },
    { x: 588, y: 78 },
  ]);
  const [dragging, setDragging] = useState<number | null>(null);
  const [zoom, setZoom] = useState(80);
  const [published, setPublished] = useState(false);
  const [hint, setHint] = useState(true);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragOffset = useRef({ x: 0, y: 0 });
  const original = [{ x: 42, y: 78 }, { x: 332, y: 216 }, { x: 588, y: 78 }];

  function beginDrag(event: React.PointerEvent<HTMLDivElement>, index: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const bounds = canvas.getBoundingClientRect();
    const nodeBounds = event.currentTarget.getBoundingClientRect();
    const factor = 800 / bounds.width;
    dragOffset.current = {
      x: (event.clientX - nodeBounds.left) * factor,
      y: event.clientY - nodeBounds.top,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(index);
    setHint(false);
  }

  function moveCanvas(event: React.PointerEvent<HTMLDivElement>) {
    const canvas = canvasRef.current;
    if (dragging !== null && canvas) {
      const bounds = canvas.getBoundingClientRect();
      const x = ((event.clientX - bounds.left) * 800) / bounds.width - dragOffset.current.x;
      const y = event.clientY - bounds.top - dragOffset.current.y;
      const maxX = [605, 605, 605][dragging];
      setPoints((current) => current.map((point, index) => index === dragging
        ? { x: Math.max(8, Math.min(maxX, x)), y: Math.max(20, Math.min(245, y)) }
        : point));
    }
  }

  function updateTilt(event: React.PointerEvent<HTMLDivElement>) {
    if (dragging !== null) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    setTilt({ x: x * 4, y: y * -3.5 });
  }

  function resetWorkflow() {
    setPoints(original);
    setZoom(80);
    setPublished(false);
    setHint(true);
  }

  const pathTo = (target: Point) => {
    const startX = points[0].x + 180;
    const startY = points[0].y + 54;
    const endX = target.x;
    const endY = target.y + 36;
    return `M ${startX} ${startY} C ${startX + 100} ${startY}, ${endX - 90} ${endY}, ${endX} ${endY}`;
  };

  return (
    <div
      className="bc-dashboard-wrap"
      onPointerMove={updateTilt}
      onPointerLeave={() => { if (dragging === null) setTilt({ x: 0, y: 0 }); }}
      style={{ transform: `perspective(1600px) rotateX(${tilt.y}deg) rotateY(${tilt.x}deg)` }}
    >
      <div className="bc-dashboard">
        <aside className="bc-sidebar">
          <div className="bc-sidebar-brand"><Mark /><strong>BillChaser</strong></div>
          <div className="bc-search">⌕ <span>Search anything…</span><kbd>⌘ K</kbd></div>
          <p className="bc-side-label">WORKSPACE</p>
          <a className="bc-nav-active" href="#overview">▦ <span>Overview</span></a>
          <a href="#invoices">▤ <span>Invoices</span></a>
          <a href="#customers">♙ <span>Customers</span></a>
          <a href="#collections">↗ <span>Collections</span></a>
          <a href="#insights">✧ <span>AI Insights</span></a>
          <p className="bc-side-label bc-side-spaced">MANAGE</p>
          <a href="#forecast">◷ <span>Forecast</span></a>
          <a href="#settings">⚙ <span>Settings</span></a>
          <div className="bc-sidebar-help">Need a hand? <strong>Visit help centre ↗</strong></div>
        </aside>
        <div className="bc-dash-main">
          <div className="bc-topbar">
            <div className="bc-crumb">Workspace <span>/</span> Collections <span>/</span> <strong>Workflow preview</strong></div>
            <div className="bc-top-actions"><span className="bc-top-avatar">A</span><span className="bc-top-avatar bc-top-avatar-alt">M</span><button type="button" aria-label="Notifications">♧</button><button type="button" aria-label="Help">?</button></div>
          </div>
          <div className="bc-work-area">
            <div className="bc-work-titlebar">
              <div><strong>← Collection workflow</strong><span className="bc-draft">DRAFT</span></div>
              <div className="bc-save-status">⟳ Saved just now <span className="bc-mini-avatar">A</span><span className="bc-mini-avatar bc-mini-avatar-2">M</span><button type="button">Save draft</button><button type="button" className={published ? "bc-published" : "bc-publish"} onClick={() => setPublished(!published)}>{published ? "Published ✓" : "Publish"}</button></div>
            </div>
            <div className="bc-canvas-tools"><button type="button" onClick={resetWorkflow} aria-label="Reset workflow">↶</button><button type="button" onClick={() => setPoints(original)} aria-label="Reset positions">↷</button><span className="bc-tools-spacer" /><button type="button" onClick={() => setZoom(Math.max(60, zoom - 10))}>−</button><span>{zoom}%</span><button type="button" onClick={() => setZoom(Math.min(110, zoom + 10))}>＋</button></div>
            <div
              className="bc-work-canvas"
              ref={canvasRef}
              onPointerMove={moveCanvas}
              onPointerUp={() => setDragging(null)}
              onPointerCancel={() => setDragging(null)}
            >
              <div className="bc-canvas-inner" style={{ transform: `scale(${zoom / 80})` }}>
                <svg className="bc-connectors" viewBox="0 0 800 330" preserveAspectRatio="none" aria-hidden="true">
                  <path d={pathTo(points[1])} />
                  <path d={pathTo(points[2])} />
                </svg>
                <div className={`bc-flow-node bc-trigger ${dragging === 0 ? "is-dragging" : ""}`} style={{ left: `${points[0].x / 8}%`, top: points[0].y }} onPointerDown={(event) => beginDrag(event, 0)}>
                  <div className="bc-node-head"><span>✧ Trigger</span><b>⋮</b></div><strong>New invoice received</strong><small>When an invoice is added to a workspace</small>
                </div>
                <div className={`bc-flow-node bc-notify ${dragging === 1 ? "is-dragging" : ""}`} style={{ left: `${points[1].x / 8}%`, top: points[1].y }} onPointerDown={(event) => beginDrag(event, 1)}>
                  <span className="bc-notify-icon">↗</span><strong>Pause and notify</strong><small>Wait for customer response</small>
                </div>
                <div className={`bc-flow-node bc-validate ${dragging === 2 ? "is-dragging" : ""}`} style={{ left: `${points[2].x / 8}%`, top: points[2].y }} onPointerDown={(event) => beginDrag(event, 2)}>
                  <div className="bc-node-head"><span>◈ AI action</span><b>⋮</b></div><strong>Draft a smart reminder</strong><small>Personalise using customer history</small>
                </div>
              </div>
              {hint && <div className="bc-drag-hint">✥ Drag the workflow steps</div>}
              <div className="bc-properties"><div><span className="bc-property-icon">✧</span><strong>AI collection</strong><button type="button">×</button></div><p>Next action</p><strong>Understand customer reply</strong><p>Automation status</p><span className="bc-property-value">Human approval required</span></div>
            </div>
          </div>
        </div>
      </div>
      <div className="bc-under-dashboard"><span>✦ AI-powered collections</span><span>⌁ Every invoice in view</span><span>✓ Built around your workflow</span></div>
    </div>
  );
}

function UseCaseCard({ title, description, type }: { title: string; description: string; type: "capture" | "collections" | "forecast" }) {
  return (
    <article className={`bc-usecase-card bc-usecase-${type}`}>
      <div className="bc-card-decoration" />
      <div className="bc-card-art">
        {type === "capture" && <div className="bc-capture-scene"><div className="bc-file-stack"><span>PDF</span><strong>INV-2048</strong><small>Invoice detected</small></div><span className="bc-orbit-dot" /><span className="bc-scene-badge">✧ Fields extracted</span></div>}
        {type === "collections" && <div className="bc-collection-scene"><div className="bc-collection-card"><span>AI RECOMMENDATION</span><strong>Follow up with Bright Media</strong><small>$2,400 · 12 days overdue</small><div className="bc-email-line" /><div className="bc-email-line short" /><span className="bc-email-action">Draft ready ↗</span></div><span className="bc-orbit-ring" /></div>}
        {type === "forecast" && <div className="bc-forecast-scene"><div className="bc-forecast-label">Expected collections <strong>+18.4%</strong></div><svg viewBox="0 0 600 180" preserveAspectRatio="none"><path d="M0 145 C85 132 92 105 165 112 S255 72 320 88 S410 32 470 54 S545 12 600 24" /><path className="bc-chart-fill" d="M0 145 C85 132 92 105 165 112 S255 72 320 88 S410 32 470 54 S545 12 600 24 L600 180 L0 180Z" /></svg><span className="bc-chart-pill">124 expected payments</span></div>}
      </div>
      <div className="bc-usecase-copy"><p>USE CASE</p><h3>{title}</h3><span>{description}</span></div>
    </article>
  );
}

export default function MeadowLandingPage() {
  const heroRef = useRef<HTMLElement>(null);
  const [cookieVisible, setCookieVisible] = useState(false);

  useEffect(() => {
    setCookieVisible(!window.localStorage.getItem("billchaser_cookie_choice"));
  }, []);

  function chooseCookie(choice: "accepted" | "essential") {
    window.localStorage.setItem("billchaser_cookie_choice", choice);
    window.dispatchEvent(new Event("billchaser-consent-changed"));
    setCookieVisible(false);
  }

  function trackGrass(event: React.PointerEvent<HTMLElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const value = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
    event.currentTarget.style.setProperty("--grass-x", `${value * 100}%`);
    if (heroRef.current) heroRef.current.style.setProperty("--pointer-x", `${value * 100}%`);
  }

  return (
    <main className="bc-site">
      <section className="bc-hero" ref={heroRef} onPointerMove={trackGrass}>
        <header className="bc-navbar">
          <Link href="/" className="bc-brand"><Mark inverse /><strong>BillChaser</strong></Link>
          <nav className="bc-nav-links"><a href="#product">PRODUCT</a><a href="#use-cases">USE CASES</a><a href="#how-it-works">HOW IT WORKS</a><a href="#pricing">PRICING</a><a href="#about">ABOUT</a></nav>
          <div className="bc-nav-actions"><Link href="/login" className="bc-login">Login</Link><Link href="/signup" className="bc-get-started">Get started ↗</Link></div>
        </header>

        <div className="bc-hero-copy">
          <div className="bc-reliability"><span>✧</span> AI-POWERED ACCOUNTS RECEIVABLE</div>
          <h1>Get paid faster.<br /><em>Without the chase.</em></h1>
          <p>Every invoice, customer reply and collection priority — understood and organised by your AI receivables assistant.</p>
          <div className="bc-hero-actions"><Link href="/signup" className="bc-primary-cta">Start your 7-day free trial <span>↗</span></Link><a href="#product" className="bc-tour-link">▷ Explore the platform</a></div>
          <div className="bc-hero-proof"><span>✓ No spreadsheet chasing</span><span>✓ Smarter email follow-ups</span><span>✓ You stay in control</span></div>
        </div>

        <div id="product" className="bc-product-stage">
          <WorkflowPreview />
        </div>

        <div className="bc-customer-strip">
          <span>BUILT FOR TEAMS THAT VALUE THEIR CLIENT RELATIONSHIPS</span>
          <div className="bc-logo-marquee"><div className="bc-logo-track">{["northstar","cloverly","orbitlane","formwise","goodkind","studiomint","northstar","cloverly","orbitlane","formwise","goodkind","studiomint"].map((name, index) => <strong key={name + index}><i>✳</i>{name}</strong>)}</div></div>
        </div>
        <GrassField onPointer={(value) => { if (heroRef.current) heroRef.current.style.setProperty("--grass-x", `${value * 100}%`); }} />
      </section>

      <section id="use-cases" className="bc-usecases">
        <div className="bc-section-top"><div><span className="bc-section-tag"><i>✧</i> USE CASES</span><h2>One assistant.<br /><em>Every receivable.</em></h2></div><p>BillChaser connects invoice capture, customer conversations and payment intelligence in one clear, controlled collection workflow.</p></div>
        <div className="bc-usecase-grid">
          <UseCaseCard type="capture" title="Invoice capture" description="Forward or upload an invoice. BillChaser extracts the details and prepares it for tracking — without repetitive data entry." />
          <UseCaseCard type="collections" title="AI collections" description="Understand replies, pause the right reminders and prepare thoughtful follow-ups that protect client relationships." />
          <UseCaseCard type="forecast" title="Payment intelligence" description="See who consistently pays late, what is likely to arrive and which collection actions deserve attention next." />
        </div>
      </section>

      <section id="how-it-works" className="bc-how">
        <div className="bc-how-heading"><span className="bc-section-tag"><i>✧</i> HOW IT WORKS</span><h2>From invoice to insight.<br /><em>Without the busywork.</em></h2></div>
        <div className="bc-how-grid">
          <article><span>01</span><h3>Capture</h3><p>Forward an invoice, upload a PDF or connect your accounting source. AI reads the details for review.</p></article>
          <article><span>02</span><h3>Understand</h3><p>BillChaser follows the invoice, recognises customer replies and keeps the collection timeline up to date.</p></article>
          <article><span>03</span><h3>Collect smarter</h3><p>Get recommended next steps, tailored email drafts and a more realistic view of expected collections.</p></article>
        </div>
      </section>

      <section id="pricing" className="bc-pricing">
        <div><span className="bc-section-tag"><i>✧</i> SIMPLE PRICING</span><h2>Clear pricing.<br /><em>More control.</em></h2><p>Start with a 7-day trial. Keep your existing billing choices while we build the new collection intelligence.</p></div>
        <div className="bc-price-cards">
          <article><span>MONTHLY</span><strong>$5<small> / month</small></strong><p>For teams who prefer monthly billing.</p><Link href="/billing?plan=monthly">Choose monthly ↗</Link></article>
          <article className="bc-price-featured"><span>ANNUAL · BEST VALUE</span><strong>$50<small> / year</small></strong><p>One payment for a full year of collections.</p><Link href="/billing?plan=annual">Choose annual ↗</Link></article>
        </div>
      </section>

      <section id="about" className="bc-final-cta"><span className="bc-section-tag"><i>✧</i> BILLCHASER</span><h2>Your time belongs to your business.<br /><em>Not overdue invoices.</em></h2><p>Make receivables easier to see, understand and act on.</p><Link href="/signup" className="bc-primary-cta">Get started with BillChaser ↗</Link></section>

      <footer className="bc-footer"><Link href="/" className="bc-brand bc-footer-brand"><Mark /><strong>BillChaser</strong></Link><span>© 2026 BillChaser. All rights reserved.</span><div><Link href="/login">Login</Link><Link href="/signup">Sign up</Link><a href="https://mail.google.com/mail/?view=cm&fs=1&to=harshchaurasia076%40gmail.com&su=BillChaser%20Inquiry" target="_blank" rel="noopener noreferrer">Contact</a></div></footer>

      {cookieVisible && <div className="bc-cookie"><p>We use essential cookies to keep you signed in and remember your preferences. <a href="#about">Learn more</a>.</p><div><button onClick={() => chooseCookie("essential")}>Essential only</button><button onClick={() => chooseCookie("accepted")}>Accept all</button></div></div>}
    </main>
  );
}
