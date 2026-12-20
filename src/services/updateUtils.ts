export interface UpdateReleaseInfo {
  id: number;
  version: string;
  name: string;
  publishedAt: string;
  prerelease: boolean;
  changelogLines: string[];
  htmlUrl: string | null;
  webBundleUrl: string | null;
  webBundleChecksum: string | null;
  webBundleChecksumUrl: string | null;
  apkUrl: string | null;
  ipaUrl: string | null;
  sidestoreFeedUrl: string | null;
}

export interface UpdateCheckSummary {
  currentVersion: string;
  latest: UpdateReleaseInfo | null;
  hasUpdate: boolean;
  history: UpdateReleaseInfo[];
}

const GITHUB_REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const ALLOWED_DOWNLOAD_HOSTS = new Set([
  'github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
]);

export function isValidGithubRepo(repo: string): boolean {
  const trimmed = repo.trim();
  if (!GITHUB_REPO_RE.test(trimmed)) return false;
  const [owner, name] = trimmed.split('/');
  if (!owner || !name) return false;
  if (owner === '.' || owner === '..' || name === '.' || name === '..') return false;
  return true;
}

/**
 * Accepts either "owner/repo" or "https://github.com/owner/repo(.git)" and returns
 * a strictly validated "owner/repo" slug, or null if invalid.
 */
export function normalizeGithubRepo(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (isValidGithubRepo(trimmed)) {
    return trimmed.replace(/\.git$/i, '');
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.hostname.toLowerCase() !== 'github.com') {
      return null;
    }
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (segments.length < 2) return null;
    const candidate = `${segments[0]}/${segments[1].replace(/\.git$/i, '')}`;
    return isValidGithubRepo(candidate) ? candidate : null;
  } catch {
    return null;
  }
}

/**
 * Strict HTTPS + GitHub host allowlist for all external release and OTA asset URLs.
 */
export function isAllowedDownloadUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    return ALLOWED_DOWNLOAD_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function stripLeadingV(version: string): string {
  return version.trim().replace(/^v/i, '');
}

interface ParsedVersion {
  valid: boolean;
  major: number;
  minor: number;
  patch: number;
  prerelease: string;
  prereleaseNum: number | null;
}

export function parseVersion(raw: string): ParsedVersion {
  const clean = stripLeadingV(raw);
  const match = clean.match(/^(\d+)\.(\d+)(?:\.(\d+))?(?:-([A-Za-z0-9.-]+))?/);
  if (!match) {
    return { valid: false, major: 0, minor: 0, patch: 0, prerelease: clean, prereleaseNum: null };
  }
  const major = Number(match[1]) || 0;
  const minor = Number(match[2]) || 0;
  const patch = Number(match[3]) || 0;
  const prerelease = match[4] ?? '';
  const numMatch = prerelease.match(/(\d+)$/);
  const prereleaseNum = numMatch ? Number(numMatch[1]) : null;
  return { valid: true, major, minor, patch, prerelease, prereleaseNum };
}

/**
 * Compares two version tags (e.g. "v0.1.12-beta" vs "v0.1.9-beta").
 * Returns > 0 if a > b, < 0 if a < b, 0 if equal.
 */
export function compareVersions(a: string, b: string): number {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  if (!pa.valid && !pb.valid) return 0;
  if (!pa.valid) return -1;
  if (!pb.valid) return 1;

  if (pa.major !== pb.major) return pa.major - pb.major;
  if (pa.minor !== pb.minor) return pa.minor - pb.minor;
  if (pa.patch !== pb.patch) return pa.patch - pb.patch;

  // Same numeric core: stable release > prerelease, and "-dev" < "-beta"
  if (!pa.prerelease && !pb.prerelease) return 0;
  if (!pa.prerelease) return 1;
  if (!pb.prerelease) return -1;

  const aIsDev = pa.prerelease.toLowerCase().includes('dev');
  const bIsDev = pb.prerelease.toLowerCase().includes('dev');
  if (aIsDev !== bIsDev) return aIsDev ? -1 : 1;

  if (pa.prereleaseNum !== null && pb.prereleaseNum !== null && pa.prereleaseNum !== pb.prereleaseNum) {
    return pa.prereleaseNum - pb.prereleaseNum;
  }
  return pa.prerelease.localeCompare(pb.prerelease);
}

/**
 * Converts GitHub release markdown notes into safe plain-text lines for React rendering.
 * Never outputs raw HTML.
 */
export function parseChangelogLines(body: unknown): string[] {
  if (typeof body !== 'string' || !body.trim()) {
    return ['Сборка обновлена без дополнительного описания изменений.'];
  }
  const lines = body
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('---') && !line.startsWith('<!--'))
    .map((line) =>
      line
        .replace(/^#{1,6}\s+/, '')
        .replace(/^[-*•]\s+/, '')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/[`*_~]/g, '')
        .trim()
    )
    .filter((line) => line.length > 0);

  return lines.length > 0 ? lines.slice(0, 24) : ['Сборка обновлена без дополнительного описания изменений.'];
}

interface RawGitHubAsset {
  name?: unknown;
  browser_download_url?: unknown;
  digest?: unknown;
}

interface RawGitHubRelease {
  id?: unknown;
  tag_name?: unknown;
  name?: unknown;
  body?: unknown;
  draft?: unknown;
  prerelease?: unknown;
  published_at?: unknown;
  html_url?: unknown;
  assets?: unknown;
}

/**
 * Extracts a validated 64-character lowercase SHA-256 hex string from GitHub's asset
 * `digest` field ("sha256:<hex>"), a sha256sum file ("<hex>  web-bundle.zip"), or raw hex.
 */
export function extractSha256Hex(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const prefixed = trimmed.match(/^sha256:([a-f0-9]{64})$/i);
  if (prefixed) return prefixed[1].toLowerCase();

  const leading = trimmed.match(/^([a-f0-9]{64})(?:\s+\S.*)?$/i);
  if (leading) return leading[1].toLowerCase();

  return null;
}

function extractWebBundleChecksumFromBody(body: unknown): string | null {
  if (typeof body !== 'string') return null;
  const match = body.match(/web-bundle\.zip[^\r\n]*sha-?256[^a-f0-9]*([a-f0-9]{64})/i);
  return match ? match[1].toLowerCase() : null;
}

function pickSafeAsset(
  assets: RawGitHubAsset[],
  matcher: (lowerName: string) => boolean
): { url: string; digest: string | null } | null {
  for (const asset of assets) {
    const name = typeof asset?.name === 'string' ? asset.name.toLowerCase() : '';
    const url = typeof asset?.browser_download_url === 'string' ? asset.browser_download_url : '';
    if (name && matcher(name) && isAllowedDownloadUrl(url)) {
      return {
        url,
        digest: extractSha256Hex(asset.digest),
      };
    }
  }
  return null;
}

function pickSafeAssetUrl(assets: RawGitHubAsset[], matcher: (lowerName: string) => boolean): string | null {
  return pickSafeAsset(assets, matcher)?.url ?? null;
}

export function parseGitHubReleases(rawReleases: unknown, currentVersion: string): UpdateCheckSummary {
  if (!Array.isArray(rawReleases)) {
    return { currentVersion, latest: null, hasUpdate: false, history: [] };
  }

  const releases: UpdateReleaseInfo[] = [];
  for (const item of rawReleases as RawGitHubRelease[]) {
    if (!item || typeof item !== 'object' || item.draft === true) continue;
    const tag = typeof item.tag_name === 'string' ? item.tag_name.trim() : '';
    if (!tag) continue;

    const assets = Array.isArray(item.assets) ? (item.assets as RawGitHubAsset[]) : [];
    const htmlUrl =
      typeof item.html_url === 'string' && isAllowedDownloadUrl(item.html_url) ? item.html_url : null;
    const webBundleAsset = pickSafeAsset(
      assets,
      (n) => n === 'web-bundle.zip' || (n.includes('web') && n.endsWith('.zip'))
    );
    const webBundleChecksumUrl = pickSafeAssetUrl(
      assets,
      (n) => n === 'web-bundle.sha256' || n === 'web-bundle.zip.sha256'
    );

    releases.push({
      id: typeof item.id === 'number' ? item.id : releases.length + 1,
      version: tag,
      name: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : tag,
      publishedAt: typeof item.published_at === 'string' ? item.published_at : '',
      prerelease: item.prerelease === true,
      changelogLines: parseChangelogLines(item.body),
      htmlUrl,
      webBundleUrl: webBundleAsset?.url ?? null,
      webBundleChecksum: webBundleAsset?.digest ?? extractWebBundleChecksumFromBody(item.body),
      webBundleChecksumUrl,
      apkUrl: pickSafeAssetUrl(assets, (n) => n.endsWith('.apk')),
      ipaUrl: pickSafeAssetUrl(assets, (n) => n.endsWith('.ipa')),
      sidestoreFeedUrl: pickSafeAssetUrl(assets, (n) => n.endsWith('apps.json')),
    });
  }

  const latest = releases[0] ?? null;
  const hasUpdate = latest ? compareVersions(latest.version, currentVersion) > 0 : false;

  return {
    currentVersion,
    latest,
    hasUpdate,
    history: releases.slice(0, 8),
  };
}
