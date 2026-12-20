import { useState } from 'react';
import {
  CheckCircle2,
  CloudDownload,
  ExternalLink,
  History,
  RefreshCw,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import {
  BAKED_GITHUB_REPO,
  getConfiguredGithubRepo,
  getRuntimePlatform,
  installNativeOtaUpdate,
  isNativeRuntime,
  saveCustomGithubRepo,
  type UpdateCheckResult,
} from '../../services/updater';
import { isAllowedDownloadUrl } from '../../services/updateUtils';

interface Props {
  open: boolean;
  onClose: () => void;
  currentVersion: string;
  checkResult: UpdateCheckResult | null;
  checking: boolean;
  onCheckNow: (repoOverride?: string) => Promise<void>;
}

function formatDateRu(iso: string): string {
  if (!iso) return '';
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function UpdateModal({
  open,
  onClose,
  currentVersion,
  checkResult,
  checking,
  onCheckNow,
}: Props) {
  const [repoInput, setRepoInput] = useState(() => getConfiguredGithubRepo());
  const [repoError, setRepoError] = useState('');
  const [showRepoEditor, setShowRepoEditor] = useState(() => !getConfiguredGithubRepo());
  const [installing, setInstalling] = useState(false);
  const [progress, setProgress] = useState(0);
  const [installError, setInstallError] = useState('');

  if (!open) return null;

  const platform = getRuntimePlatform();
  const native = isNativeRuntime();
  const latest = checkResult?.summary?.latest ?? null;
  const hasUpdate = checkResult?.summary?.hasUpdate === true;
  const history = checkResult?.summary?.history ?? [];
  const activeRepo = checkResult?.repo || getConfiguredGithubRepo();

  const platformLabel =
    platform === 'ios'
      ? 'iPhone / iPad (iOS)'
      : platform === 'android'
        ? 'Android (.APK)'
        : 'Веб-браузер';

  const handleSaveRepoAndCheck = async () => {
    const saved = saveCustomGithubRepo(repoInput);
    if (!saved) {
      setRepoError('Введите репозиторий в формате owner/repo или ссылку https://github.com/owner/repo');
      return;
    }
    setRepoError('');
    setRepoInput(saved);
    setShowRepoEditor(false);
    await onCheckNow(saved);
  };

  const handleInstallOta = async () => {
    if (!latest) return;
    setInstalling(true);
    setProgress(5);
    setInstallError('');
    try {
      await installNativeOtaUpdate(latest, (pct) => setProgress(pct));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось применить обновление по воздуху.';
      setInstallError(msg);
      setInstalling(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/55 backdrop-blur-xs p-3 sm:p-4 safe-top safe-bottom"
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[88dvh] overflow-y-auto rounded-2xl bg-[#f7f3e8] border border-[#7c7566] shadow-2xl text-[#1e1d19]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 bg-[#efe9da]/95 backdrop-blur-xs border-b border-[#a8a090]">
          <div className="min-w-0">
            <h2 id="update-modal-title" className="text-base font-extrabold tracking-tight text-[#1e1d19]">
              Обновления приложения
            </h2>
            <p className="text-xs text-[#59554b] font-mono mt-0.5">
              Установлено: <span className="font-bold text-[#1e1d19]">{currentVersion}</span> · {platformLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно обновлений"
            className="p-2 rounded-lg border border-[#8f8778] bg-[#faf6ec] text-[#35342f] hover:border-[#1e1d19] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* Status Banner + Manual Check Button */}
          <div className="drafting-card rounded-xl p-3.5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5">
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                {checkResult?.status === 'offline' ? (
                  <WifiOff className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                ) : hasUpdate ? (
                  <CloudDownload className="w-5 h-5 text-[#008fa8] shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#1e1d19]">
                    {checking
                      ? 'Проверяем релизы GitHub...'
                      : checkResult?.message || 'Нажмите «Проверить сейчас», чтобы узнать о новых бета-версиях.'}
                  </div>
                  {activeRepo && (
                    <div className="text-[11px] font-mono text-[#5c564a] mt-0.5 break-all">
                      Источник: github.com/{activeRepo}
                      {!BAKED_GITHUB_REPO && (
                        <button
                          type="button"
                          onClick={() => setShowRepoEditor((v) => !v)}
                          className="ml-2 underline text-[#007a90] hover:text-[#005868] cursor-pointer"
                        >
                          изменить
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled={checking || installing}
                onClick={() => void onCheckNow()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#1e1d19] text-[#faf7f0] text-xs font-bold hover:bg-[#35332d] disabled:opacity-55 transition-colors cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
                <span>{checking ? 'Проверка...' : 'Проверить сейчас'}</span>
              </button>
            </div>

            {/* Optional GitHub repo input when running outside a GitHub Actions build */}
            {showRepoEditor && !BAKED_GITHUB_REPO && (
              <div className="pt-2.5 border-t border-[#c4bca9] space-y-2">
                <label className="block text-xs font-semibold text-[#434038]" htmlFor="gh-repo-input">
                  Публичный репозиторий GitHub (owner/repo)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="gh-repo-input"
                    type="text"
                    value={repoInput}
                    onChange={(e) => setRepoInput(e.target.value)}
                    placeholder="username/tokarny-atlas"
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#fffdf7] border border-[#8a8273] text-xs font-mono text-[#1e1d19] focus:outline-none focus:border-[#008fa8]"
                  />
                  <button
                    type="button"
                    onClick={() => void handleSaveRepoAndCheck()}
                    className="px-3.5 py-2 rounded-lg bg-[#008fa8] text-white text-xs font-bold hover:bg-[#00758a] transition-colors cursor-pointer shrink-0"
                  >
                    Сохранить и проверить
                  </button>
                </div>
                {repoError && <p className="text-xs text-red-700 font-medium">{repoError}</p>}
              </div>
            )}
          </div>

          {/* Latest Release Card + Changelog + OTA / Download Actions */}
          {latest && (
            <div className="drafting-card rounded-xl p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c4bca9] pb-2.5">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-extrabold text-[#1e1d19]">{latest.version}</span>
                    {latest.prerelease && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 border border-amber-700/35 text-[10px] font-mono font-bold text-amber-900">
                        BETA
                      </span>
                    )}
                    {hasUpdate && (
                      <span className="px-1.5 py-0.5 rounded bg-[#d2f5fc] border border-[#009cb8] text-[10px] font-bold text-[#094754]">
                        НОВАЯ ВЕРСИЯ
                      </span>
                    )}
                  </div>
                  {latest.publishedAt && (
                    <div className="text-[11px] text-[#666155] mt-0.5">
                      Опубликовано: {formatDateRu(latest.publishedAt)}
                    </div>
                  )}
                </div>

                {latest.htmlUrl && isAllowedDownloadUrl(latest.htmlUrl) && (
                  <a
                    href={latest.htmlUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#00758a] hover:underline"
                  >
                    <span>Релиз на GitHub</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              {/* Safe Plain-Text Changelog */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#59554b] mb-1.5">
                  Что изменилось с прошлой версии
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-[13px] text-[#282722] leading-relaxed">
                  {latest.changelogLines.map((line, i) => (
                    <li key={`${latest.id}-${i}`} className="flex items-start gap-2">
                      <span className="text-[#008fa8] font-bold mt-0.5 select-none">•</span>
                      <span className="break-words">{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Live OTA Action (Native iOS / Android) */}
              {native && latest.webBundleUrl && isAllowedDownloadUrl(latest.webBundleUrl) && (
                <div className="pt-2 border-t border-[#c4bca9] space-y-2">
                  <button
                    type="button"
                    disabled={installing}
                    onClick={() => void handleInstallOta()}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#008fa8] text-white text-sm font-bold hover:bg-[#00758a] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    <CloudDownload className="w-4 h-4" />
                    <span>
                      {installing
                        ? `Загрузка обновления по воздуху... ${progress}%`
                        : hasUpdate
                          ? `Установить ${latest.version} по воздуху (OTA)`
                          : `Переустановить ${latest.version} по воздуху (OTA)`}
                    </span>
                  </button>

                  {installing && (
                    <div className="w-full h-2 rounded-full bg-[#dfd8c7] overflow-hidden">
                      <div
                        className="h-full bg-[#008fa8] transition-all duration-200"
                        style={{ width: `${Math.max(5, progress)}%` }}
                      />
                    </div>
                  )}

                  {installError && (
                    <p className="text-xs text-red-700 font-medium">{installError}</p>
                  )}

                  <p className="text-[11px] text-[#5c564a] leading-snug">
                    Обновление применяется сразу внутри приложения без переподписи в SideStore и без переустановки APK.
                  </p>
                </div>
              )}

              {/* Direct Package Downloads (.IPA / .APK) */}
              {(latest.ipaUrl || latest.apkUrl) && (
                <div className="pt-2 border-t border-[#c4bca9] space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#59554b]">
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Установочные файлы полной сборки:</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {latest.ipaUrl && isAllowedDownloadUrl(latest.ipaUrl) && (
                      <a
                        href={latest.ipaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#faf6ec] border border-[#7c7566] text-xs font-bold text-[#1e1d19] hover:border-[#1e1d19] transition-colors"
                      >
                        <CloudDownload className="w-3.5 h-3.5 text-[#008fa8]" />
                        <span>Скачать .IPA (SideStore / iPhone)</span>
                      </a>
                    )}
                    {latest.apkUrl && isAllowedDownloadUrl(latest.apkUrl) && (
                      <a
                        href={latest.apkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#faf6ec] border border-[#7c7566] text-xs font-bold text-[#1e1d19] hover:border-[#1e1d19] transition-colors"
                      >
                        <CloudDownload className="w-3.5 h-3.5 text-emerald-700" />
                        <span>Скачать .APK (Android)</span>
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Preserved Release History */}
          {history.length > 1 && (
            <div className="drafting-card rounded-xl p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#434038]">
                <History className="w-3.5 h-3.5 text-[#5c564a]" />
                <span>Предыдущие бета-версии (сохраняются в GitHub Releases)</span>
              </div>
              <div className="divide-y divide-[#d4ccb9]">
                {history.slice(1, 6).map((rel) => (
                  <div key={rel.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="font-mono font-bold text-[#1e1d19]">{rel.version}</span>
                      {rel.publishedAt && (
                        <span className="text-[#666155] ml-2 text-[11px]">{formatDateRu(rel.publishedAt)}</span>
                      )}
                    </div>
                    {rel.htmlUrl && isAllowedDownloadUrl(rel.htmlUrl) && (
                      <a
                        href={rel.htmlUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#00758a] font-semibold hover:underline shrink-0"
                      >
                        Открыть
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="text-[11px] text-[#666155] leading-relaxed">
            Учебник, чертежи, шрифты и 3D-тренажёры полностью встроены в приложение и работают 100% офлайн. Интернет нужен только для проверки и скачивания обновлений.
          </p>
        </div>
      </div>
    </div>
  );
}
