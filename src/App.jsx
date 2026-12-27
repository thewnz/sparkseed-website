import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bot,
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FolderTree,
  Maximize2,
  Menu,
  Minus,
  Moon,
  Orbit,
  PenTool,
  Shapes,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { CONTENT, LINKS } from './data/content.js';
import DrawioPreview from './components/DrawioPreview.jsx';
import { formatStatNumber, loadAndTrackSiteStats, trackDownloadClick } from './analytics.js';

const ICON_MAP = {
  bot: Bot,
  'file-text': FileText,
  'book-open': BookOpen,
  sparkles: Sparkles,
  orbit: Orbit,
  'folder-tree': FolderTree,
  'pen-tool': PenTool,
  shapes: Shapes,
  cpu: Cpu,
};

function getInitialLang() {
  try {
    const saved = localStorage.getItem('sparkseed-site-lang');
    if (saved === 'zh' || saved === 'en') return saved;
  } catch {
    // ignore storage errors
  }
  return 'zh';
}

function getInitialTheme() {
  if (typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark') {
    return 'dark';
  }
  return 'light';
}

function StatusCell({ item }) {
  if (item.type === 'yes') {
    return (
      <span className="cell-status">
        <Check size={15} className="status-yes" aria-hidden="true" />
        <span>{item.text}</span>
      </span>
    );
  }
  if (item.type === 'partial') {
    return (
      <span className="cell-status">
        <Minus size={15} className="status-partial" aria-hidden="true" />
        <span>{item.text}</span>
      </span>
    );
  }
  return (
    <span className="cell-status">
      <X size={15} className="status-no" aria-hidden="true" />
      <span>{item.text}</span>
    </span>
  );
}

function CopyButton({ text, labels }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button type="button" className="icon-btn" onClick={handleCopy}>
      {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
      <span>{copied ? labels.copied : labels.copy}</span>
    </button>
  );
}

export default function App() {
  const [lang, setLang] = useState(getInitialLang);
  const [theme, setTheme] = useState(getInitialTheme);
  const [heroTab, setHeroTab] = useState('latex');
  const [activeWorkspace, setActiveWorkspace] = useState('agent');
  const [activeLayer, setActiveLayer] = useState('L4');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const [stats, setStats] = useState({ visits: null, downloads: null, perKey: {}, ready: false });

  const t = CONTENT[lang];

  useEffect(() => {
    let active = true;
    void loadAndTrackSiteStats().then((result) => {
      if (active) setStats(result);
    });
    return () => {
      active = false;
    };
  }, []);

  function handleDownloadClick(statKey) {
    setStats((prev) => ({
      ...prev,
      downloads: Number.isFinite(prev.downloads) ? prev.downloads + 1 : 1,
      perKey: {
        ...prev.perKey,
        ...(statKey
          ? { [statKey]: Number.isFinite(prev.perKey?.[statKey]) ? prev.perKey[statKey] + 1 : 1 }
          : {}),
      },
      ready: true,
    }));
    void trackDownloadClick(statKey).then((res) => {
      setStats((prev) => ({
        ...prev,
        downloads: Number.isFinite(res.total) ? Math.max(prev.downloads || 0, res.total) : prev.downloads,
        perKey: {
          ...prev.perKey,
          ...(statKey && Number.isFinite(res.item)
            ? { [statKey]: Math.max(prev.perKey?.[statKey] || 0, res.item) }
            : {}),
        },
      }));
    });
  }

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('sparkseed-site-theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = t.metaTitle;
    try {
      localStorage.setItem('sparkseed-site-lang', lang);
    } catch {
      // ignore
    }
  }, [lang, t.metaTitle]);

  useEffect(() => {
    if (!lightbox) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') setLightbox(null);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightbox]);

  const currentHeroPreview =
    t.hero.previews.find((p) => p.id === heroTab) || t.hero.previews[0];
  const currentWorkspace =
    t.workspaces.items.find((w) => w.id === activeWorkspace) || t.workspaces.items[0];

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <a href="#top" className="brand-link">
            <img src="./media/brand-mark.png" alt="Sparkseed" className="brand-mark" />
            <span className="brand-name">{t.brandName}</span>
            <span className="brand-version tabular">v0.7.6</span>
          </a>

          <nav className="header-nav" aria-label="Primary">
            {t.nav.map((item) => (
              <a key={item.id} href={`#${item.id}`}>
                {item.label}
              </a>
            ))}
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() => setLang((prev) => (prev === 'zh' ? 'en' : 'zh'))}
              aria-label="Toggle language"
            >
              {t.actions.toggleLang}
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              aria-label={theme === 'light' ? t.actions.darkMode : t.actions.lightMode}
              title={theme === 'light' ? t.actions.darkMode : t.actions.lightMode}
            >
              {theme === 'light' ? (
                <Moon size={15} aria-hidden="true" />
              ) : (
                <Sun size={15} aria-hidden="true" />
              )}
            </button>

            <a
              href="#download"
              className="btn btn-sm btn-primary header-download-btn"
            >
              <Download size={14} aria-hidden="true" />
              <span>{t.actions.downloadShort}</span>
            </a>

            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
            </button>
          </div>
        </div>

        <nav
          className={`mobile-nav-drawer ${mobileMenuOpen ? 'open' : ''}`}
          aria-label="Mobile"
        >
          {t.nav.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="hero">
          <div className="container">
            <div className="hero-top">
              <div>
                <div className="hero-badge tabular">{t.hero.badge}</div>
                <h1 className="hero-title">{t.hero.title}</h1>
                <p className="hero-lead">{t.hero.lead}</p>

                <div className="hero-cta-row">
                  <a href="#download" className="btn btn-md btn-primary">
                    <Download size={16} aria-hidden="true" />
                    <span>{t.hero.primaryCta}</span>
                  </a>
                  <a
                    href={LINKS.repo}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-md btn-secondary"
                  >
                    <span>{t.hero.secondaryCta}</span>
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </div>
                <div className="hero-platform-note">{t.hero.platformNote}</div>
              </div>

              <div className="hero-metrics">
                {t.hero.metrics.map((m) => (
                  <div key={m.label} className="metric-cell">
                    <div className="metric-value tabular">{m.value}</div>
                    <div className="metric-label">{m.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="workbench-frame">
              <div className="workbench-chrome">
                <div className="window-dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
                <div className="hero-preview-tabs" role="tablist" aria-label="Workbench previews">
                  {t.hero.previews.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      role="tab"
                      aria-selected={heroTab === p.id}
                      className="hero-tab"
                      onClick={() => setHeroTab(p.id)}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                {!currentHeroPreview.component && (
                  <button
                    type="button"
                    className="hero-tab"
                    onClick={() =>
                      setLightbox({
                        src: currentHeroPreview.image,
                        title: currentHeroPreview.label,
                        caption: currentHeroPreview.caption,
                      })
                    }
                    aria-label={t.actions.zoomImage}
                  >
                    <Maximize2 size={13} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div
                className="workbench-stage"
                onClick={
                  currentHeroPreview.component
                    ? undefined
                    : () =>
                        setLightbox({
                          src: currentHeroPreview.image,
                          title: currentHeroPreview.label,
                          caption: currentHeroPreview.caption,
                        })
                }
                style={{ cursor: currentHeroPreview.component ? 'default' : 'zoom-in' }}
              >
                {currentHeroPreview.component === 'drawio' ? (
                  <DrawioPreview lang={lang} />
                ) : (
                  <img
                    src={currentHeroPreview.image}
                    alt={currentHeroPreview.label}
                  />
                )}
              </div>

              <div className="workbench-caption">
                <span>{currentHeroPreview.caption}</span>
                <span className="tabular" style={{ color: 'var(--ink-muted)', flexShrink: 0 }}>
                  Sparkseed v0.7.6
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Workspaces Explorer */}
        <section id="workspaces" className="section">
          <div className="container">
            <div className="section-head">
              <h2 className="section-title">{t.workspaces.title}</h2>
              <p className="section-desc">{t.workspaces.desc}</p>
            </div>

            <div className="workspaces-layout">
              <div className="workspace-rail" role="tablist" aria-label="Workspaces">
                {t.workspaces.items.map((ws) => {
                  const Icon = ICON_MAP[ws.icon] || Sparkles;
                  return (
                    <button
                      key={ws.id}
                      type="button"
                      role="tab"
                      aria-selected={activeWorkspace === ws.id}
                      className="workspace-item"
                      onClick={() => setActiveWorkspace(ws.id)}
                    >
                      <Icon size={17} className="workspace-item-icon" aria-hidden="true" />
                      <span>
                        <span className="workspace-item-title">{ws.title}</span>
                        <span className="workspace-item-sub">{ws.sub}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="workspace-panel" role="tabpanel">
                {currentWorkspace.component === 'drawio' ? (
                  <div className="workspace-shot-wrap" style={{ cursor: 'default' }}>
                    <DrawioPreview lang={lang} />
                  </div>
                ) : (
                  <div
                    className="workspace-shot-wrap"
                    onClick={() =>
                      setLightbox({
                        src: currentWorkspace.image,
                        title: currentWorkspace.title,
                        caption: currentWorkspace.summary,
                      })
                    }
                  >
                    <img
                      src={currentWorkspace.image}
                      alt={currentWorkspace.title}
                      loading="lazy"
                    />
                    <span className="zoom-hint">
                      <Maximize2 size={13} aria-hidden="true" />
                      <span>{t.actions.zoomImage}</span>
                    </span>
                  </div>
                )}

                <div className="workspace-body">
                  <div className="workspace-body-head">
                    <h3>{currentWorkspace.title}</h3>
                    <span className="workspace-tag">{currentWorkspace.tag}</span>
                  </div>
                  <p className="workspace-summary">{currentWorkspace.summary}</p>
                  <ul className="workspace-points">
                    {currentWorkspace.points.map((pt) => (
                      <li key={pt}>
                        <Check size={15} aria-hidden="true" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Comparison Matrix */}
        <section id="compare" className="section section-band">
          <div className="container">
            <div className="section-head">
              <h2 className="section-title">{t.compare.title}</h2>
              <p className="section-desc">{t.compare.desc}</p>
            </div>

            <div className="table-wrap">
              <table className="compare-table">
                <thead>
                  <tr>
                    {t.compare.headers.map((h, idx) => (
                      <th key={h} className={idx === 1 ? 'col-sparkseed' : ''}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {t.compare.rows.map((row) => (
                    <tr key={row.stage}>
                      <td style={{ fontWeight: 600 }}>{row.stage}</td>
                      <td className="col-sparkseed">
                        <StatusCell item={row.sparkseed} />
                      </td>
                      <td>
                        <StatusCell item={row.chat} />
                      </td>
                      <td>
                        <StatusCell item={row.ref} />
                      </td>
                      <td>
                        <StatusCell item={row.notes} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Four-Layer Architecture */}
        <section id="architecture" className="section">
          <div className="container">
            <div className="section-head">
              <h2 className="section-title">{t.architecture.title}</h2>
              <p className="section-desc">{t.architecture.desc}</p>
            </div>

            <div className="arch-grid">
              <div className="arch-layers">
                {t.architecture.layers.map((layer) => (
                  <button
                    key={layer.code}
                    type="button"
                    className="arch-layer"
                    data-active={activeLayer === layer.code}
                    onClick={() => setActiveLayer(layer.code)}
                  >
                    <div className="arch-layer-top">
                      <span className="arch-code">{layer.code}</span>
                      <span className="arch-layer-title">{layer.title}</span>
                    </div>
                    <p className="arch-layer-desc">{layer.desc}</p>
                  </button>
                ))}
              </div>

              <div className="arch-aside">
                <div className="arch-illus-card">
                  <img
                    src="./media/illus_four_layer_pavilion.png"
                    alt={t.architecture.title}
                    loading="lazy"
                  />
                </div>

                <div className="security-box">
                  <h3>
                    <ShieldCheck size={18} style={{ color: 'var(--jade)' }} aria-hidden="true" />
                    <span>{t.architecture.securityTitle}</span>
                  </h3>
                  <ul className="security-list">
                    {t.architecture.securityPoints.map((pt) => (
                      <li key={pt}>
                        <Check size={14} aria-hidden="true" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Compute & Skills Ecosystem */}
        <section id="ecosystem" className="section section-band">
          <div className="container">
            <div className="section-head">
              <h2 className="section-title">{t.ecosystem.title}</h2>
              <p className="section-desc">{t.ecosystem.desc}</p>
            </div>

            <div className="ecosystem-grid">
              {t.ecosystem.cards.map((card) => (
                <article key={card.title} className="eco-card">
                  <div className="eco-card-body">
                    <h3>{card.title}</h3>
                    <p>{card.desc}</p>
                    <div className="pill-list">
                      {card.pills.map((pill) => (
                        <span key={pill} className="pill">
                          {pill}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div
                    className="eco-card-shot"
                    onClick={() =>
                      setLightbox({
                        src: card.image,
                        title: card.title,
                        caption: card.desc,
                      })
                    }
                  >
                    <img src={card.image} alt={card.alt} loading="lazy" />
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Download Center & FAQ */}
        <section id="download" className="section">
          <div className="container">
            <div className="section-head">
              <h2 className="section-title">{t.download.title}</h2>
              <p className="section-desc">{t.download.desc}</p>
              <div className="download-head-actions">
                <a
                  className="btn btn-md btn-secondary"
                  href={LINKS.source}
                  onClick={() => handleDownloadClick('source')}
                >
                  <Download size={15} aria-hidden="true" />
                  <span>{lang === 'zh' ? '下载 v0.7.6 源码 · ZIP' : 'Download v0.7.6 source · ZIP'}</span>
                </a>
                <a
                  className="btn btn-md btn-secondary"
                  href={LINKS.mobileChecksums}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ShieldCheck size={15} aria-hidden="true" />
                  <span>{t.download.checksumLabel}</span>
                </a>
              </div>
            </div>

            <div className="site-stats-bar" aria-live="polite">
              <div className="site-stat-item">
                <Eye size={15} aria-hidden="true" />
                <span>{t.download.statsLabels.visits}</span>
                <strong className="tabular">{formatStatNumber(stats.visits)}</strong>
              </div>
              <span className="site-stat-divider" aria-hidden="true" />
              <div className="site-stat-item">
                <Download size={15} aria-hidden="true" />
                <span>{t.download.statsLabels.downloads}</span>
                <strong className="tabular">{formatStatNumber(stats.downloads)}</strong>
              </div>
              <span className="site-stat-hint">
                {stats.ready ? t.download.statsLabels.privacyHint : t.download.statsLabels.loading}
              </span>
            </div>

            <h3 className="download-group-label">{t.download.desktopGroup}</h3>
            <div className="download-grid">
              {t.download.cards.map((card) => (
                <div
                  key={card.platform}
                  className={`download-card ${card.recommended ? 'recommended' : ''}`}
                >
                  <div className="download-head">
                    <h3>{card.platform}</h3>
                    <span className="download-arch">{card.arch}</span>
                  </div>
                  <p className="download-file">{card.file}</p>
                  <p className="download-note">{card.note}</p>
                  <div className="download-card-foot">
                    <a
                      href={card.href}
                      target="_blank"
                      rel="noreferrer"
                      className={`btn btn-md ${card.recommended ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => handleDownloadClick(card.statKey)}
                    >
                      <Download size={15} aria-hidden="true" />
                      <span>{card.cta}</span>
                    </a>
                    {Number.isFinite(stats.perKey?.[card.statKey]) && (
                      <span className="download-count-badge tabular">
                        {formatStatNumber(stats.perKey[card.statKey])} {t.download.statsLabels.cardCount}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <h3 className="download-group-label">
              <Smartphone size={15} aria-hidden="true" />
              <span>{t.download.mobileGroup}</span>
            </h3>
            <div className="download-grid download-grid-mobile">
              {t.download.mobileCards.map((card) => (
                <div
                  key={card.platform}
                  className={`download-card ${card.recommended ? 'recommended' : ''}`}
                >
                  <div className="download-head">
                    <h3>{card.platform}</h3>
                    <span className="download-arch">{card.arch}</span>
                  </div>
                  <p className="download-file">{card.file}</p>
                  <p className="download-note">{card.note}</p>
                  <div className="download-card-foot">
                    <a
                      href={card.href}
                      target="_blank"
                      rel="noreferrer"
                      className={`btn btn-md ${card.recommended ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => handleDownloadClick(card.statKey)}
                    >
                      <Download size={15} aria-hidden="true" />
                      <span>{card.cta}</span>
                    </a>
                    {Number.isFinite(stats.perKey?.[card.statKey]) && (
                      <span className="download-count-badge tabular">
                        {formatStatNumber(stats.perKey[card.statKey])} {t.download.statsLabels.cardCount}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="command-grid">
              {t.download.commands.map((cmd) => (
                <div key={cmd.title} className="command-card">
                  <div className="command-head">
                    <span className="command-title">{cmd.title}</span>
                    <CopyButton text={cmd.code} labels={t.actions} />
                  </div>
                  <pre className="code-block">
                    <code>{cmd.code}</code>
                  </pre>
                </div>
              ))}
            </div>

            <div className="faq-layout">
              <div className="faq-aside">
                <h3>{t.download.faqTitle}</h3>
                <p>{t.download.desc}</p>
              </div>

              <div className="faq-list">
                {t.download.faqs.map((item) => (
                  <details key={item.q} className="faq-item">
                    <summary>
                      <span>{item.q}</span>
                      <ChevronDown size={16} aria-hidden="true" />
                    </summary>
                    <div className="faq-answer">{item.a}</div>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-left">
            <div className="brand-link">
              <img src="./media/brand-mark.png" alt="Sparkseed" className="brand-mark" />
              <span className="brand-name">{t.footer.tagline}</span>
            </div>
            <p className="footer-note">{t.footer.sub}</p>
          </div>

          <div className="footer-links">
            <span className="footer-stats-chip tabular">
              {t.download.statsLabels.visits} {formatStatNumber(stats.visits)} · {t.download.statsLabels.downloads} {formatStatNumber(stats.downloads)}
            </span>
            {t.footer.links.map((link) => (
              <a key={link.label} href={link.href} target="_blank" rel="noreferrer">
                {link.label}
              </a>
            ))}
          </div>
        </div>
      </footer>

      {lightbox &&
        createPortal(
          <div
            className="lightbox-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label={lightbox.title}
            onClick={() => setLightbox(null)}
          >
            <div className="lightbox-dialog" onClick={(e) => e.stopPropagation()}>
              <div className="lightbox-bar">
                <span>
                  <strong>{lightbox.title}</strong>
                  {lightbox.caption ? ` — ${lightbox.caption}` : ''}
                </span>
                <button
                  type="button"
                  className="lightbox-close"
                  onClick={() => setLightbox(null)}
                  aria-label={t.actions.close}
                >
                  <X size={16} />
                </button>
              </div>
              <div className="lightbox-body">
                <img src={lightbox.src} alt={lightbox.title} />
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
