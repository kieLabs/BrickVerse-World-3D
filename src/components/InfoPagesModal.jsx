'use client';

import { useState } from 'react';
import {
  BookOpen,
  Gamepad2,
  HelpCircle,
  Lightbulb,
  Mail,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  CONTROLS_GUIDE,
  FAQ_ITEMS,
  GAME_MODES_INFO,
  LEGAL_SECTIONS,
  PRO_TIPS,
  SITE_BRAND,
} from '@/data/seoContent';

const TABS = [
  { id: 'guide', label: 'How to Play', icon: Gamepad2 },
  { id: 'faq', label: 'FAQ', icon: HelpCircle },
  { id: 'legal', label: 'About & Legal', icon: ShieldCheck },
];

/**
 * Clean, Human-Readable Game Guide, Controls, FAQ, About, Privacy, Terms & Contact Modal
 * Structured for transparent player support and Google AdSense compliance.
 */
export default function InfoPagesModal({ open, initialTab = 'guide', onClose }) {
  const [tab, setTab] = useState(initialTab);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm">
      <div className="hud-glass animate-pop-in flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/15 bg-slate-900/80 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-sky-400" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                {SITE_BRAND.gameTitle} — Player Guide & Info
              </h2>
              <p className="text-[11px] font-semibold text-slate-300">
                Presented by {SITE_BRAND.publisher} • Version {SITE_BRAND.version}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-slate-200 hover:bg-white/20"
            aria-label="Close Guide Modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 border-b border-white/10 bg-slate-900/45 px-5 py-2.5">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs sm:text-sm font-extrabold transition ${
                  active
                    ? 'bg-sky-500 text-slate-950 shadow'
                    : 'bg-white/10 text-slate-200 hover:bg-white/15'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="modal-scroll flex-1 space-y-6 overflow-y-auto p-5 text-sm leading-relaxed text-slate-200">
          {tab === 'guide' && (
            <>
              {/* World Modes Overview */}
              <section className="space-y-3">
                <h3 className="font-display text-base font-bold text-sky-300">
                  Playable 3D Worlds Overview
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {GAME_MODES_INFO.map((m) => (
                    <article
                      key={m.id}
                      className="rounded-2xl border border-white/10 bg-slate-900/65 p-3.5"
                    >
                      <h4 className="font-extrabold text-white">{m.title}</h4>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">{m.summary}</p>
                    </article>
                  ))}
                </div>
              </section>

              {/* Controls Table */}
              <section className="space-y-2.5">
                <h3 className="font-display text-base font-bold text-sky-300">
                  Desktop & Mobile Controls
                </h3>
                <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/65">
                  <div className="divide-y divide-white/10">
                    {CONTROLS_GUIDE.map((row, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 px-4 py-2.5 text-xs"
                      >
                        <span className="font-extrabold text-yellow-300">{row.input}</span>
                        <span className="text-slate-200 sm:text-right">{row.action}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* Pro Tips */}
              <section className="space-y-2.5">
                <h3 className="flex items-center gap-2 font-display text-base font-bold text-emerald-300">
                  <Lightbulb className="h-4 w-4" />
                  <span>Pro Tips for Faster Clear Times</span>
                </h3>
                <ul className="space-y-2 rounded-2xl border border-emerald-400/20 bg-emerald-950/25 p-4 text-xs text-slate-200">
                  {PRO_TIPS.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/30 text-[10px] font-extrabold text-emerald-300">
                        {idx + 1}
                      </span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}

          {tab === 'faq' && (
            <section className="space-y-3">
              <h3 className="font-display text-base font-bold text-sky-300">
                Frequently Asked Questions
              </h3>
              <div className="space-y-3">
                {FAQ_ITEMS.map((item, idx) => (
                  <article
                    key={idx}
                    className="rounded-2xl border border-white/10 bg-slate-900/65 p-4"
                  >
                    <h4 className="text-sm font-extrabold text-white">{item.q}</h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{item.a}</p>
                  </article>
                ))}
              </div>
            </section>
          )}

          {tab === 'legal' && (
            <div className="space-y-4">
              <article className="rounded-2xl border border-white/10 bg-slate-900/65 p-4">
                <h3 className="font-display text-base font-bold text-sky-300">About Us</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  {LEGAL_SECTIONS.about}
                </p>
              </article>

              <article className="rounded-2xl border border-white/10 bg-slate-900/65 p-4">
                <h3 className="font-display text-base font-bold text-sky-300">Privacy Policy</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  {LEGAL_SECTIONS.privacy}
                </p>
              </article>

              <article className="rounded-2xl border border-white/10 bg-slate-900/65 p-4">
                <h3 className="font-display text-base font-bold text-sky-300">Terms of Service</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  {LEGAL_SECTIONS.terms}
                </p>
              </article>

              <article className="rounded-2xl border border-sky-400/30 bg-sky-950/35 p-4">
                <h3 className="flex items-center gap-2 font-display text-base font-bold text-yellow-300">
                  <Mail className="h-4 w-4" />
                  <span>Contact & Support</span>
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                  {LEGAL_SECTIONS.contact}
                </p>
                <p className="mt-2 text-xs font-extrabold text-sky-300">
                  Email: <a href={`mailto:${SITE_BRAND.supportEmail}`} className="underline">{SITE_BRAND.supportEmail}</a>
                </p>
              </article>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-slate-950/70 px-5 py-3 text-[11px] text-slate-400">
          <span>
            {SITE_BRAND.gameTitle} • {SITE_BRAND.publisher} (Updated {SITE_BRAND.lastUpdated})
          </span>
          <button
            type="button"
            onClick={onClose}
            className="btn-3d rounded-xl bg-sky-500 px-4 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-sky-400"
          >
            Back to Game
          </button>
        </div>
      </div>
    </div>
  );
}
