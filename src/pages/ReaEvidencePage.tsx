import React from 'react';
import { ShieldCheck, CheckCircle2 } from 'lucide-react';
import {
  REA_CAPTURES,
  INNERTUBE_ENDPOINTS,
  OBSERVED_ELEMENTS,
  OBSERVED_CSS_TOKENS,
  RECONSTRUCTION_LEDGER,
} from '../data/reaEvidence';

export const ReaEvidencePage: React.FC = () => (
  <div className="rea-page">
    <div className="rea-hero">
      <div className="yt-row" style={{ gap: 10, marginBottom: 8 }}>
        <ShieldCheck size={28} color="#34d399" />
        <h1 style={{ fontSize: 26, fontWeight: 700 }}>REA Reverse-Engineering Evidence Report</h1>
      </div>
      <p style={{ color: 'var(--yt-text-secondary)', maxWidth: 780, fontSize: 14 }}>
        This clone was engineered from three canonical <strong>REA (Reverse Engineer Anything) v7.2.0</strong> browser
        capture bundles recorded against live <code>https://www.youtube.com/</code>. All layout tokens, InnerTube RPC
        surfaces, custom element inventories, and the 2025/2026 “Delhi” frosted-pill player geometry trace back directly
        to these saved evidence bundles inside <code>/rea-evidence/</code>.
      </p>
    </div>

    <div className="rea-stats-grid">
      <div className="rea-stat-card">
        <div className="rea-stat-num">3</div>
        <div className="rea-stat-label">Canonical REA Evidence Bundles</div>
      </div>
      <div className="rea-stat-card">
        <div className="rea-stat-num">6.56 MB</div>
        <div className="rea-stat-label">Retained DOM, A11y, Network & Screenshot JSON</div>
      </div>
      <div className="rea-stat-card">
        <div className="rea-stat-num">334</div>
        <div className="rea-stat-label">Observed HTTP Transactions</div>
      </div>
      <div className="rea-stat-card">
        <div className="rea-stat-num">114</div>
        <div className="rea-stat-label">Unique yt* Custom Element Families (Watch)</div>
      </div>
    </div>

    <div className="rea-card">
      <h2>1. Captured REA Evidence Bundles</h2>
      <div style={{ overflowX: 'auto' }}>
        <table className="rea-table">
          <thead>
            <tr>
              <th>Bundle File</th>
              <th>Evidence ID</th>
              <th>Surfaces</th>
              <th>Size</th>
              <th>Transactions</th>
              <th>Events</th>
            </tr>
          </thead>
          <tbody>
            {REA_CAPTURES.map((c) => (
              <tr key={c.evidenceId}>
                <td><span className="rea-code">{c.file}</span></td>
                <td><span className="rea-code">{c.evidenceId.slice(0, 22)}…</span></td>
                <td>{c.surfaces}</td>
                <td style={{ whiteSpace: 'nowrap' }}>{c.bytes}</td>
                <td>{c.transactions}</td>
                <td>{c.events}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>

    <div className="rea-card">
      <h2>2. Observed InnerTube & Streaming Endpoints</h2>
      <div style={{ overflowX: 'auto' }}>
        <table className="rea-table">
          <thead>
            <tr>
              <th>Method</th>
              <th>Endpoint</th>
              <th>Observed Responsibility</th>
            </tr>
          </thead>
          <tbody>
            {INNERTUBE_ENDPOINTS.map((ep) => (
              <tr key={ep.path}>
                <td><span className="rea-code">{ep.method}</span></td>
                <td><span className="rea-code">{ep.path}</span></td>
                <td>{ep.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>

    <div className="rea-card">
      <h2>3. Reconstruction Obligation Ledger</h2>
      <div style={{ overflowX: 'auto' }}>
        <table className="rea-table">
          <thead>
            <tr>
              <th>Reconstructed Capability</th>
              <th>Evidence Source</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {RECONSTRUCTION_LEDGER.map((row) => (
              <tr key={row.capability}>
                <td style={{ fontWeight: 500 }}>{row.capability}</td>
                <td style={{ color: 'var(--yt-text-secondary)' }}>{row.source}</td>
                <td>
                  <span className="rea-pill-ok">
                    <CheckCircle2 size={12} style={{ marginRight: 4 }} /> {row.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>

    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 18 }}>
      <div className="rea-card">
        <h2>4. Observed yt* Custom Elements (Sample)</h2>
        <div className="rea-tag-cloud">
          {OBSERVED_ELEMENTS.map((tag) => (
            <span key={tag} className="rea-pill-tag">&lt;{tag}&gt;</span>
          ))}
        </div>
      </div>

      <div className="rea-card">
        <h2>5. Extracted --yt* & --yt-delhi-* CSS Tokens</h2>
        <div className="rea-tag-cloud">
          {OBSERVED_CSS_TOKENS.map((tok) => (
            <span key={tok} className="rea-pill-tag">{tok}</span>
          ))}
        </div>
      </div>
    </div>
  </div>
);
