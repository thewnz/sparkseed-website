import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUp,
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
  Laptop,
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
  Tablet,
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

const PLATFORM_ICON_MAP = {
  phone: Smartphone,
  pad: Tablet,
  desktop: Laptop,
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

function detectVisitorOs() {
  if (typeof navigator === 'undefined') return '';
  const ua = navigator.userAgent || '';
  if (/android/i.test(ua)) return 'android';
  if (/ipad|iphone|ipod/i.test(ua)) return 'ios';
  if (/macintosh|mac os x/i.test(ua)) return 'mac-arm';
  if (/win/i.test(ua)) return 'win';
  return '';
}

function StatusCell({ item }) {
  if (item.type === 'yes') {
    return (
      <span className="cell-status">
        <span className="status-dot status-yes-bg" aria-hidden="true">
          <Check size={12} strokeWidth={2.4} />
        </span>
        <span>{item.text}</span>
      </span>
    );
  }
  if (item.type === 'partial') {
    return (
      <span className="cell-status">
        <span className="status-dot status-partial-bg" aria-hidden="true">
          <Minus size={12} strokeWidth={2.4} />
        </span>
        <span>{item.text}</span>
      </span>
    );
  }
  return (
    <span className="cell-status cell-status-muted">
      <span className="status-dot status-no-bg" aria-hidden="true">
        <X size={12} strokeWidth={2.2} />
      </span>
      <span>{item.text}</span>
    </span>
  );
}

function CopyButton({ text, labels, compact = false }) {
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
    <button
      type="button"
      className={`icon-btn ${compact ? 'icon-btn-xs' : ''}`}
      onClick={handleCopy}
    >
      {copied ? <Check size={compact ? 12 : 14} aria-hidden="true" /> : <Copy size={compact ? 12 : 14} aria-hidden="true" />}
      <span>{copied ? labels.copied : labels.copy}</span>
    </button>
  );
}

function DownloadCard({ card, isVisitorOs, stats, labels, onDownload }) {
  const count = stats.perKey?.[card.statKey];
  const highlighted = isVisitorOs || (!isVisitorOs && card.recommended);

  return (
    <article className={`download-card ${highlighted ? 'recommended' : ''}`}>
      <div className="download-head">
        <h3>{card.platform}</h3>
        {(isVisitorOs || card.recommended) && (
          <span className={`download-pill ${isVisitorOs ? 'is-detected' : ''}`}>
            {isVisitorOs ? labels.recommendedDevice : labels.recommended}
          </span>
        )}
      </div>

      <div className="download-meta">
        <span className="download-arch tabular">{card.arch}</span>
        {Number.isFinite(count) && (
          <span className="download-count-badge tabular">
            {formatStatNumber(count)} {labels.cardCount}
          </span>
        )}
      </div>

      <p className="download-file">{card.file}</p>
      <p className="download-note">{card.note}</p>

      <div className="download-card-foot">
        <a
          href={card.href}
          target="_blank"
          rel="noreferrer"
          className={`btn btn-md ${highlighted ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => onDownload(card.statKey)}
        >
          <Download size={15} aria-hidden="true" />
          <span>{card.cta}</span>
        </a>

        {card.altHref && (
          <a
            href={card.altHref}
            target="_blank"
            rel="noreferrer"
            className="download-alt-link tabular"
            onClick={() => onDownload(card.statKey)}
          >
            {labels.altZip} ({card.altSize})
          </a>
        )}
      </div>

      {card.sha256 && (
        <details className="hash-disclosure">
          <summary>
            <span>{labels.sha256}</span>
            <ChevronDown size={13} aria-hidden="true" />
          </summary>
          <div className="hash-body">
            <code>{card.sha256}</code>
            <CopyButton text={card.sha256} labels={labels} compact />
          </div>
        </details>
      )}
    </article>
  );
}

export default function App() {
  const [lang, setLang] = useState(getInitialLang);
  const [theme, setTheme] = useState(getInitialTheme);
  const [heroTab, setHeroTab] = useState('latex');
  const [activePlatform, setActivePlatform] = useState('phone');
  const [activeWorkspace, setActiveWorkspace] = useState('agent');
  const [activeLayer, setActiveLayer] = useState('L4');
  const [activeNavId, setActiveNavId] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const [stats, setStats] = useState({ visits: null, downloads: null, perKey: {}, ready: false });

  const t = CONTENT[lang];
  const visitorOs = useMemo(() => detectVisitorOs(), []);

  useEffect(() => {
    let active = true;
    void loadAndTrackSiteStats().then((result) => {
      if (active) setStats(result);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const ids = t.nav.map((item) => item.id);
    const elements = ids.map((id) => document.getElementById(id)).filter(Boolean);
    if (!elements.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveNavId(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: 0.01 }
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [t.nav]);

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

  function handleTabKeyDown(e, items, currentId, setter) {
    const idx = items.findIndex((item) => item.id === currentId);
    if (idx < 0) return;
    let nextIdx = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIdx = (idx + 1) % items.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIdx = (idx - 1 + items.length) % items.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = items.length - 1;
    }
    if (nextIdx >= 0) {
      e.preventDefault();
      setter(items[nextIdx].id);
    }
  }

  const currentHeroPreview =
    t.hero.previews.find((p) => p.id === heroTab) || t.hero.previews[0];
  const currentPlatform =
    t.platforms.tabs.find((p) => p.id === activePlatform) || t.platforms.tabs[0];
  const currentWorkspace =
    t.workspaces.items.find((w) => w.id === activeWorkspace) || t.workspaces.items[0];
  const currentLayer =
    t.architecture.layers.find((l) => l.code === activeLayer) || t.architecture.layers[0];

  const cardLabels = {
    ...t.actions,
    cardCount: t.download.statsLabels.cardCount,
  };

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <a href="#top" className="brand-link">
            <img src="./media/brand-mark.png" alt="Sparkseed" className="brand-mark" />
            <span className="brand-name">{t.brandName}</span>
            <span className="brand-version tabular">v0.7.7</span>
          </a>

          <nav className="header-nav" aria-label="Primary">
            {t.nav.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={activeNavId === item.id ? 'true' : undefined}
              >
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
              aria-current={activeNavId === item.id ? 'true' : undefined}
              onClick={() => setMobileMenuOpen(false)}
            >
              {item.label}
            </a>
          ))}
          <a
            href="#download"
            className="btn btn-md btn-primary mobile-drawer-cta"
            onClick={() => setMobileMenuOpen(false)}
          >
            <Download size={15} aria-hidden="true" />
            <span>{t.actions.downloadShort}</span>
          </a>
        </nav>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="hero">
          <div className="hero-grid-bg" aria-hidden="true" />
          <div className="container hero-content">
            <div className="hero-top">
              <div className="hero-copy">
                <a href="#changelog" className="hero-badge tabular">
                  <span className="hero-badge-dot" aria-hidden="true" />
                  <span>{t.hero.badge}</span>
                </a>
                <h1 className="hero-title">{t.hero.title}</h1>
                <p className="hero-lead">{t.hero.lead}</p>

                <div className="hero-cta-row">
                  <a href="#download" className="btn btn-lg btn-primary">
                    <Download size={16} aria-hidden="true" />
                    <span>{t.hero.primaryCta}</span>
                  </a>
                  <a
                    href={LINKS.repo}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-lg btn-secondary"
                  >
                    <span>{t.hero.secondaryCta}</span>
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </div>
                <div className="hero-platform-note">{t.hero.platformNote}</div>
              </div>

              <div className="hero-ledger" aria-label="Product highlights">
                {t.hero.metrics.map((m) => (
                  <div key={m.label} className="ledger-cell">
                    <div className="ledger-value tabular">{m.value}</div>
                    <div className="ledger-label">{m.label}</div>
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
                <div
                  className="hero-preview-tabs"
                  role="tablist"
                  aria-label="Workbench previews"
                  onKeyDown={(e) => handleTabKeyDown(e, t.hero.previews, heroTab, setHeroTab)}
                >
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
                {!currentHeroPreview.component ? (
                  <button
                    type="button"
                    className="hero-zoom-btn"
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
                ) : (
                  <span className="hero-zoom-spacer" aria-hidden="true" />
                )}
              </div>

              <div
                key={currentHeroPreview.id}
                className="workbench-stage panel-swap"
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
                    className="shot-img"
                  />
                )}
              </div>

              <div className="workbench-caption">
                <span>{currentHeroPreview.caption}</span>
                <span className="caption-meta tabular">Sparkseed v0.7.7</span>
              </div>
            </div>
          </div>
        </section>

        {/* Tri-Platform Showcase */}
        <section id="platforms" className="section section-band">
          <div className="container">
            <div className="section-head-row">
              <div className="section-head">
                <h2 className="section-title">{t.platforms.title}</h2>
                <p className="section-desc">{t.platforms.desc}</p>
              </div>

              <div
                className="platform-switcher"
                role="tablist"
                aria-label="Platform previews"
                onKeyDown={(e) => handleTabKeyDown(e, t.platforms.tabs, activePlatform, setActivePlatform)}
              >
                {t.platforms.tabs.map((tab) => {
                  const Icon = PLATFORM_ICON_MAP[tab.id] || Laptop;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={activePlatform === tab.id}
                      className="platform-tab"
                      onClick={() => setActivePlatform(tab.id)}
                    >
                      <Icon size={15} aria-hidden="true" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div key={currentPlatform.id} className="platform-stage panel-swap" role="tabpanel">
              <div className={`platform-visual mode-${currentPlatform.id}`}>
                {currentPlatform.shots ? (
                  <div className="phone-gallery">
                    {currentPlatform.shots.map((shot, idx) => (
                      <figure
                        key={shot.src}
                        className={`phone-device ${idx === 1 ? 'phone-featured' : ''}`}
                        onClick={() =>
                          setLightbox({
                            src: shot.src,
                            title: `${currentPlatform.label} · ${shot.label}`,
                            caption: currentPlatform.summary,
                          })
                        }
                      >
                        <div className="phone-bezel">
                          <span className="phone-speaker" aria-hidden="true" />
                          <img
                            src={shot.src}
                            alt={shot.label}
                            loading="lazy"
                          />
                        </div>
                        <figcaption>{shot.label}</figcaption>
                      </figure>
                    ))}
                  </div>
                ) : currentPlatform.id === 'pad' ? (
                  <figure
                    className="tablet-device"
                    onClick={() =>
                      setLightbox({
                        src: currentPlatform.shot,
                        title: currentPlatform.title,
                        caption: currentPlatform.shotLabel,
                      })
                    }
                  >
                    <div className="tablet-bezel">
                      <span className="tablet-camera" aria-hidden="true" />
                      <img src={currentPlatform.shot} alt={currentPlatform.shotLabel} loading="lazy" />
                    </div>
                    <figcaption>{currentPlatform.shotLabel}</figcaption>
                  </figure>
                ) : (
                  <figure
                    className="desktop-device"
                    onClick={() =>
                      setLightbox({
                        src: currentPlatform.shot,
                        title: currentPlatform.title,
                        caption: currentPlatform.shotLabel,
                      })
                    }
                  >
                    <div className="desktop-chrome" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </div>
                    <img src={currentPlatform.shot} alt={currentPlatform.shotLabel} loading="lazy" />
                    <figcaption>{currentPlatform.shotLabel}</figcaption>
                  </figure>
                )}
              </div>

              <div className="platform-info">
                <span className="platform-badge tabular">{currentPlatform.badge}</span>
                <h3>{currentPlatform.title}</h3>
                <p className="platform-summary">{currentPlatform.summary}</p>
                <ul className="platform-points">
                  {currentPlatform.points.map((pt) => (
                    <li key={pt}>
                      <Check size={15} aria-hidden="true" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
                <a href={currentPlatform.ctaHref} className="btn btn-md btn-primary platform-cta">
                  <Download size={15} aria-hidden="true" />
                  <span>{currentPlatform.cta}</span>
                </a>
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
              <div
                className="workspace-rail"
                role="tablist"
                aria-label="Workspaces"
                onKeyDown={(e) => handleTabKeyDown(e, t.workspaces.items, activeWorkspace, setActiveWorkspace)}
              >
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
                      <span className="workspace-item-icon-wrap" aria-hidden="true">
                        <Icon size={16} className="workspace-item-icon" />
                      </span>
                      <span className="workspace-item-copy">
                        <span className="workspace-item-title">{ws.title}</span>
                        <span className="workspace-item-sub">{ws.sub}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <div key={currentWorkspace.id} className="workspace-panel panel-swap" role="tabpanel">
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
                      className="shot-img"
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

            <div className="table-shell">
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
                        <td className="compare-row-title">{row.stage}</td>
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
              <div className="arch-layers" role="tablist" aria-label="Architecture layers">
                {t.architecture.layers.map((layer) => (
                  <button
                    key={layer.code}
                    type="button"
                    role="tab"
                    aria-selected={activeLayer === layer.code}
                    className="arch-layer"
                    data-active={activeLayer === layer.code}
                    onClick={() => setActiveLayer(layer.code)}
                  >
                    <div className="arch-layer-top">
                      <span className="arch-code tabular">{layer.code}</span>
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

                <div key={currentLayer.code} className="layer-detail-box panel-swap">
                  <div className="layer-detail-head">
                    <span className="arch-code tabular">{currentLayer.code}</span>
                    <h3>{currentLayer.title}</h3>
                  </div>
                  <ul className="security-list">
                    {currentLayer.highlights.map((pt) => (
                      <li key={pt}>
                        <Check size={14} className="accent-check" aria-hidden="true" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="security-box">
                  <h3>
                    <ShieldCheck size={17} className="jade-icon" aria-hidden="true" />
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
                    <img src={card.image} alt={card.alt} loading="lazy" className="shot-img" />
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Changelog Timeline */}
        <section id="changelog" className="section">
          <div className="container">
            <div className="section-head-row">
              <div className="section-head">
                <h2 className="section-title">{t.changelog.title}</h2>
                <p className="section-desc">{t.changelog.desc}</p>
              </div>
              <a
                href={LINKS.allReleases}
                target="_blank"
                rel="noreferrer"
                className="btn btn-sm btn-secondary"
              >
                <span>{t.changelog.releasesLink}</span>
                <ExternalLink size={13} aria-hidden="true" />
              </a>
            </div>

            <ol className="changelog-list">
              {t.changelog.entries.map((entry, idx) => (
                <li key={entry.version} className={`changelog-item ${idx === 0 ? 'is-latest' : ''}`}>
                  <div className="changelog-rail" aria-hidden="true">
                    <span className="changelog-dot" />
                  </div>
                  <div className="changelog-card">
                    <div className="changelog-head">
                      <div className="changelog-ver-row">
                        <strong className="changelog-version tabular">{entry.version}</strong>
                        <span className={`changelog-tag ${idx === 0 ? 'is-latest' : ''}`}>
                          {entry.tag}
                        </span>
                      </div>
                      <time className="changelog-date tabular">{entry.date}</time>
                    </div>
                    <p className="changelog-summary">{entry.summary}</p>
                    <ul className="changelog-points">
                      {entry.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Download Center & FAQ */}
        <section id="download" className="section section-band">
          <div className="container">
            <div className="section-head">
              <h2 className="section-title">{t.download.title}</h2>
              <p className="section-desc">{t.download.desc}</p>
              <div className="download-head-actions">
                {t.download.verifyLinks.map((link) => (
                  <a
                    key={link.label}
                    className="btn btn-sm btn-secondary"
                    href={link.href}
                    target={link.statKey ? undefined : '_blank'}
                    rel={link.statKey ? undefined : 'noreferrer'}
                    onClick={link.statKey ? () => handleDownloadClick(link.statKey) : undefined}
                  >
                    {link.statKey ? <Download size={14} aria-hidden="true" /> : <ShieldCheck size={14} aria-hidden="true" />}
                    <span>{link.label}</span>
                  </a>
                ))}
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
              <span className="site-stat-status">
                <span className={`sync-dot ${stats.ready ? 'is-live' : ''}`} aria-hidden="true" />
                <span>
                  {stats.ready ? t.download.statsLabels.privacyHint : t.download.statsLabels.loading}
                </span>
              </span>
            </div>

            <h3 id="download-desktop" className="download-group-label">
              <Laptop size={15} aria-hidden="true" />
              <span>{t.download.desktopGroup}</span>
            </h3>
            <div className="download-grid">
              {t.download.cards.map((card) => (
                <DownloadCard
                  key={card.platform}
                  card={card}
                  isVisitorOs={visitorOs === card.osKey}
                  stats={stats}
                  labels={cardLabels}
                  onDownload={handleDownloadClick}
                />
              ))}
            </div>

            <h3 id="download-mobile" className="download-group-label">
              <Smartphone size={15} aria-hidden="true" />
              <span>{t.download.mobileGroup}</span>
            </h3>
            <div className="download-grid download-grid-mobile">
              {t.download.mobileCards.map((card) => (
                <DownloadCard
                  key={card.platform}
                  card={card}
                  isVisitorOs={visitorOs === card.osKey}
                  stats={stats}
                  labels={cardLabels}
                  onDownload={handleDownloadClick}
                />
              ))}
            </div>

            <h3 className="download-group-label">{t.download.setupTitle}</h3>
            <div className="command-grid">
              {t.download.commands.map((cmd) => (
                <div key={cmd.title} className="command-card">
                  <div className="command-head">
                    <span className="command-title">{cmd.title}</span>
                    {cmd.code && <CopyButton text={cmd.code} labels={t.actions} />}
                  </div>
                  {cmd.code ? (
                    <pre className="code-block">
                      <code>{cmd.code}</code>
                    </pre>
                  ) : (
                    <p className="command-note">{cmd.note}</p>
                  )}
                </div>
              ))}
            </div>

            <div className="faq-layout">
              <div className="faq-aside">
                <h3>{t.download.faqTitle}</h3>
                <p>{t.download.faqDesc}</p>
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
              <span className="footer-license">{t.footer.license}</span>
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
            <a href="#top" className="footer-top-link">
              <ArrowUp size={13} aria-hidden="true" />
              <span>{t.actions.backToTop}</span>
            </a>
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
                <span className="lightbox-title-wrap">
                  <strong>{lightbox.title}</strong>
                  {lightbox.caption ? <span className="lightbox-cap">{lightbox.caption}</span> : null}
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
