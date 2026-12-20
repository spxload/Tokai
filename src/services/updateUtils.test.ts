import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compareVersions,
  extractSha256Hex,
  isAllowedDownloadUrl,
  isValidGithubRepo,
  normalizeGithubRepo,
  parseChangelogLines,
  parseGitHubReleases,
  stripLeadingV,
} from './updateUtils.ts';

test('validates and normalizes GitHub repository slugs strictly', () => {
  assert.equal(isValidGithubRepo('ivan/tokarny-atlas'), true);
  assert.equal(isValidGithubRepo('my-org.1/fanuc_0i.app'), true);
  assert.equal(isValidGithubRepo('../etc/passwd'), false);
  assert.equal(isValidGithubRepo('https://evil.example/a/b'), false);
  assert.equal(isValidGithubRepo('onlyowner'), false);

  assert.equal(normalizeGithubRepo('https://github.com/ivan/tokarny-atlas.git'), 'ivan/tokarny-atlas');
  assert.equal(normalizeGithubRepo('  ivan/tokarny-atlas  '), 'ivan/tokarny-atlas');
  assert.equal(normalizeGithubRepo('http://github.com/ivan/tokarny-atlas'), null);
  assert.equal(normalizeGithubRepo('https://evil.com/ivan/tokarny-atlas'), null);
});

test('enforces HTTPS and GitHub host allowlist on all download URLs', () => {
  assert.equal(
    isAllowedDownloadUrl('https://github.com/ivan/tokarny-atlas/releases/download/v0.1.5-beta/web-bundle.zip'),
    true
  );
  assert.equal(
    isAllowedDownloadUrl('https://objects.githubusercontent.com/github-production-release-asset/123'),
    true
  );
  assert.equal(
    isAllowedDownloadUrl('https://release-assets.githubusercontent.com/asset/456'),
    true
  );
  assert.equal(isAllowedDownloadUrl('http://github.com/ivan/repo/file.zip'), false);
  assert.equal(isAllowedDownloadUrl('javascript:alert(1)'), false);
  assert.equal(isAllowedDownloadUrl('https://github.com.evil.example/file.zip'), false);
});

test('compares beta, dev, and stable version tags accurately', () => {
  assert.ok(compareVersions('v0.1.12-beta', 'v0.1.9-beta') > 0);
  assert.ok(compareVersions('v0.1.2-beta', 'v0.1.0-dev') > 0);
  assert.ok(compareVersions('v0.1.1-beta', 'v0.1.1-beta') === 0);
  assert.ok(compareVersions('v0.1.12', 'v0.1.12-beta') > 0);
  assert.ok(compareVersions('v0.1.5-beta.2', 'v0.1.5-beta.1') > 0);
  assert.ok(compareVersions('v0.2.0-beta', 'v0.1.99-beta') > 0);
  assert.equal(stripLeadingV('v0.1.12-beta'), '0.1.12-beta');
});

test('parses changelog lines as plain safe text without markdown clutter', () => {
  const lines = parseChangelogLines(`
## Что изменилось (v0.1.5-beta)
- Исправлена геометрия **G41/G42** в [Уроке 02](https://example.com)
* Добавлен \`web-bundle.zip\`
---
`);
  assert.equal(lines.length, 3);
  assert.equal(lines[0], 'Что изменилось (v0.1.5-beta)');
  assert.equal(lines[1], 'Исправлена геометрия G41/G42 в Уроке 02');
  assert.equal(lines[2], 'Добавлен web-bundle.zip');
});

test('parses GitHub Releases list, filters drafts & untrusted URLs, and detects newer beta', () => {
  const raw = [
    {
      id: 1,
      tag_name: 'v0.1.99-beta',
      draft: true,
      prerelease: true,
      assets: [],
    },
    {
      id: 2,
      tag_name: 'v0.1.8-beta',
      name: 'Токарный Атлас ЧПУ v0.1.8-beta',
      body: '- Новая 3D-деталь\n- Офлайн-шрифты',
      draft: false,
      prerelease: true,
      published_at: '2026-12-20T12:00:00Z',
      html_url: 'https://github.com/ivan/atlas/releases/tag/v0.1.8-beta',
      assets: [
        {
          name: 'web-bundle.zip',
          browser_download_url: 'https://github.com/ivan/atlas/releases/download/v0.1.8-beta/web-bundle.zip',
        },
        {
          name: 'tokarny-atlas-v0.1.8-beta.apk',
          browser_download_url: 'https://github.com/ivan/atlas/releases/download/v0.1.8-beta/tokarny-atlas-v0.1.8-beta.apk',
        },
        {
          name: 'tokarny-atlas-v0.1.8-beta.ipa',
          browser_download_url: 'https://evil.example/spoof.ipa',
        },
      ],
    },
    {
      id: 3,
      tag_name: 'v0.1.7-beta',
      name: 'v0.1.7-beta',
      body: '- Предыдущая бета',
      draft: false,
      prerelease: true,
      published_at: '2026-12-19T12:00:00Z',
      html_url: 'https://github.com/ivan/atlas/releases/tag/v0.1.7-beta',
      assets: [],
    },
  ];

  const summary = parseGitHubReleases(raw, 'v0.1.7-beta');
  assert.equal(summary.hasUpdate, true);
  assert.equal(summary.latest?.version, 'v0.1.8-beta');
  assert.equal(summary.history.length, 2);
  assert.ok(summary.latest?.webBundleUrl?.endsWith('web-bundle.zip'));
  assert.ok(summary.latest?.apkUrl?.endsWith('.apk'));
  // Untrusted host must be rejected!
  assert.equal(summary.latest?.ipaUrl, null);
});

test('extracts and validates SHA-256 checksums for Capgo v9 OTA bundles', () => {
  const sampleHash = '68f1ab9e93471d3f31db9103f8a8609f10e6cea76788a62e0c8ffabd8fb079f4';
  assert.equal(extractSha256Hex(`sha256:${sampleHash.toUpperCase()}`), sampleHash);
  assert.equal(extractSha256Hex(`${sampleHash}  web-bundle.zip\n`), sampleHash);
  assert.equal(extractSha256Hex(sampleHash), sampleHash);
  assert.equal(extractSha256Hex('sha256:not-a-valid-hash'), null);
  assert.equal(extractSha256Hex(''), null);

  // Asset digest takes priority, and OTA-only release (without APK/IPA) parses cleanly
  const otaOnly = parseGitHubReleases(
    [
      {
        id: 10,
        tag_name: 'v0.1.9-beta',
        name: 'Токарный Атлас ЧПУ v0.1.9-beta (OTA)',
        body: '- Добавлены резьбы\n- web-bundle.zip SHA-256: 0000000000000000000000000000000000000000000000000000000000000000',
        draft: false,
        prerelease: true,
        published_at: '2026-12-20T20:00:00Z',
        html_url: 'https://github.com/ivan/atlas/releases/tag/v0.1.9-beta',
        assets: [
          {
            name: 'web-bundle.zip',
            digest: `sha256:${sampleHash}`,
            browser_download_url: 'https://github.com/ivan/atlas/releases/download/v0.1.9-beta/web-bundle.zip',
          },
          {
            name: 'web-bundle.sha256',
            browser_download_url: 'https://github.com/ivan/atlas/releases/download/v0.1.9-beta/web-bundle.sha256',
          },
        ],
      },
    ],
    'v0.1.8-beta'
  );
  assert.equal(otaOnly.hasUpdate, true);
  assert.equal(otaOnly.latest?.webBundleChecksum, sampleHash);
  assert.ok(otaOnly.latest?.webBundleChecksumUrl?.endsWith('web-bundle.sha256'));
  assert.equal(otaOnly.latest?.apkUrl, null);
  assert.equal(otaOnly.latest?.ipaUrl, null);

  // Fallback to release body SHA-256 when asset digest is absent
  const bodyFallback = parseGitHubReleases(
    [
      {
        id: 11,
        tag_name: 'v0.1.10-beta',
        body: `web-bundle.zip SHA-256: \`${sampleHash}\``,
        draft: false,
        prerelease: true,
        assets: [
          {
            name: 'web-bundle.zip',
            browser_download_url: 'https://github.com/ivan/atlas/releases/download/v0.1.10-beta/web-bundle.zip',
          },
        ],
      },
    ],
    'v0.1.9-beta'
  );
  assert.equal(bodyFallback.latest?.webBundleChecksum, sampleHash);
});
