import fs from 'node:fs';

/**
 * Generates an AltStore / SideStore compatible apps.json source feed
 * from the GitHub Releases API JSON list (preserving older beta versions).
 * Usage: node scripts/generate-sidestore-feed.mjs <repo> <releases.json> <output.json>
 */
const repo = process.argv[2] || '';
const releasesPath = process.argv[3] || '';
const outputPath = process.argv[4] || 'sidestore-apps.json';

if (!repo || !releasesPath || !fs.existsSync(releasesPath)) {
  console.error('Usage: node scripts/generate-sidestore-feed.mjs <owner/repo> <releases.json> <output.json>');
  process.exit(1);
}

const rawReleases = JSON.parse(fs.readFileSync(releasesPath, 'utf8'));
const versions = [];

for (const rel of Array.isArray(rawReleases) ? rawReleases : []) {
  if (!rel || rel.draft) continue;
  const assets = Array.isArray(rel.assets) ? rel.assets : [];
  const ipa = assets.find((a) => typeof a?.name === 'string' && a.name.toLowerCase().endsWith('.ipa'));
  if (!ipa || typeof ipa.browser_download_url !== 'string') continue;

  const cleanVersion = String(rel.tag_name || '0.1.0').replace(/^v/i, '');
  versions.push({
    version: cleanVersion,
    date: rel.published_at || new Date().toISOString(),
    localizedDescription: String(rel.body || 'Бета-обновление Токарного Атласа ЧПУ').slice(0, 1200),
    downloadURL: ipa.browser_download_url,
    size: typeof ipa.size === 'number' ? ipa.size : 0,
    minOSVersion: '16.0',
  });
}

const feed = {
  name: 'Токарный Атлас ЧПУ (Beta)',
  identifier: 'ru.cncatlas.fanuc.source',
  subtitle: 'Офлайн-учебник и симулятор FANUC 0i',
  description: 'Публичный бета-канал сборок Токарного Атласа ЧПУ для SideStore / AltStore.',
  website: `https://github.com/${repo}`,
  apps: [
    {
      name: 'Токарный Атлас ЧПУ',
      bundleIdentifier: 'ru.cncatlas.fanuc',
      developerName: repo.split('/')[0] || 'CNC Atlas',
      subtitle: 'Интерактивный учебник и справочник FANUC 0i',
      localizedDescription:
        'Полностью офлайн-учебник и симулятор токарного ЧПУ FANUC 0i-TF Plus / 0i-TF / 0i-TD с 2D/3D-тренажёрами и обновлениями по воздуху.',
      tintColor: '#008fa8',
      category: 'education',
      versions: versions.slice(0, 20),
    },
  ],
};

fs.writeFileSync(outputPath, `${JSON.stringify(feed, null, 2)}\n`, 'utf8');
console.log(`[sidestore-feed] Generated ${outputPath} with ${feed.apps[0].versions.length} IPA versions`);
