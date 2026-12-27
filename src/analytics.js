// Lightweight anonymous aggregate visit & download counter for Sparkseed website.
// - No cookies, no IP/fingerprint tracking, no personal data.
// - Persists via countapi.mileshilliard.com (CORS enabled) and cross-checks real
//   server-side GitHub Releases download counts when reachable.

const COUNTER_BASE = 'https://countapi.mileshilliard.com/api/v1';
const GH_RELEASES_API = 'https://api.github.com/repos/thewnz/sparkseed/releases?per_page=100';
const SESSION_VISIT_KEY = 'sparkseed-site-visit-counted-v1';

export const COUNTER_KEYS = {
  visits: 'thewnz_sparkseed_site_visits',
  downloads: 'thewnz_sparkseed_site_downloads',
  win: 'thewnz_sparkseed_dl_win',
  macArm: 'thewnz_sparkseed_dl_mac_arm',
  macX64: 'thewnz_sparkseed_dl_mac_x64',
  android: 'thewnz_sparkseed_dl_android',
  iosIpa: 'thewnz_sparkseed_dl_ios_ipa',
  pwa: 'thewnz_sparkseed_dl_pwa',
  source: 'thewnz_sparkseed_dl_source',
};

async function readCounter(key, { hit = false, keepalive = false } = {}) {
  const action = hit ? 'hit' : 'get';
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 7000) : null;
  try {
    const res = await fetch(`${COUNTER_BASE}/${action}/${encodeURIComponent(key)}`, {
      method: 'GET',
      cache: 'no-store',
      keepalive,
      signal: controller?.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    const num = Number(data?.value);
    return Number.isFinite(num) && num >= 0 ? num : null;
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function classifyAssetKey(name = '') {
  const lower = String(name).toLowerCase();
  if (lower.endsWith('.exe')) return 'win';
  if (lower.includes('arm64') && (lower.endsWith('.dmg') || lower.endsWith('.zip'))) return 'macArm';
  if (lower.includes('x64') && (lower.endsWith('.dmg') || lower.endsWith('.zip'))) return 'macX64';
  if (lower.endsWith('.apk')) return 'android';
  if (lower.endsWith('.ipa')) return 'iosIpa';
  if (lower.includes('pwa') && lower.endsWith('.zip')) return 'pwa';
  return '';
}

async function fetchGitHubReleaseCounts() {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 7000) : null;
  try {
    const res = await fetch(GH_RELEASES_API, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
      signal: controller?.signal,
    });
    if (!res.ok) return null;
    const releases = await res.json();
    if (!Array.isArray(releases)) return null;
    let total = 0;
    const perKey = { win: 0, macArm: 0, macX64: 0, android: 0, iosIpa: 0, pwa: 0 };
    for (const rel of releases) {
      const assets = Array.isArray(rel?.assets) ? rel.assets : [];
      for (const asset of assets) {
        const count = Number(asset?.download_count) || 0;
        total += count;
        const k = classifyAssetKey(asset?.name);
        if (k && Object.hasOwn(perKey, k)) perKey[k] += count;
      }
    }
    return { total, perKey };
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function loadAndTrackSiteStats() {
  let alreadyCounted = false;
  try {
    alreadyCounted = sessionStorage.getItem(SESSION_VISIT_KEY) === '1';
  } catch {
    alreadyCounted = false;
  }

  const [visits, siteDownloads, win, macArm, macX64, android, iosIpa, pwa, source, gh] = await Promise.all([
    readCounter(COUNTER_KEYS.visits, { hit: !alreadyCounted }),
    readCounter(COUNTER_KEYS.downloads),
    readCounter(COUNTER_KEYS.win),
    readCounter(COUNTER_KEYS.macArm),
    readCounter(COUNTER_KEYS.macX64),
    readCounter(COUNTER_KEYS.android),
    readCounter(COUNTER_KEYS.iosIpa),
    readCounter(COUNTER_KEYS.pwa),
    readCounter(COUNTER_KEYS.source),
    fetchGitHubReleaseCounts(),
  ]);

  if (!alreadyCounted && visits !== null) {
    try {
      sessionStorage.setItem(SESSION_VISIT_KEY, '1');
    } catch {
      // ignore storage errors
    }
  }

  const mergeCount = (siteVal, ghVal) => {
    const a = Number.isFinite(siteVal) ? siteVal : 0;
    const b = Number.isFinite(ghVal) ? ghVal : 0;
    if (siteVal === null && ghVal === null) return null;
    return Math.max(a, b);
  };

  const perKey = {
    win: mergeCount(win, gh?.perKey?.win ?? null),
    macArm: mergeCount(macArm, gh?.perKey?.macArm ?? null),
    macX64: mergeCount(macX64, gh?.perKey?.macX64 ?? null),
    android: mergeCount(android, gh?.perKey?.android ?? null),
    iosIpa: mergeCount(iosIpa, gh?.perKey?.iosIpa ?? null),
    pwa: mergeCount(pwa, gh?.perKey?.pwa ?? null),
    source: source ?? null,
  };

  const totalDownloads = mergeCount(siteDownloads, gh?.total ?? null);

  return {
    visits,
    downloads: totalDownloads,
    githubDownloads: gh?.total ?? null,
    siteDownloads: siteDownloads ?? null,
    perKey,
    ready: visits !== null || totalDownloads !== null,
  };
}

export function trackDownloadClick(statKey) {
  const keyName = COUNTER_KEYS[statKey];
  const jobs = [readCounter(COUNTER_KEYS.downloads, { hit: true, keepalive: true })];
  if (keyName) {
    jobs.push(readCounter(keyName, { hit: true, keepalive: true }));
  }
  return Promise.all(jobs).then(([total, item]) => ({
    total,
    item,
    statKey,
  }));
}

export function formatStatNumber(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
  return Number(value).toLocaleString('zh-CN');
}
