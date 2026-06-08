"use client";

import { useState, useEffect, useRef } from "react";
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis,
  Tooltip, ResponsiveContainer, AreaChart, Area
} from "recharts";

// ─── DESIGN TOKENS ────────────────────────────────────────────────────────────
const T = {
  bg: "#070A0F",
  surface: "#0D1117",
  surfaceHover: "#161B22",
  border: "#21262D",
  borderSubtle: "#161B22",
  text: "#E6EDF3",
  textMuted: "#7D8590",
  textDim: "#484F58",
  accent: "#F78166",
  accentBlue: "#79C0FF",
  accentGreen: "#56D364",
  accentYellow: "#E3B341",
  accentPurple: "#BC8CFF",
  critical: "#F85149",
  warning: "#D29922",
  suggestion: "#388BFD",
  fontMono: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
  fontSans: "'Geist', 'Inter', system-ui, sans-serif",
};

// ─── DATA ─────────────────────────────────────────────────────────────────────
const TREND = [
  { w: "W1", r: 28, b: 12, s: 4 }, { w: "W2", r: 45, b: 19, s: 7 },
  { w: "W3", r: 39, b: 16, s: 5 }, { w: "W4", r: 62, b: 28, s: 11 },
  { w: "W5", r: 74, b: 31, s: 14 }, { w: "W6", r: 91, b: 38, s: 18 },
  { w: "W7", r: 83, b: 34, s: 15 }, { w: "W8", r: 110, b: 44, s: 22 },
];

const PRS = [
  {
    id: 1, num: 47, repo: "srl500/AviAlert", branch: "feat/ADS Data Scanner",
    title: "Integrate Data scanner supply-chain vulnerability scanner",
    author: "SRL500", avatar: "S", time: "4m 32s", status: "REQUEST_CHANGES",
    critical: 2, warnings: 4, suggestions: 7,
    risk: 87, files: 14, additions: 342, deletions: 89,
    agents: ["BUG", "SEC", "PERF", "ARCH"],
    findings: [
      { sev: "critical", agent: "SEC", file: "scanner/parser.py", line: 142, msg: "Unsanitized user input passed directly to subprocess.run() — potential command injection." },
      { sev: "critical", agent: "BUG", file: "core/pipeline.py", line: 67, msg: "Race condition: shared mutable state accessed across async tasks without locking." },
      { sev: "warning", agent: "PERF", file: "scanner/parser.py", line: 201, msg: "N+1 query pattern inside loop — database hit per iteration." },
      { sev: "warning", agent: "ARCH", file: "core/pipeline.py", line: 23, msg: "Direct database access from controller layer violates separation of concerns." },
    ],
  },
  {
    id: 2, num: 203, repo: "team/backend-api", branch: "refactor/jwt-auth",
    title: "Migrate session auth to stateless JWT with refresh tokens",
    author: "Jai-s", avatar: "T", time: "2m 11s", status: "APPROVE",
    critical: 0, warnings: 1, suggestions: 3,
    risk: 22, files: 6, additions: 187, deletions: 241,
    agents: ["BUG", "SEC"],
    findings: [
      { sev: "warning", agent: "SEC", file: "auth/tokens.py", line: 88, msg: "JWT secret loaded from env but not validated for minimum entropy at startup." },
    ],
  },
  {
    id: 3, num: 89, repo: "team/frontend", branch: "feat/analytics-dashboard",
    title: "Add real-time analytics dashboard with Recharts",
    author: "Jack-j", avatar: "R", time: "1m 58s", status: "COMMENT",
    critical: 0, warnings: 2, suggestions: 5,
    risk: 41, files: 9, additions: 523, deletions: 34,
    agents: ["QUAL", "PERF"],
    findings: [],
  },
  {
    id: 4, num: 34, repo: "team/ml-service", branch: "fix/bilstm-pipeline",
    title: "Fix BiLSTM training data pipeline memory overflow",
    author: "Shree-s", avatar: "A", time: "3m 01s", status: "APPROVE",
    critical: 0, warnings: 0, suggestions: 2,
    risk: 11, files: 3, additions: 67, deletions: 112,
    agents: ["BUG", "PERF"],
    findings: [],
  },
];

const AGENTS = [
  { id: "BUG", label: "Bug Hunter", findings: 412, color: T.accent },
  { id: "SEC", label: "Security Auditor", findings: 89, color: T.critical },
  { id: "PERF", label: "Perf Engineer", findings: 234, color: T.accentYellow },
  { id: "ARCH", label: "Arch Reviewer", findings: 156, color: T.accentBlue },
  { id: "QUAL", label: "Quality Expert", findings: 352, color: T.accentGreen },
  { id: "DOC", label: "Doc Reviewer", findings: 98, color: T.accentPurple },
  { id: "TEST", label: "Test Reviewer", findings: 203, color: "#58A6FF" },
];

const REPOS = [
  { name: "srl500/AviAlert", lang: "Python", prs: 47, issues: 312, health: 73, lastReview: "4m ago" },
  { name: "team/backend-api", lang: "Python", prs: 203, issues: 89, health: 91, lastReview: "2m ago" },
  { name: "team/frontend", lang: "TypeScript", prs: 89, issues: 145, health: 84, lastReview: "12m ago" },
  { name: "team/ml-service", lang: "Python", prs: 34, issues: 67, health: 96, lastReview: "3m ago" },
];

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const STATUS = {
  REQUEST_CHANGES: { label: "Changes Requested", color: T.critical, glyph: "✕" },
  APPROVE: { label: "Approved", color: T.accentGreen, glyph: "✓" },
  COMMENT: { label: "Reviewed", color: T.accentYellow, glyph: "◆" },
};

const SEV_COLOR: Record<string, string> = {
  critical: T.critical,
  warning: T.accentYellow,
  suggestion: T.suggestion,
};

function RiskBar({ value }: { value: number }) {
  const color = value > 70 ? T.critical : value > 40 ? T.accentYellow : T.accentGreen;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ flex: 1, height: 3, background: T.border, borderRadius: 2, overflow: "hidden" }}>
        <div style={{ width: `${value}%`, height: "100%", background: color, borderRadius: 2, transition: "width 0.8s cubic-bezier(0.16,1,0.3,1)" }} />
      </div>
      <span style={{ fontFamily: T.fontMono, fontSize: 11, color, minWidth: 28, textAlign: "right" }}>{value}</span>
    </div>
  );
}

function Chip({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center",
      padding: "2px 6px", borderRadius: 4,
      background: color + "18", border: `1px solid ${color}30`,
      color, fontSize: 10, fontFamily: T.fontMono, fontWeight: 600, letterSpacing: "0.04em",
    }}>{children}</span>
  );
}

function Avatar({ char, color = T.accentBlue }: { char: string; color?: string }) {
  return (
    <div style={{
      width: 24, height: 24, borderRadius: 6, background: color + "22",
      border: `1px solid ${color}40`, display: "flex", alignItems: "center",
      justifyContent: "center", fontSize: 10, fontWeight: 700,
      color, fontFamily: T.fontMono, flexShrink: 0,
    }}>{char}</div>
  );
}

function StatBlock({ label, value, delta, color = T.text }: { label: string; value: string | number; delta?: string; color?: string }) {
  return (
    <div>
      <div style={{ fontSize: 11, color: T.textMuted, fontFamily: T.fontMono, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 700, color, fontFamily: T.fontMono, lineHeight: 1 }}>{value}</div>
      {delta && <div style={{ fontSize: 11, color: T.textMuted, marginTop: 3, fontFamily: T.fontMono }}>{delta}</div>}
    </div>
  );
}

const customTip = {
  background: T.surface,
  border: `1px solid ${T.border}`,
  borderRadius: 6,
  color: T.text,
  fontSize: 11,
  fontFamily: T.fontMono,
  padding: "6px 10px",
};

// ─── SIDEBAR ──────────────────────────────────────────────────────────────────
const NAV = [
  { id: "Dashboard", icon: "⬡", label: "Overview" },
  { id: "Pull Requests", icon: "⌥", label: "Pull Requests" },
  { id: "Repositories", icon: "◫", label: "Repositories" },
  { id: "Analytics", icon: "◈", label: "Analytics" },
  { id: "Settings", icon: "⚙", label: "Settings" },
];

function Sidebar({ active, setActive, pulse }: { active: string; setActive: (s: string) => void; pulse: boolean }) {
  return (
    <div style={{
      position: "fixed", left: 0, top: 0, bottom: 0, width: 200,
      background: T.bg,
      borderRight: `1px solid ${T.border}`,
      display: "flex", flexDirection: "column",
      zIndex: 50,
    }}>
      {/* Logo */}
      <div style={{ padding: "20px 16px 16px", borderBottom: `1px solid ${T.borderSubtle}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 28, height: 28, borderRadius: 6,
            background: T.accent + "18", border: `1px solid ${T.accent}30`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 13, flexShrink: 0,
          }}>⬡</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: T.text, fontFamily: T.fontMono, lineHeight: 1 }}>reviewbot</div>
            <div style={{ fontSize: 10, color: T.textDim, fontFamily: T.fontMono, marginTop: 2 }}>v1.0 · engineering</div>
          </div>
        </div>
      </div>

      {/* Status */}
      <div style={{ padding: "10px 16px", borderBottom: `1px solid ${T.borderSubtle}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <div style={{
            width: 6, height: 6, borderRadius: "50%",
            background: pulse ? T.accentGreen : "#2ea043",
            boxShadow: pulse ? `0 0 6px ${T.accentGreen}` : "none",
            transition: "all 0.6s",
          }} />
          <span style={{ fontSize: 11, color: T.textMuted, fontFamily: T.fontMono }}>4 workers · 3 queued</span>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ padding: "8px 8px", flex: 1 }}>
        {NAV.map(item => (
          <button key={item.id} onClick={() => setActive(item.id)} style={{
            display: "flex", alignItems: "center", gap: 9,
            width: "100%", padding: "7px 10px", borderRadius: 6, marginBottom: 1,
            background: active === item.id ? T.surfaceHover : "transparent",
            border: active === item.id ? `1px solid ${T.border}` : "1px solid transparent",
            color: active === item.id ? T.text : T.textMuted,
            cursor: "pointer", fontFamily: T.fontMono, fontSize: 12,
            transition: "all 0.15s", textAlign: "left",
          }}>
            <span style={{ fontSize: 12, opacity: 0.7, width: 14 }}>{item.icon}</span>
            {item.label}
            {active === item.id && (
              <div style={{ marginLeft: "auto", width: 4, height: 4, borderRadius: "50%", background: T.accent }} />
            )}
          </button>
        ))}
      </nav>

      {/* Month summary */}
      <div style={{ padding: "12px 16px", borderTop: `1px solid ${T.borderSubtle}` }}>
        <div style={{ fontSize: 10, color: T.textDim, fontFamily: T.fontMono, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 8 }}>June 2026</div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: T.accentBlue, fontFamily: T.fontMono }}>312</div>
            <div style={{ fontSize: 10, color: T.textDim, fontFamily: T.fontMono }}>prs</div>
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: T.accent, fontFamily: T.fontMono }}>1.2k</div>
            <div style={{ fontSize: 10, color: T.textDim, fontFamily: T.fontMono }}>issues</div>
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: T.accentGreen, fontFamily: T.fontMono }}>74%</div>
            <div style={{ fontSize: 10, color: T.textDim, fontFamily: T.fontMono }}>fixed</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── PR ROW ───────────────────────────────────────────────────────────────────
function PRRow({ pr, onClick, selected }: { pr: typeof PRS[0]; onClick: () => void; selected: boolean }) {
  const [hovered, setHovered] = useState(false);
  const s = STATUS[pr.status as keyof typeof STATUS];

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        padding: "14px 20px",
        borderBottom: `1px solid ${T.borderSubtle}`,
        background: selected ? T.surfaceHover : hovered ? "#0D1117" : "transparent",
        cursor: "pointer",
        transition: "background 0.1s",
        borderLeft: selected ? `2px solid ${T.accent}` : "2px solid transparent",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <Avatar char={pr.avatar} color={s.color} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3, flexWrap: "wrap" }}>
            <span style={{ fontFamily: T.fontMono, fontSize: 10, color: T.textDim }}>
              {pr.repo}
            </span>
            <span style={{ fontFamily: T.fontMono, fontSize: 10, color: T.textDim }}>#{pr.num}</span>
            <Chip color={s.color}>{s.glyph} {s.label}</Chip>
          </div>
          <div style={{ fontSize: 13, fontWeight: 500, color: T.text, marginBottom: 4, lineHeight: 1.4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontFamily: T.fontSans }}>
            {pr.title}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 11, color: T.textMuted, fontFamily: T.fontMono }}>
              {pr.branch}
            </span>
            <span style={{ fontSize: 11, color: T.textMuted, fontFamily: T.fontMono }}>
              <span style={{ color: T.accentGreen }}>+{pr.additions}</span>
              {" "}
              <span style={{ color: T.critical }}>-{pr.deletions}</span>
              {" "}· {pr.files}f
            </span>
            <span style={{ fontSize: 11, color: T.textMuted, fontFamily: T.fontMono }}>{pr.time}</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, flexShrink: 0 }}>
          <div style={{ display: "flex", gap: 8, fontSize: 11, fontFamily: T.fontMono }}>
            {pr.critical > 0 && <span style={{ color: T.critical }}>✕ {pr.critical}</span>}
            {pr.warnings > 0 && <span style={{ color: T.accentYellow }}>△ {pr.warnings}</span>}
            {pr.suggestions > 0 && <span style={{ color: T.suggestion }}>· {pr.suggestions}</span>}
          </div>
          <div style={{ width: 80 }}>
            <RiskBar value={pr.risk} />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── PR DETAIL PANEL ──────────────────────────────────────────────────────────
function PRDetail({ pr }: { pr: typeof PRS[0] }) {
  return (
    <div style={{ height: "100%", overflow: "auto", padding: "24px" }}>
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
          <span style={{ fontFamily: T.fontMono, fontSize: 11, color: T.textMuted }}>{pr.repo}</span>
          <span style={{ fontFamily: T.fontMono, fontSize: 11, color: T.textDim }}>#{pr.num}</span>
        </div>
        <h2 style={{ fontSize: 16, fontWeight: 600, color: T.text, fontFamily: T.fontSans, lineHeight: 1.4, marginBottom: 12 }}>
          {pr.title}
        </h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {pr.agents.map(a => <Chip key={a} color={T.accentBlue}>{a}</Chip>)}
        </div>
      </div>

      {/* Stats row */}
      <div style={{
        display: "grid", gridTemplateColumns: "repeat(4, 1fr)",
        gap: 1, background: T.border, borderRadius: 8, overflow: "hidden", marginBottom: 20,
      }}>
        {[
          { l: "Risk Score", v: pr.risk, c: pr.risk > 70 ? T.critical : pr.risk > 40 ? T.accentYellow : T.accentGreen },
          { l: "Files", v: pr.files, c: T.text },
          { l: "Additions", v: `+${pr.additions}`, c: T.accentGreen },
          { l: "Deletions", v: `-${pr.deletions}`, c: T.critical },
        ].map(s => (
          <div key={s.l} style={{ background: T.surface, padding: "14px 16px" }}>
            <div style={{ fontSize: 10, color: T.textDim, fontFamily: T.fontMono, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 4 }}>{s.l}</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: s.c, fontFamily: T.fontMono }}>{s.v}</div>
          </div>
        ))}
      </div>

      {/* Risk bar */}
      <div style={{ marginBottom: 20, padding: "16px", background: T.surface, border: `1px solid ${T.border}`, borderRadius: 8 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
          <span style={{ fontSize: 11, color: T.textMuted, fontFamily: T.fontMono, textTransform: "uppercase", letterSpacing: "0.06em" }}>Risk Assessment</span>
          <span style={{ fontSize: 11, fontFamily: T.fontMono, color: pr.risk > 70 ? T.critical : pr.risk > 40 ? T.accentYellow : T.accentGreen }}>
            {pr.risk > 70 ? "HIGH" : pr.risk > 40 ? "MEDIUM" : "LOW"}
          </span>
        </div>
        <div style={{ height: 6, background: T.border, borderRadius: 3, overflow: "hidden" }}>
          <div style={{
            height: "100%", borderRadius: 3,
            width: `${pr.risk}%`,
            background: pr.risk > 70
              ? `linear-gradient(90deg, ${T.accentYellow}, ${T.critical})`
              : pr.risk > 40
              ? `linear-gradient(90deg, ${T.accentGreen}, ${T.accentYellow})`
              : T.accentGreen,
            transition: "width 1s cubic-bezier(0.16,1,0.3,1)",
          }} />
        </div>
      </div>

      {/* Findings */}
      {pr.findings.length > 0 && (
        <div>
          <div style={{ fontSize: 11, color: T.textMuted, fontFamily: T.fontMono, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 12 }}>
            Findings · {pr.findings.length}
          </div>
          {pr.findings.map((f, i) => (
            <div key={i} style={{
              marginBottom: 8, padding: "12px 14px",
              background: T.surface, border: `1px solid ${SEV_COLOR[f.sev]}22`,
              borderLeft: `3px solid ${SEV_COLOR[f.sev]}`,
              borderRadius: "0 6px 6px 0",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <Chip color={SEV_COLOR[f.sev]}>{f.sev.toUpperCase()}</Chip>
                <Chip color={T.accentBlue}>{f.agent}</Chip>
                <span style={{ fontSize: 10, color: T.textDim, fontFamily: T.fontMono, marginLeft: "auto" }}>
                  {f.file}:{f.line}
                </span>
              </div>
              <p style={{ fontSize: 12, color: T.textMuted, fontFamily: T.fontMono, lineHeight: 1.6, margin: 0 }}>{f.msg}</p>
            </div>
          ))}
        </div>
      )}

      {pr.findings.length === 0 && (
        <div style={{ textAlign: "center", padding: "32px 0", color: T.textDim, fontFamily: T.fontMono, fontSize: 12 }}>
          <div style={{ fontSize: 24, marginBottom: 8 }}>✓</div>
          No findings — clean review
        </div>
      )}
    </div>
  );
}

// ─── DASHBOARD PAGE ───────────────────────────────────────────────────────────
function DashboardPage() {
  return (
    <div>
      {/* Top metrics strip */}
      <div style={{
        display: "grid", gridTemplateColumns: "repeat(6, 1fr)",
        gap: 1, background: T.border, borderRadius: 10, overflow: "hidden", marginBottom: 24,
      }}>
        {[
          { label: "Reviews", value: "847", delta: "↑ 23%", color: T.text },
          { label: "PRs", value: "312", delta: "this month", color: T.accentBlue },
          { label: "Bugs Found", value: "1,243", delta: "before prod", color: T.accent },
          { label: "Security", value: "89", delta: "3 critical", color: T.critical },
          { label: "Avg Time", value: "23s", delta: "7 agents", color: T.accentGreen },
          { label: "Accepted", value: "74%", delta: "of suggestions", color: T.accentYellow },
        ].map(m => (
          <div key={m.label} style={{ background: T.surface, padding: "18px 20px" }}>
            <StatBlock {...m} />
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div style={{ display: "grid", gridTemplateColumns: "3fr 2fr", gap: 16, marginBottom: 20 }}>
        <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 10, padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <span style={{ fontSize: 12, fontFamily: T.fontMono, color: T.textMuted, textTransform: "uppercase", letterSpacing: "0.06em" }}>Review Volume · 8 Weeks</span>
            <div style={{ display: "flex", gap: 14 }}>
              {[["Reviews", T.accentBlue], ["Bugs", T.accent], ["Security", T.critical]].map(([l, c]) => (
                <div key={l as string} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <div style={{ width: 14, height: 2, background: c as string, borderRadius: 1 }} />
                  <span style={{ fontSize: 10, color: T.textDim, fontFamily: T.fontMono }}>{l}</span>
                </div>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={TREND}>
              <defs>
                <linearGradient id="gr" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={T.accentBlue} stopOpacity={0.15} />
                  <stop offset="100%" stopColor={T.accentBlue} stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="w" stroke="transparent" tick={{ fontSize: 10, fill: T.textDim, fontFamily: T.fontMono }} />
              <YAxis stroke="transparent" tick={{ fontSize: 10, fill: T.textDim, fontFamily: T.fontMono }} />
              <Tooltip contentStyle={customTip} />
              <Area type="monotone" dataKey="r" stroke={T.accentBlue} strokeWidth={1.5} fill="url(#gr)" dot={false} name="Reviews" />
              <Line type="monotone" dataKey="b" stroke={T.accent} strokeWidth={1.5} dot={false} name="Bugs" />
              <Line type="monotone" dataKey="s" stroke={T.critical} strokeWidth={1.5} dot={false} name="Security" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Agent panel */}
        <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 10, padding: 20 }}>
          <div style={{ fontSize: 12, fontFamily: T.fontMono, color: T.textMuted, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 16 }}>Agent Findings</div>
          {AGENTS.map(a => (
            <div key={a.id} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <span style={{ fontSize: 10, fontFamily: T.fontMono, color: a.color, minWidth: 32, fontWeight: 700 }}>{a.id}</span>
              <div style={{ flex: 1 }}>
                <div style={{ height: 3, background: T.border, borderRadius: 2, overflow: "hidden" }}>
                  <div style={{
                    height: "100%", borderRadius: 2, background: a.color,
                    width: `${Math.round((a.findings / 412) * 100)}%`,
                    transition: "width 1s cubic-bezier(0.16,1,0.3,1)",
                  }} />
                </div>
              </div>
              <span style={{ fontSize: 11, fontFamily: T.fontMono, color: a.color, minWidth: 28, textAlign: "right" }}>{a.findings}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent PRs */}
      <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 10, overflow: "hidden" }}>
        <div style={{ padding: "14px 20px", borderBottom: `1px solid ${T.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 12, fontFamily: T.fontMono, color: T.textMuted, textTransform: "uppercase", letterSpacing: "0.06em" }}>Recent Reviews</span>
          <span style={{ fontSize: 11, fontFamily: T.fontMono, color: T.textDim }}>{PRS.length} active</span>
        </div>
        {PRS.slice(0, 3).map(pr => (
          <div key={pr.id} style={{ padding: "12px 20px", borderBottom: `1px solid ${T.borderSubtle}`, display: "flex", alignItems: "center", gap: 12 }}>
            <Avatar char={pr.avatar} color={STATUS[pr.status as keyof typeof STATUS].color} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, color: T.text, fontFamily: T.fontSans, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{pr.title}</div>
              <div style={{ fontSize: 11, color: T.textMuted, fontFamily: T.fontMono, marginTop: 2 }}>{pr.repo} · #{pr.num} · {pr.time}</div>
            </div>
            <div style={{ display: "flex", gap: 8, fontSize: 11, fontFamily: T.fontMono }}>
              {pr.critical > 0 && <span style={{ color: T.critical }}>✕ {pr.critical}</span>}
              {pr.warnings > 0 && <span style={{ color: T.accentYellow }}>△ {pr.warnings}</span>}
            </div>
            <RiskBar value={pr.risk} />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── PULL REQUESTS PAGE ───────────────────────────────────────────────────────
function PullRequestsPage() {
  const [selected, setSelected] = useState<number | null>(PRS[0].id);
  const selectedPR = PRS.find(p => p.id === selected);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0, height: "calc(100vh - 120px)", border: `1px solid ${T.border}`, borderRadius: 10, overflow: "hidden" }}>
      {/* Left: PR list */}
      <div style={{ borderRight: `1px solid ${T.border}`, overflow: "auto", background: T.surface }}>
        <div style={{ padding: "14px 20px", borderBottom: `1px solid ${T.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, background: T.surface, zIndex: 10 }}>
          <span style={{ fontSize: 12, fontFamily: T.fontMono, color: T.textMuted, textTransform: "uppercase", letterSpacing: "0.06em" }}>Pull Requests · {PRS.length}</span>
          <div style={{ display: "flex", gap: 6 }}>
            <Chip color={T.critical}>2 critical</Chip>
            <Chip color={T.accentYellow}>7 warnings</Chip>
          </div>
        </div>
        {PRS.map(pr => (
          <PRRow key={pr.id} pr={pr} onClick={() => setSelected(pr.id)} selected={selected === pr.id} />
        ))}
      </div>

      {/* Right: PR detail */}
      <div style={{ background: T.bg, overflow: "auto" }}>
        {selectedPR ? (
          <PRDetail pr={selectedPR} />
        ) : (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: T.textDim, fontFamily: T.fontMono, fontSize: 12 }}>
            Select a PR to review
          </div>
        )}
      </div>
    </div>
  );
}

// ─── REPOSITORIES PAGE ────────────────────────────────────────────────────────
function RepositoriesPage() {
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        {REPOS.map((repo, i) => (
          <div key={repo.name} style={{
            background: T.surface, border: `1px solid ${T.border}`,
            borderRadius: 10, padding: "18px 20px",
            transition: "border-color 0.15s",
          }}
            onMouseEnter={e => (e.currentTarget.style.borderColor = T.accent + "60")}
            onMouseLeave={e => (e.currentTarget.style.borderColor = T.border)}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: T.text, fontFamily: T.fontMono, marginBottom: 3 }}>{repo.name}</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <Chip color={T.accentBlue}>{repo.lang}</Chip>
                  <Chip color={T.accentGreen}>● active</Chip>
                </div>
              </div>
              <div style={{ fontSize: 10, color: T.textDim, fontFamily: T.fontMono }}>{repo.lastReview}</div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 10, color: T.textDim, fontFamily: T.fontMono, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 3 }}>PRs</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: T.accentBlue, fontFamily: T.fontMono }}>{repo.prs}</div>
              </div>
              <div>
                <div style={{ fontSize: 10, color: T.textDim, fontFamily: T.fontMono, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 3 }}>Issues</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: T.accent, fontFamily: T.fontMono }}>{repo.issues}</div>
              </div>
              <div>
                <div style={{ fontSize: 10, color: T.textDim, fontFamily: T.fontMono, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 3 }}>Health</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: repo.health > 85 ? T.accentGreen : T.accentYellow, fontFamily: T.fontMono }}>{repo.health}</div>
              </div>
            </div>
            <div style={{ height: 3, background: T.border, borderRadius: 2, overflow: "hidden" }}>
              <div style={{
                height: "100%", borderRadius: 2,
                width: `${repo.health}%`,
                background: repo.health > 85 ? T.accentGreen : T.accentYellow,
              }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── ANALYTICS PAGE ───────────────────────────────────────────────────────────
function AnalyticsPage() {
  return (
    <div>
      <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: 10, padding: 20, marginBottom: 16 }}>
        <div style={{ fontSize: 12, fontFamily: T.fontMono, color: T.textMuted, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 16 }}>Weekly Issue Distribution</div>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={TREND} barGap={2}>
            <XAxis dataKey="w" stroke="transparent" tick={{ fontSize: 10, fill: T.textDim, fontFamily: T.fontMono }} />
            <YAxis stroke="transparent" tick={{ fontSize: 10, fill: T.textDim, fontFamily: T.fontMono }} />
            <Tooltip contentStyle={customTip} />
            <Bar dataKey="r" fill={T.accentBlue} name="Reviews" radius={[3, 3, 0, 0]} opacity={0.8} />
            <Bar dataKey="b" fill={T.accent} name="Bugs" radius={[3, 3, 0, 0]} opacity={0.8} />
            <Bar dataKey="s" fill={T.critical} name="Security" radius={[3, 3, 0, 0]} opacity={0.8} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1, background: T.border, borderRadius: 10, overflow: "hidden" }}>
        {[
          { l: "Best Week", v: "Wk 8", d: "110 reviews in 7 days", c: T.accentGreen },
          { l: "Peak Bugs", v: "44", d: "Week 8 · Friday spike", c: T.accent },
          { l: "Avg / Day", v: "14.8", d: "reviews processed", c: T.accentBlue },
        ].map(s => (
          <div key={s.l} style={{ background: T.surface, padding: "20px 24px" }}>
            <StatBlock label={s.l} value={s.v} delta={s.d} color={s.c} />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── SETTINGS PAGE ────────────────────────────────────────────────────────────
function SettingsPage() {
  const rows = [
    { label: "AI Provider", value: "OpenAI GPT-4o", note: "Claude available via provider abstraction" },
    { label: "Webhook URL", value: "https://festive-lecturer-reanalyze.ngrok-free.dev/webhooks/github", note: "" },
    { label: "Review Mode", value: "All 7 Agents · Parallel", note: "~23s avg · max coverage" },
    { label: "Auto-Approve", value: "Disabled", note: "Enable for suggestion-only PRs" },
    { label: "Min Confidence", value: "70%", note: "Findings below threshold suppressed" },
  ];
  return (
    <div style={{ maxWidth: 580 }}>
      {rows.map(r => (
        <div key={r.label} style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          padding: "16px 20px", background: T.surface,
          border: `1px solid ${T.border}`, borderRadius: 8, marginBottom: 8,
          transition: "border-color 0.15s",
        }}
          onMouseEnter={e => (e.currentTarget.style.borderColor = T.accent + "40")}
          onMouseLeave={e => (e.currentTarget.style.borderColor = T.border)}
        >
          <div>
            <div style={{ fontSize: 11, color: T.textDim, fontFamily: T.fontMono, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 4 }}>{r.label}</div>
            <div style={{ fontSize: 13, color: T.text, fontFamily: T.fontMono, fontWeight: 500 }}>{r.value}</div>
            {r.note && <div style={{ fontSize: 11, color: T.textDim, fontFamily: T.fontMono, marginTop: 2 }}>{r.note}</div>}
          </div>
          <button style={{
            background: "transparent", border: `1px solid ${T.border}`,
            color: T.textMuted, padding: "5px 12px", borderRadius: 5,
            fontSize: 11, cursor: "pointer", fontFamily: T.fontMono,
            transition: "all 0.15s",
          }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = T.accent; e.currentTarget.style.color = T.accent; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = T.border; e.currentTarget.style.color = T.textMuted; }}
          >
            edit
          </button>
        </div>
      ))}
    </div>
  );
}

// ─── ROOT APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("Dashboard");
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setPulse(p => !p), 2200);
    return () => clearInterval(t);
  }, []);

  const PAGE_TITLE: Record<string, string> = {
    Dashboard: "Overview",
    "Pull Requests": "Pull Requests",
    Repositories: "Repositories",
    Analytics: "Analytics",
    Settings: "Settings",
  };

  return (
    <div style={{ minHeight: "100vh", background: T.bg, color: T.text }}>
      <Sidebar active={tab} setActive={setTab} pulse={pulse} />
      <div style={{ marginLeft: 200, padding: "28px 32px" }}>
        {/* Page header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 600, color: T.text, fontFamily: T.fontMono, marginBottom: 2 }}>
              {PAGE_TITLE[tab]}
            </h1>
            <div style={{ fontSize: 11, color: T.textDim, fontFamily: T.fontMono }}>
              {tab === "Dashboard" && "engineering intelligence platform · real-time review metrics"}
              {tab === "Pull Requests" && "select a pr to inspect findings and agent analysis"}
              {tab === "Repositories" && "monitored repositories and health scores"}
              {tab === "Analytics" && "review volume and finding trends over time"}
              {tab === "Settings" && "configuration and provider settings"}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button style={{
              background: "transparent", border: `1px solid ${T.border}`,
              color: T.textMuted, padding: "7px 14px", borderRadius: 6,
              fontSize: 11, cursor: "pointer", fontFamily: T.fontMono,
            }}>⟳ refresh</button>
            <button style={{
              background: T.accent + "18", border: `1px solid ${T.accent}40`,
              color: T.accent, padding: "7px 16px", borderRadius: 6,
              fontSize: 11, cursor: "pointer", fontFamily: T.fontMono, fontWeight: 600,
            }}>+ trigger review</button>
          </div>
        </div>

        {tab === "Dashboard" && <DashboardPage />}
        {tab === "Pull Requests" && <PullRequestsPage />}
        {tab === "Repositories" && <RepositoriesPage />}
        {tab === "Analytics" && <AnalyticsPage />}
        {tab === "Settings" && <SettingsPage />}
      </div>
    </div>
  );
}
