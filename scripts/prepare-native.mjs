import fs from 'node:fs';
import path from 'node:path';

const platform = process.argv[2];
const shortVersion = (process.argv[3] || '0.1.0').replace(/^v/i, '').split('-')[0] || '0.1.0';
const buildNumber = String(Math.max(1, Number.parseInt(process.argv[4] || '1', 10) || 1));

function patchAndroid() {
  const gradlePath = path.resolve('android/app/build.gradle');
  if (!fs.existsSync(gradlePath)) {
    throw new Error(`Android build.gradle not found at ${gradlePath}`);
  }

  let gradle = fs.readFileSync(gradlePath, 'utf8');
  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${buildNumber}`);
  gradle = gradle.replace(/versionName\s+"[^"]*"/, `versionName "${shortVersion}-beta.${buildNumber}"`);

  // Enable optional release signing via CI environment variables (zero hardcoded secrets)
  if (process.env.ANDROID_KEYSTORE_PATH && !gradle.includes('signingConfigs')) {
    const signingBlock = `
    signingConfigs {
        release {
            storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))
            storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
            keyAlias System.getenv("ANDROID_KEY_ALIAS")
            keyPassword System.getenv("ANDROID_KEY_PASSWORD")
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release`;
    gradle = gradle.replace(/buildTypes\s*\{\s*release\s*\{/, signingBlock);
  }

  fs.writeFileSync(gradlePath, gradle, 'utf8');

  const manifestPath = path.resolve('android/app/src/main/AndroidManifest.xml');
  if (fs.existsSync(manifestPath)) {
    let manifest = fs.readFileSync(manifestPath, 'utf8');
    if (!manifest.includes('android:usesCleartextTraffic')) {
      manifest = manifest.replace(
        '<application',
        '<application\n        android:usesCleartextTraffic="false"'
      );
      fs.writeFileSync(manifestPath, manifest, 'utf8');
    }
  }

  console.log(`[prepare-native] Android patched: versionName=${shortVersion}-beta.${buildNumber}, versionCode=${buildNumber}`);
}

function setPlistKey(plist, key, valueXml) {
  const regex = new RegExp(`(<key>${key}</key>\\s*)(<[^>]+>[^<]*</[^>]+>|<true\\s*/>|<false\\s*/>)`, 'm');
  if (regex.test(plist)) {
    return plist.replace(regex, `$1${valueXml}`);
  }
  return plist.replace(/<\/dict>\s*<\/plist>/, `    <key>${key}</key>\n    ${valueXml}\n</dict>\n</plist>`);
}

function patchIos() {
  const plistPath = path.resolve('ios/App/App/Info.plist');
  if (!fs.existsSync(plistPath)) {
    throw new Error(`iOS Info.plist not found at ${plistPath}`);
  }

  let plist = fs.readFileSync(plistPath, 'utf8');
  plist = setPlistKey(plist, 'CFBundleDisplayName', '<string>Токарный Атлас ЧПУ</string>');
  plist = setPlistKey(plist, 'CFBundleShortVersionString', `<string>${shortVersion}</string>`);
  plist = setPlistKey(plist, 'CFBundleVersion', `<string>${buildNumber}</string>`);
  plist = setPlistKey(plist, 'ITSAppUsesNonExemptEncryption', '<false/>');
  plist = setPlistKey(plist, 'UIRequiresFullScreen', '<false/>');
  fs.writeFileSync(plistPath, plist, 'utf8');

  const pbxPath = path.resolve('ios/App/App.xcodeproj/project.pbxproj');
  if (fs.existsSync(pbxPath)) {
    let pbx = fs.readFileSync(pbxPath, 'utf8');
    pbx = pbx.replace(/MARKETING_VERSION\s*=\s*[^;]+;/g, `MARKETING_VERSION = ${shortVersion};`);
    pbx = pbx.replace(/CURRENT_PROJECT_VERSION\s*=\s*[^;]+;/g, `CURRENT_PROJECT_VERSION = ${buildNumber};`);
    pbx = pbx.replace(/TARGETED_DEVICE_FAMILY\s*=\s*[^;]+;/g, 'TARGETED_DEVICE_FAMILY = "1,2";');
    fs.writeFileSync(pbxPath, pbx, 'utf8');
  }

  console.log(`[prepare-native] iOS patched: CFBundleShortVersionString=${shortVersion}, CFBundleVersion=${buildNumber}`);
}

if (platform === 'android') {
  patchAndroid();
} else if (platform === 'ios') {
  patchIos();
} else {
  console.error('Usage: node scripts/prepare-native.mjs <android|ios> <shortVersion> <buildNumber>');
  process.exit(1);
}
