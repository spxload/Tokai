import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import {
  extractSha256Hex,
  isAllowedDownloadUrl,
  normalizeGithubRepo,
  parseGitHubReleases,
  stripLeadingV,
  type UpdateCheckSummary,
  type UpdateReleaseInfo,
} from './updateUtils';

const REPO_STORAGE_KEY = 'cnc_atlas_github_repo_v1';

export const BAKED_APP_VERSION: string =
  (import.meta.env.VITE_APP_VERSION as string | undefined)?.trim() || 'v0.1.0-dev';

export const BAKED_GITHUB_REPO: string =
  normalizeGithubRepo((import.meta.env.VITE_GITHUB_REPO as string | undefined) || '') || '';

export type RuntimePlatform = 'ios' | 'android' | 'web';

export function getRuntimePlatform(): RuntimePlatform {
  const p = Capacitor.getPlatform();
  if (p === 'ios' || p === 'android') return p;
  return 'web';
}

export function isNativeRuntime(): boolean {
  return Capacitor.isNativePlatform();
}

export function getConfiguredGithubRepo(): string {
  if (BAKED_GITHUB_REPO) return BAKED_GITHUB_REPO;
  try {
    const saved = window.localStorage.getItem(REPO_STORAGE_KEY) || '';
    return normalizeGithubRepo(saved) || '';
  } catch {
    return '';
  }
}

export function saveCustomGithubRepo(raw: string): string | null {
  const normalized = normalizeGithubRepo(raw);
  if (!normalized) return null;
  try {
    window.localStorage.setItem(REPO_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage quota errors
  }
  return normalized;
}

/**
 * Returns the currently active version: if a live Capgo OTA bundle is running on native,
 * returns that bundle's version; otherwise returns the baked-in app version.
 */
export async function getActiveAppVersion(): Promise<string> {
  if (!Capacitor.isNativePlatform()) {
    return BAKED_APP_VERSION;
  }
  try {
    const cur = await CapacitorUpdater.current();
    const bundleVer = cur?.bundle?.version?.trim();
    if (bundleVer && bundleVer !== 'builtin' && bundleVer !== '0.0.0') {
      return bundleVer.startsWith('v') ? bundleVer : `v${bundleVer}`;
    }
  } catch {
    // Fallback to baked build version
  }
  return BAKED_APP_VERSION;
}

export type UpdateCheckStatus =
  | 'ok'
  | 'offline'
  | 'unconfigured'
  | 'not-found'
  | 'rate-limited'
  | 'error';

export interface UpdateCheckResult {
  status: UpdateCheckStatus;
  repo: string;
  checkedAt: string;
  summary: UpdateCheckSummary | null;
  message: string;
}

export async function checkForUpdates(repoOverride?: string): Promise<UpdateCheckResult> {
  const checkedAt = new Date().toISOString();
  const repo = repoOverride ? normalizeGithubRepo(repoOverride) || '' : getConfiguredGithubRepo();

  if (!repo) {
    return {
      status: 'unconfigured',
      repo: '',
      checkedAt,
      summary: null,
      message:
        'Укажите публичный репозиторий GitHub (например, username/tokarny-atlas), чтобы проверять бета-релизы.',
    };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      status: 'offline',
      repo,
      checkedAt,
      summary: null,
      message: 'Нет подключения к интернету. Приложение продолжает работать полностью офлайн.',
    };
  }

  const currentVersion = await getActiveAppVersion();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 10_000);

  try {
    const response = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=10`, {
      headers: {
        Accept: 'application/vnd.github+json',
      },
      cache: 'no-store',
      signal: controller.signal,
    });

    if (response.status === 404) {
      return {
        status: 'not-found',
        repo,
        checkedAt,
        summary: null,
        message: `Репозиторий ${repo} не найден или пока не является публичным.`,
      };
    }

    if (response.status === 403 || response.status === 429) {
      return {
        status: 'rate-limited',
        repo,
        checkedAt,
        summary: null,
        message: 'Превышен часовой лимит запросов GitHub API. Попробуйте проверить чуть позже.',
      };
    }

    if (!response.ok) {
      return {
        status: 'error',
        repo,
        checkedAt,
        summary: null,
        message: `GitHub вернул ошибку HTTP ${response.status}. Попробуйте повторить позже.`,
      };
    }

    const raw = (await response.json()) as unknown;
    const summary = parseGitHubReleases(raw, currentVersion);

    if (!summary.latest) {
      return {
        status: 'ok',
        repo,
        checkedAt,
        summary,
        message: 'В репозитории ещё нет опубликованных бета-релизов.',
      };
    }

    return {
      status: 'ok',
      repo,
      checkedAt,
      summary,
      message: summary.hasUpdate
        ? `Доступна новая версия ${summary.latest.version}`
        : `Установлена актуальная версия (${currentVersion})`,
    };
  } catch {
    return {
      status: 'offline',
      repo,
      checkedAt,
      summary: null,
      message: 'Не удалось связаться с GitHub (офлайн или нестабильная сеть). Учебник работает локально.',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

async function resolveWebBundleChecksum(release: UpdateReleaseInfo): Promise<string | null> {
  if (release.webBundleChecksum) {
    const direct = extractSha256Hex(release.webBundleChecksum);
    if (direct) return direct;
  }

  if (release.webBundleChecksumUrl && isAllowedDownloadUrl(release.webBundleChecksumUrl)) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 10_000);
    try {
      const res = await fetch(release.webBundleChecksumUrl, {
        cache: 'no-store',
        signal: controller.signal,
      });
      if (res.ok) {
        const text = await res.text();
        return extractSha256Hex(text);
      }
    } catch {
      return null;
    } finally {
      window.clearTimeout(timer);
    }
  }

  return null;
}

/**
 * Downloads and activates the OTA web-bundle.zip inside the native iOS/Android shell.
 * Passes the verified SHA-256 checksum required by Capgo CapacitorUpdater v9, then
 * immediately reloads the WebView into the new bundle upon completion.
 */
export async function installNativeOtaUpdate(
  release: UpdateReleaseInfo,
  onProgress?: (percent: number) => void
): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    throw new Error('Обновление по воздуху доступно внутри установленного приложения (.APK / .IPA).');
  }
  if (!release.webBundleUrl || !isAllowedDownloadUrl(release.webBundleUrl)) {
    throw new Error('В этом релизе отсутствует проверенный архив web-bundle.zip для OTA.');
  }

  const checksum = await resolveWebBundleChecksum(release);
  if (!checksum) {
    throw new Error(
      'В этом релизе не найдена контрольная сумма SHA-256 для web-bundle.zip. Проверьте наличие нового релиза.'
    );
  }

  let listenerHandle: { remove: () => Promise<void> } | null = null;
  try {
    listenerHandle = await CapacitorUpdater.addListener('updaterEvent', (event) => {
      if (event.type === 'download' && typeof event.data?.percent === 'number') {
        onProgress?.(Math.max(0, Math.min(100, Math.round(event.data.percent))));
      }
    });

    onProgress?.(5);
    const bundle = await CapacitorUpdater.download({
      url: release.webBundleUrl,
      version: stripLeadingV(release.version),
      checksum,
    });

    onProgress?.(100);
    // set() activates the downloaded bundle and immediately reloads the WebView
    await CapacitorUpdater.set({ id: bundle.id });
  } finally {
    if (listenerHandle) {
      await listenerHandle.remove().catch(() => {});
    }
  }
}
