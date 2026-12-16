"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent } from "react";

const HILLS_VIDEO =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261204_012027_448324b2-f1f7-48a8-8981-0699adc017d7.mp4";
const HILLS_STILL =
  "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261204_011841_525d6bab-30c3-4351-8bc6-64494d1c6e19.png&w=1600&q=88";
const CARD_HILL =
  "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261204_011352_4b303e86-b02b-4b54-b032-b156a30b93df.png&w=1600&q=88";
const CARD_GRASS =
  "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261204_011418_dc4d707b-fbde-44d3-8e67-c8d60191cc44.png&w=1800&q=88";

function Mark({ dark = false }: { dark?: boolean }) {
  return (
    <span className={"bc-mark" + (dark ? " bc-mark-dark" : "")} aria-hidden="true">
      <svg viewBox="0 0 32 32" fill="none">
        <path d="M7 22.5 15.8 7l3.1 7.2 6.1-2.6-8.7 13.1-3.2-7.1L7 22.5Z" fill="currentColor" />
        <path d="m12.5 18.2 3.1-1.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </span>
  );
}

function Glyph({ name, size = 18 }: { name: string; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };
  switch (name) {
    case "arrow": return <svg {...common}><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
    case "sparkles": return <svg {...common}><path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" /><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" /></svg>;
    case "file": return <svg {...common}><path d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" /><path d="M14 3v6h5M9 14h6M9 18h6" /></svg>;
    case "users": return <svg {...common}><path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20" /><circle cx="10" cy="8" r="3.2" /><path d="M17 11a3 3 0 1 0-1.1-5.8M18 15h.5a3.5 3.5 0 0 1 3.5 3.5V20" /></svg>;
    case "inbox": return <svg {...common}><path d="M4 5h16l1 11-3 4H6l-3-4 1-11Z" /><path d="M3.5 15h5l1.5 2h4l1.5-2h5" /></svg>;
    case "chart": return <svg {...common}><path d="M4 19V5M4 19h17" /><path d="m7 15 4-4 3 2 5-7" /><path d="M16 6h3v3" /></svg>;
    case "settings": return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1a1.8 1.8 0 0 1-2.5 2.5l-.1-.1a1.8 1.8 0 0 0-3 .9v.2a1.8 1.8 0 0 1-3.6 0v-.2a1.8 1.8 0 0 0-3-.9l-.1.1a1.8 1.8 0 0 1-2.5-2.5l.1-.1a1.8 1.8 0 0 0-.9-3h-.2a1.8 1.8 0 0 1 0-3.6h.2a1.8 1.8 0 0 0 .9-3l-.1-.1a1.8 1.8 0 0 1 2.5-2.5l.1.1a1.8 1.8 0 0 0 3-.9v-.2a1.8 1.8 0 0 1 3.6 0v.2a1.8 1.8 0 0 0 3 .9l.1-.1a1.8 1.8 0 0 1 2.5 2.5l-.1.1a1.8 1.8 0 0 0 .9 3h.2a1.8 1.8 0 0 1 0 3.6h-.2a1.8 1.8 0 0 0-.9 3Z" /></svg>;
    case "mail": return <svg {...common}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></svg>;
    case "clock": return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></svg>;
    case "check": return <svg {...common}><path d="m5 12 4 4L19 6" /></svg>;
    case "search": return <svg {...common}><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></svg>;
    case "bell": return <svg {...common}><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" /></svg>;
    case "briefcase": return <svg {...common}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" /></svg>;
    default: return <svg {...common}><circle cx="12" cy="12" r="8" /></svg>;
  }
}

function GrassFallback() {
  return (
    <svg className="bc-grass-fallback" viewBox="0 0 1440 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="bcHillA" x1="0" x2="0.2" y1="0" y2="1"><stop offset="0" stopColor="#9bdc6c" /><stop offset="1" stopColor="#317e45" /></linearGradient>
        <linearGradient id="bcHillB" x1="0" x2="0.8" y1="0" y2="1"><stop offset="0" stopColor="#74c65b" /><stop offset="1" stopColor="#1e623e" /></linearGradient>
      </defs>
      <path d="M0 285C172 210 270 250 420 198c168-58 251 31 391-13 173-55 325-33 629 80v255H0Z" fill="url(#bcHillA)" />
      <path d="M0 350c160-73 291-28 430-54 196-37 251 55 405 4 182-60 340-17 605 56v164H0Z" fill="url(#bcHillB)" />
      <path d="M0 385c216-48 340 20 525-2 168-20 301-1 470-15 176-15 288 29 445 54v98H0Z" fill="#235c3d" />
      <g fill="none" stroke="#b5ed84" strokeWidth="2" strokeLinecap="round" opacity=".7">
        <path d="M95 375q-18-42-8-74m20 76q-1-38 17-62m94 28q-20-48-11-75m17 77q5-43 23-57m160 38q-18-40-9-68m25 70q4-43 20-61m110 65q-15-48-2-78m14 76q8-41 27-64m98 57q-14-47 2-77m15 78q8-42 26-58m120 39q-15-43-4-70m20 75q8-44 27-62m100 56q-11-42 4-72m15 73q6-40 24-57m105 46q-9-43 10-75m13 76q8-42 28-62m99 72q-8-41 10-73m12 74q12-43 30-60" />
      </g>
      <g fill="#f2a7d6">
        <circle cx="89" cy="298" r="5" /><circle cx="109" cy="311" r="4" /><circle cx="323" cy="255" r="5" /><circle cx="344" cy="268" r="4" /><circle cx="559" cy="275" r="5" /><circle cx="579" cy="286" r="4" /><circle cx="825" cy="251" r="5" /><circle cx="846" cy="266" r="4" /><circle cx="1085" cy="280" r="5" /><circle cx="1104" cy="293" r="4" /><circle cx="1324" cy="313" r="5" /><circle cx="1343" cy="325" r="4" />
      </g>
    </svg>
  );
}

function HeroGrass() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement?.parentElement;
    if (!canvas || !host) return;

    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) return;

    const vertex = "attribute vec2 a_position; varying vec2 v_uv; void main(){ v_uv=vec2((a_position.x+1.0)*0.5, 1.0-(a_position.y+1.0)*0.5); gl_Position=vec4(a_position,0.0,1.0); }";
    const fragment = "precision mediump float; varying vec2 v_uv; uniform sampler2D u_image; void main(){ vec4 c=texture2D(u_image,v_uv); float d=c.b-max(c.r,c.g); float a=1.0-smoothstep(0.05,0.26,d); c.b=min(c.b,max(c.r,c.g)+0.02); gl_FragColor=vec4(c.rgb*a,a); }";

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

    const vs = compile(gl.VERTEX_SHADER, vertex);
    const fs = compile(gl.FRAGMENT_SHADER, fragment);
    if (!vs || !fs) return;
    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const texture = gl.createTexture();
    if (!texture) return;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(program, "u_image"), 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const still = new Image();
    still.crossOrigin = "anonymous";
    still.src = HILLS_STILL;
    const video = document.createElement("video");
    video.crossOrigin = "anonymous";
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.src = HILLS_VIDEO;
    video.load();

    let ready = false;
    let raf = 0;
    let lastFrame = 0;
    let failed = false;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(rect.width * ratio));
      canvas.height = Math.max(1, Math.round(rect.height * ratio));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const drawSource = (source: TexImageSource) => {
      try {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        ready = true;
      } catch {
        failed = true;
        canvas.style.opacity = "0";
      }
    };

    still.onload = () => {
      resize();
      drawSource(still);
    };

    const render = (time: number) => {
      if (time - lastFrame > 35 && !failed) {
        lastFrame = time;
        if (!reducedMotion && video.readyState >= 2) drawSource(video);
        else if (!ready && still.complete && still.naturalWidth) drawSource(still);
      }
      raf = window.requestAnimationFrame(render);
    };

    const onPointerMove = (event: PointerEvent | globalThis.PointerEvent) => {
      if (reducedMotion || video.readyState < 2 || video.seeking) return;
      const rect = host.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      const targetTime = progress * 5.04;
      if (Math.abs(video.currentTime - targetTime) > 0.13) {
        try { video.currentTime = targetTime; } catch { /* keep the still fallback */ }
      }
    };

    host.addEventListener("pointermove", onPointerMove);
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    raf = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(raf);
      host.removeEventListener("pointermove", onPointerMove);
      observer.disconnect();
      video.pause();
      video.removeAttribute("src");
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, []);

  return (
    <div className="bc-grass-layer" aria-hidden="true">
      <GrassFallback />
      <canvas ref={canvasRef} className="bc-grass-canvas" />
    </div>
  );
}

const sampleInvoices = [
  { id: "INV-2048", customer: "Northstar Studio", amount: "$2,400", due: "Dec 07", age: "9 days overdue", status: "Overdue", initials: "NS" },
  { id: "INV-2051", customer: "Brightside Media", amount: "$1,800", due: "Dec 12", age: "4 days overdue", status: "Promise to pay", initials: "BM" },
  { id: "INV-2056", customer: "Kite & Co.", amount: "$950", due: "Dec 19", age: "Due in 3 days", status: "Upcoming", initials: "KC" },
];

function DashboardPreview() {
  const [activeFilter, setActiveFilter] = useState("All");
  const [ledgerQuery, setLedgerQuery] = useState("Who should I follow up with today?");
  const [showAnswer, setShowAnswer] = useState(false);
  const rows = sampleInvoices.filter((item) => {
    if (activeFilter === "Overdue") return item.status === "Overdue";
    if (activeFilter === "Promises") return item.status === "Promise to pay";
    return true;
  });

  return (
    <div className="bc-dashboard-shell">
      <div className="bc-dashboard">
        <aside className="bc-dash-sidebar">
          <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-5">
            <Mark dark />
            <span className="text-[15px] font-semibold tracking-tight text-slate-900">BillChaser</span>
          </div>
          <div className="mx-3 mt-5 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] text-slate-400"><Glyph name="search" size={13} /> Search workspace</div>
          <p className="mb-2 mt-7 px-5 text-[9px] font-bold tracking-[.16em] text-slate-400">WORKSPACE</p>
          {[
            ["chart", "Overview"], ["file", "Invoices"], ["users", "Customers"], ["inbox", "Collections"], ["clock", "Reminders"], ["chart", "Forecast"],
          ].map(([icon, label]) => (
            <div key={label} className={"mx-2 flex items-center gap-3 rounded-lg px-3 py-2.5 text-[11px] " + (label === "Overview" ? "bg-blue-50 font-semibold text-blue-700" : "text-slate-500")}>
              <Glyph name={icon} size={15} /> {label}
            </div>
          ))}
          <div className="mx-4 mt-8 rounded-xl bg-slate-50 p-3">
            <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-700"><Glyph name="sparkles" size={13} /> AI assistant</div>
            <p className="mt-1 text-[9px] leading-4 text-slate-400">Your collection desk is ready.</p>
          </div>
        </aside>

        <div className="min-w-0 flex-1 bg-[#f7f8fb]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3.5">
            <div className="text-[10px] text-slate-400">Workspace <span className="px-1">/</span> <b className="font-semibold text-slate-700">Overview</b></div>
            <div className="flex items-center gap-2">
              <span className="hidden rounded-full bg-violet-50 px-3 py-1.5 text-[9px] font-semibold text-violet-600 sm:inline-flex"><Glyph name="sparkles" size={11} /> AI insights</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#dce8ff] text-[9px] font-bold text-blue-700">A</span>
            </div>
          </div>
          <div className="p-4 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div><p className="text-[9px] font-semibold uppercase tracking-[.15em] text-slate-400">Tuesday, December 16</p><h3 className="mt-1 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Good morning, Alex.</h3><p className="mt-1 text-[10px] text-slate-500">Here is your receivables at a glance.</p></div>
              <span className="rounded-lg bg-slate-900 px-3 py-2 text-[9px] font-semibold text-white">+ Add invoice</span>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2 xl:grid-cols-4">
              {[
                ["Outstanding", "$48,250", "12 open invoices", "text-slate-900"],
                ["Overdue", "$12,800", "4 need attention", "text-rose-600"],
                ["Collected", "$32,600", "This month", "text-emerald-600"],
                ["Expected · 7 days", "$8,450", "Based on history", "text-blue-700"],
              ].map(([label, value, note, color]) => (
                <div key={label} className="rounded-xl border border-slate-200 bg-white p-3 shadow-[0_2px_8px_rgba(15,23,42,.025)]">
                  <p className="text-[9px] text-slate-400">{label}</p><p className={"mt-2 text-lg font-semibold tracking-tight " + color}>{value}</p><p className="mt-1 text-[8px] text-slate-400">{note}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 grid gap-3 xl:grid-cols-[1.35fr_.85fr]">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3 py-3">
                  <div><p className="text-[11px] font-semibold text-slate-800">Collection priorities</p><p className="mt-0.5 text-[8px] text-slate-400">Invoices that need your attention</p></div>
                  <span className="rounded-full bg-amber-50 px-2 py-1 text-[8px] font-semibold text-amber-700">3 suggested actions</span>
                </div>
                <div className="flex gap-1 px-3 pt-2">
                  {["All", "Overdue", "Promises"].map((filter) => <button key={filter} onClick={() => setActiveFilter(filter)} className={"rounded-md px-2 py-1.5 text-[8px] font-semibold " + (activeFilter === filter ? "bg-blue-50 text-blue-700" : "text-slate-400 hover:bg-slate-50")}>{filter}</button>)}
                </div>
                <div className="divide-y divide-slate-100">
                  {rows.map((invoice) => (
                    <div key={invoice.id} className="flex items-center justify-between gap-2 px-3 py-3">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[8px] font-bold text-slate-600">{invoice.initials}</span>
                        <div className="min-w-0"><p className="truncate text-[9px] font-semibold text-slate-800">{invoice.customer}</p><p className="text-[8px] text-slate-400">{invoice.id} · {invoice.age}</p></div>
                      </div>
                      <div className="shrink-0 text-right"><p className="text-[9px] font-semibold text-slate-800">{invoice.amount}</p><p className={"text-[8px] " + (invoice.status === "Overdue" ? "text-rose-500" : "text-amber-600")}>{invoice.status}</p></div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-violet-100 bg-gradient-to-br from-white to-violet-50/70 p-3">
                <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-800"><span className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-100 text-violet-600"><Glyph name="sparkles" size={13} /></span> Ask Your Ledger</div>
                <p className="mt-2 text-[8px] leading-4 text-slate-500">Ask a question about your receivables in plain English.</p>
                <input value={ledgerQuery} onChange={(event) => { setLedgerQuery(event.target.value); setShowAnswer(false); }} className="mt-3 w-full rounded-lg border border-violet-100 bg-white px-2.5 py-2 text-[8px] text-slate-600 outline-none focus:border-violet-300" aria-label="Ask Your Ledger question" />
                <button onClick={() => setShowAnswer(true)} className="mt-2 flex w-full items-center justify-center gap-1 rounded-lg bg-violet-600 px-3 py-2 text-[8px] font-semibold text-white transition hover:bg-violet-700"><Glyph name="sparkles" size={11} /> Ask BillChaser</button>
                {showAnswer && <div className="mt-3 rounded-lg bg-white p-2 text-[8px] leading-4 text-slate-600 shadow-sm"><b className="text-violet-700">Suggested next step</b><br />Review Northstar Studio's $2,400 overdue invoice first. It is 9 days late and has no recorded payment promise.</div>}
                <p className="mt-2 text-[7px] text-slate-400">Preview only · Sample workspace data</p>
              </div>
            </div>
            <p className="mt-3 text-center text-[8px] text-slate-400">Interactive product preview · Illustrative figures, not live financial data</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function UseCaseCard({
  kind,
  title,
  description,
  wide = false,
}: {
  kind: "capture" | "reply" | "forecast";
  title: string;
  description: string;
  wide?: boolean;
}) {
  const onMove = (event: PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    event.currentTarget.style.setProperty("--mx", x + "%");
    event.currentTarget.style.setProperty("--my", y + "%");
  };

  return (
    <article onPointerMove={onMove} className={"bc-use-card bc-card-" + kind + (wide ? " bc-use-card-wide" : "")}>
      <div className="bc-card-ambient" />
      <div className="bc-card-copy">
        <span className="bc-card-kicker">{kind === "capture" ? "01 / ZERO-ENTRY" : kind === "reply" ? "02 / CUSTOMER CONTEXT" : "03 / SMART FORECAST"}</span>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>

      {kind === "capture" && (
        <div className="bc-scene-capture">
          <div className="bc-mail-orbit"><span><Glyph name="mail" size={26} /></span><i /><i /><i /></div>
          <div className="bc-parser-card">
            <div className="flex items-center gap-2"><span className="bc-file-chip"><Glyph name="file" size={13} /></span><div><b>Invoice detected</b><small>Forwarded email · just now</small></div><span className="bc-verified"><Glyph name="check" size={12} /></span></div>
            <div className="bc-parser-fields"><span>Client <b>Northstar Studio</b></span><span>Invoice <b>INV-2048</b></span><span>Amount <b>$2,400.00</b></span><span>Due date <b>Dec 07, 2026</b></span></div>
            <div className="bc-parser-progress"><span /></div>
            <small className="bc-parser-note">AI extraction complete · Ready to review</small>
          </div>
          <div className="bc-grass-photo" style={{ backgroundImage: "url(" + CARD_HILL + ")" }} />
        </div>
      )}

      {kind === "reply" && (
        <div className="bc-scene-reply">
          <div className="bc-reply-thread">
            <div className="bc-reply-top"><span className="bc-avatar">NS</span><div><b>Northstar Studio</b><small>Re: Invoice INV-2048</small></div><span className="bc-reply-pill">New reply</span></div>
            <blockquote>“We can process the payment this Friday. Thanks for the reminder.”</blockquote>
            <div className="bc-reply-analysis"><span className="bc-intent-dot" /><div><b>Promise to pay</b><small>AI detected a payment commitment for Friday.</small></div><span className="bc-paused">Chasing paused</span></div>
            <div className="bc-reply-draft"><span>Suggested reply</span><p>“Thanks for confirming. We’ll look out for the payment on Friday.”</p><b>Review & approve <Glyph name="arrow" size={12} /></b></div>
          </div>
          <div className="bc-grass-photo" style={{ backgroundImage: "url(" + CARD_HILL + ")" }} />
        </div>
      )}

      {kind === "forecast" && (
        <div className="bc-scene-forecast">
          <div className="bc-forecast-stat"><span>Expected collections</span><b>$18,420</b><small><em>+18%</em> next 14 days vs. previous period</small></div>
          <div className="bc-forecast-chart">
            <div className="bc-chart-labels"><span>DEC 16</span><span>DEC 20</span><span>DEC 24</span><span>DEC 30</span></div>
            <svg viewBox="0 0 620 190" preserveAspectRatio="none" aria-label="Illustrative expected collections chart">
              <defs><linearGradient id="bcChartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#a8f0bb" stopOpacity=".32" /><stop offset="1" stopColor="#a8f0bb" stopOpacity="0" /></linearGradient></defs>
              <path d="M0 145 C55 138 64 110 120 118 S206 95 250 105 S318 70 365 83 S455 42 490 56 S555 22 620 26 V190 H0Z" fill="url(#bcChartFill)" />
              <path d="M0 145 C55 138 64 110 120 118 S206 95 250 105 S318 70 365 83 S455 42 490 56 S555 22 620 26" fill="none" stroke="#b8f3c7" strokeWidth="3" />
              <path d="M365 83V190" stroke="#ffffff" strokeDasharray="5 6" opacity=".65" />
              <circle cx="365" cy="83" r="6" fill="#fff4d4" stroke="#fff" strokeWidth="3" />
            </svg>
            <div className="bc-forecast-tip"><b>$4,250</b><small>Expected Dec 24</small></div>
          </div>
          <div className="bc-grass-close" style={{ backgroundImage: "url(" + CARD_GRASS + ")" }} />
        </div>
      )}
      <div className="bc-card-bottom-glow" />
    </article>
  );
}

export default function MarketingHome() {
  const heroRef = useRef<HTMLElement | null>(null);
  const dashboardRef = useRef<HTMLDivElement | null>(null);
  const [cookieVisible, setCookieVisible] = useState(true);

  useEffect(() => {
    const savedChoice = window.localStorage.getItem("billchaser_cookie_choice");
    if (savedChoice) setCookieVisible(false);
  }, []);

  useEffect(() => {
    const hero = heroRef.current;
    const dashboard = dashboardRef.current;
    if (!hero || !dashboard) return;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frame = 0;
    let active = true;

    const onMove = (event: globalThis.PointerEvent) => {
      const rect = hero.getBoundingClientRect();
      targetX = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2));
      targetY = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2));
      hero.style.setProperty("--cursor-x", String((targetX + 1) / 2));
      hero.style.setProperty("--cursor-y", String((targetY + 1) / 2));
    };
    const onLeave = () => { targetX = 0; targetY = 0; };

    const animate = () => {
      if (!active) return;
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      dashboard.style.transform =
        "perspective(1500px) rotateX(" + (-currentY * 2.6) + "deg) rotateY(" + (currentX * 3.1) + "deg) translateY(" + (-Math.max(0, -currentY) * 7) + "px)";
      hero.style.setProperty("--grass-parallax-x", (currentX * -12) + "px");
      hero.style.setProperty("--grass-parallax-y", (currentY * -5) + "px");
      frame = window.requestAnimationFrame(animate);
    };

    hero.addEventListener("pointermove", onMove);
    hero.addEventListener("pointerleave", onLeave);
    frame = window.requestAnimationFrame(animate);
    return () => {
      active = false;
      window.cancelAnimationFrame(frame);
      hero.removeEventListener("pointermove", onMove);
      hero.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  function chooseCookiePreference(choice: "accepted" | "essential") {
    window.localStorage.setItem("billchaser_cookie_choice", choice);
    window.dispatchEvent(new Event("billchaser-consent-changed"));
    setCookieVisible(false);
  }

  function openCookieSettings() {
    window.localStorage.removeItem("billchaser_cookie_choice");
    window.dispatchEvent(new Event("billchaser-consent-changed"));
    setCookieVisible(true);
  }

  return (
    <main className="bc-site">
      <section ref={heroRef} className="bc-hero" id="top">
        <div className="bc-hero-shine" />
        <header className="bc-nav">
          <Link href="/" className="bc-brand"><Mark /><span>BillChaser<span className="bc-brand-dot">.</span></span></Link>
          <nav className="bc-nav-links" aria-label="Main navigation">
            <a href="#product">Product</a><a href="#use-cases">Use cases</a><a href="#how-it-works">How it works</a><Link href="/pricing">Pricing</Link>
          </nav>
          <div className="bc-nav-actions">
            <Link href="/login" className="bc-login">Login</Link>
            <Link href="/signup" className="bc-start">Get started <Glyph name="arrow" size={15} /></Link>
          </div>
        </header>

        <div className="bc-hero-copy">
          <div className="bc-trust-pill"><span><Glyph name="sparkles" size={14} /></span> AI-POWERED ACCOUNTS RECEIVABLE</div>
          <h1>Get paid faster.<br /><em>Without the chase.</em></h1>
          <p>BillChaser brings invoice capture, customer conversations and intelligent follow-ups together — so you can focus on running your business.</p>
          <div className="bc-hero-actions">
            <Link href="/signup" className="bc-primary-cta">Start your 7-day free trial <Glyph name="arrow" size={16} /></Link>
            <a href="#product" className="bc-tour-link"><span>▶</span> Explore the product</a>
          </div>
          <div className="bc-hero-proof"><span><Glyph name="check" size={13} /> No manual chasing</span><span><Glyph name="check" size={13} /> Human-approved AI</span><span><Glyph name="check" size={13} /> Built for B2B teams</span></div>
        </div>

        <div className="bc-dashboard-stage" id="product">
          <div className="bc-dashboard-tilt" ref={dashboardRef}>
            <DashboardPreview />
          </div>
          <div className="bc-dashboard-caption"><span className="bc-live-dot" /> YOUR RECEIVABLES, IN ONE PLACE</div>
        </div>

        <div className="bc-grass-wrap"><HeroGrass /></div>

        <div className="bc-hero-foot">
          <span>MADE FOR TEAMS THAT BILL OTHER BUSINESSES</span>
          <div className="bc-audience-list"><b>AGENCIES</b><i /> <b>CONSULTANTS</b><i /> <b>CREATIVE STUDIOS</b><i /> <b>B2B SERVICES</b></div>
        </div>
      </section>

      <section className="bc-intro" id="how-it-works">
        <div className="bc-section-tag"><span><Glyph name="sparkles" size={16} /></span> THE COLLECTION WORKFLOW</div>
        <div className="bc-intro-grid">
          <h2>From invoice<br />to <em>income.</em></h2>
          <p>Collect receivables with less admin. BillChaser captures invoices, understands the conversation and helps your team take the right next step.</p>
        </div>
        <div className="bc-steps">
          <div><span>01</span><Glyph name="inbox" size={22} /><b>Capture invoices</b><p>Forward an invoice, upload a PDF or connect your existing tools. No duplicate data entry.</p></div>
          <div><span>02</span><Glyph name="sparkles" size={22} /><b>Understand context</b><p>AI reads customer replies, recognises promises and flags disputes before the next follow-up.</p></div>
          <div><span>03</span><Glyph name="check" size={22} /><b>Collect with control</b><p>Get a recommended next action, approve messages and reconcile verified payments.</p></div>
        </div>
      </section>

      <section className="bc-use-cases" id="use-cases">
        <div className="bc-use-heading">
          <div><div className="bc-section-tag bc-section-tag-light"><span><Glyph name="sparkles" size={15} /></span> WHAT BILLCHASER DOES</div><h2>One calmer way<br />to manage <em>cash flow.</em></h2></div>
          <p>Everything your team needs to stay on top of outstanding invoices — without living in spreadsheets and inboxes.</p>
        </div>
        <div className="bc-use-grid">
          <UseCaseCard kind="capture" title="Invoice capture, minus the admin." description="BCC or forward invoices to your workspace. AI extracts the details, checks for duplicates and prepares the follow-up." />
          <UseCaseCard kind="reply" title="Every reply gets understood." description="Recognise payment promises, disputes and requests for information. Pause the chase and keep the relationship human." />
          <UseCaseCard kind="forecast" wide title="Know what money is likely to arrive — and when." description="Learn how each customer actually pays, spot late-payment patterns and build a more realistic expected-collections calendar." />
        </div>
      </section>

      <section className="bc-control">
        <div className="bc-control-orb"><Glyph name="sparkles" size={27} /></div>
        <div className="bc-control-copy"><span>YOUR AI COLLECTIONS COPILOT</span><h2>A smarter next step.<br /><em>You stay in control.</em></h2><p>Ask your ledger who owes you money, what needs attention or how to follow up. BillChaser prepares the context and a draft — you decide what gets sent.</p><Link href="/signup" className="bc-dark-cta">Meet your collections copilot <Glyph name="arrow" size={16} /></Link></div>
        <div className="bc-control-demo">
          <div className="bc-demo-window">
            <div className="bc-demo-head"><span className="bc-mini-mark"><Glyph name="sparkles" size={13} /></span><b>Ask Your Ledger</b><small>COLLECTIONS COPILOT</small></div>
            <div className="bc-demo-question">“Which clients should I follow up with today?”</div>
            <div className="bc-demo-answer"><b>3 accounts need attention</b><div><span>Northstar Studio</span><strong>$2,400 · 9 days overdue</strong></div><div><span>Brightside Media</span><strong>$1,800 · promise due Friday</strong></div><div><span>Kite & Co.</span><strong>$950 · due in 3 days</strong></div></div>
            <div className="bc-demo-recommend"><Glyph name="sparkles" size={13} /> Start with Northstar Studio — no reply has been recorded yet.</div>
          </div>
          <div className="bc-control-decoration"><i /><i /><i /><i /><i /></div>
        </div>
      </section>

      <section className="bc-pricing-strip" id="pricing">
        <div><span>STRAIGHTFORWARD PRICING</span><h2>Start small.<br /><em>Collect smarter.</em></h2><p>Try BillChaser for 7 days, then choose the plan that suits your business.</p></div>
        <div className="bc-pricing-card"><div className="bc-pricing-top"><b>BillChaser plans</b><span>7-day free trial</span></div><div className="bc-pricing-plans"><div><small>MONTHLY</small><strong>$5</strong><span>per month</span></div><div><small>ANNUAL</small><strong>$50</strong><span>per year</span><em>Save vs. monthly</em></div></div><p>One trial per account. Payment method required at checkout; renews after the trial unless cancelled.</p><Link href="/pricing" className="bc-price-button">Explore plans <Glyph name="arrow" size={15} /></Link></div>
      </section>

      <section className="bc-final-cta">
        <span>LESS ADMIN. BETTER COLLECTIONS.</span>
        <h2>Make every invoice<br /><em>easier to collect.</em></h2>
        <p>Give your receivables a little more intelligence.</p>
        <Link href="/signup" className="bc-primary-cta">Get started with BillChaser <Glyph name="arrow" size={16} /></Link>
      </section>

      <footer className="bc-footer">
        <div className="bc-footer-main"><Link href="/" className="bc-brand"><Mark /><span>BillChaser<span className="bc-brand-dot">.</span></span></Link><span>AI accounts receivable, with a human in control.</span><div><Link href="/pricing">Pricing</Link><Link href="/login">Login</Link><Link href="/signup">Sign up</Link></div></div>
        <div className="bc-footer-bottom"><span>© 2026 BillChaser. All rights reserved.</span><button type="button" onClick={openCookieSettings}>Cookie settings</button><a href="https://mail.google.com/mail/?view=cm&fs=1&to=harshchaurasia076%40gmail.com&su=BillChaser%20Inquiry" target="_blank" rel="noopener noreferrer">Contact founder</a></div>
      </footer>

      {cookieVisible && (
        <div className="bc-cookie">
          <p>We use essential cookies to keep you signed in and remember your preferences. See our cookie policy for details.</p>
          <div><button onClick={() => chooseCookiePreference("essential")}>Essential only</button><button onClick={() => chooseCookiePreference("accepted")}>Accept</button></div>
        </div>
      )}
    </main>
  );
}
