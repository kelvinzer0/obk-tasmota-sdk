import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const nodeModulesDir = path.join(appDir, 'node_modules');
// Upstream Fastlane metadata lives at the repository root so fdroidserver's
// fastlane scanner finds it even though the Gradle build subdir is android/app.
const fastlaneDir = path.resolve(appDir, '..', '..', 'fastlane', 'metadata', 'android', 'en-US');
const failures = [];
const checks = [];

function check(name, condition, detail = '') {
  checks.push({ name, ok: Boolean(condition), detail });
  if (!condition) failures.push(detail ? `${name}: ${detail}` : name);
}

function readText(file) {
  return fs.readFileSync(file, 'utf8');
}

function readJson(file) {
  return JSON.parse(readText(file));
}

function walk(dir, visit, skipDirs = new Set(['.git', '.expo', '.gradle', 'build'])) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.isDirectory() && skipDirs.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath, visit, skipDirs);
    } else if (entry.isFile()) {
      visit(fullPath, entry.name);
    }
  }
}

function imageDimensions(file) {
  const buffer = fs.readFileSync(file);
  if (
    buffer.length >= 24 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return { type: 'png', width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  }
  if (buffer.length >= 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < buffer.length) {
      if (buffer[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      const marker = buffer[offset + 1];
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
        return {
          type: 'jpeg',
          width: buffer.readUInt16BE(offset + 7),
          height: buffer.readUInt16BE(offset + 5),
        };
      }
      if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
        offset += 2;
      } else {
        offset += 2 + buffer.readUInt16BE(offset + 2);
      }
    }
  }
  return null;
}

const forbiddenPackageNames = [
  /^expo-location$/,
  /^expo-notifications$/,
  /^expo-application$/,
  /^@react-native-firebase\//,
  /^firebase$/,
  /^firebase-/,
  /^@react-native-google-signin\//,
  /^react-native-google-signin$/,
  /^react-native-mlkit/,
  /^@react-native-mlkit\//,
  /^play-services/,
  /^com\.google\.android\.gms/,
  /^com\.google\.firebase/,
  /^com\.google\.mlkit/,
  /^com\.android\.installreferrer/,
];

const forbiddenNativePatterns = [
  /com\.google\.android\.gms/,
  /com\.google\.firebase/,
  /com\.google\.mlkit/,
  /com\.android\.installreferrer/,
  /com\.google\.android\.play/,
  /play-services-/,
  /firebase-(?:analytics|messaging|crashlytics|components|core)/,
  /mlkit/,
];

const packageJson = readJson(path.join(appDir, 'package.json'));
const packageLock = readJson(path.join(appDir, 'package-lock.json'));
const appJson = readJson(path.join(appDir, 'app.json'));

// 1. Dependency declaration and lockfile must not contain proprietary/GMS packages.
const declaredDeps = {
  ...(packageJson.dependencies ?? {}),
  ...(packageJson.devDependencies ?? {}),
  ...(packageJson.optionalDependencies ?? {}),
};
for (const name of Object.keys(declaredDeps)) {
  check(`No forbidden declared dependency: ${name}`, !forbiddenPackageNames.some((re) => re.test(name)));
}

const lockPackageNames = Object.keys(packageLock.packages ?? {}).map((key) =>
  key.replace(/^node_modules\//, '').replace(/^.*\/node_modules\//, ''),
);
for (const name of lockPackageNames) {
  check(`No forbidden lockfile dependency: ${name}`, !forbiddenPackageNames.some((re) => re.test(name)));
}

const requiredDeps = ['react-native-get-location', 'jsqr', 'jpeg-js', 'base64-js'];
for (const dep of requiredDeps) {
  check(`Required FOSS dependency present: ${dep}`, Boolean(declaredDeps[dep]));
}

// 2. Expo must compile all native modules from source, not npm-shipped AARs.
const buildFromSource = packageJson.expo?.autolinking?.android?.buildFromSource;
check(
  'Expo autolinking builds all Android modules from source',
  Array.isArray(buildFromSource) && buildFromSource.includes('.*'),
);
check(
  'postinstall applies expo-camera patch and removes prebuilt Maven repos',
  typeof packageJson.scripts?.postinstall === 'string' &&
    packageJson.scripts.postinstall.includes('apply-patches.mjs'),
);

// 3. Check installed node_modules: forbidden package dirs, local-maven-repo, native refs.
let localMavenRepos = [];
let forbiddenPackagesInstalled = [];
let forbiddenNativeHits = [];
const nativeFilePattern = /(?:AndroidManifest\.xml|(?:^|\/)(?:build\.gradle|build\.gradle\.kts|settings\.gradle|settings\.gradle\.kts|gradle\.properties|.*\.pro|.*\.toml)|\.(?:kt|java))$/;
const scannedNativeRoots = [nodeModulesDir, path.join(appDir, 'modules')];
for (const root of scannedNativeRoots) {
  walk(root, (fullPath, name) => {
    if (name === 'local-maven-repo') localMavenRepos.push(fullPath);
    if (fullPath.includes(`${path.sep}android${path.sep}`) && nativeFilePattern.test(fullPath)) {
      const content = readText(fullPath);
      for (const pattern of forbiddenNativePatterns) {
        if (pattern.test(content)) {
          forbiddenNativeHits.push(`${path.relative(appDir, fullPath)} (${pattern})`);
          break;
        }
      }
    }
    if (name === 'package.json' && path.basename(path.dirname(fullPath)) !== 'node_modules') {
      try {
        const installedName = readJson(fullPath).name;
        if (installedName && forbiddenPackageNames.some((re) => re.test(installedName))) {
          forbiddenPackagesInstalled.push(`${installedName} @ ${path.relative(appDir, fullPath)}`);
        }
      } catch {
        // Ignore malformed nested test fixtures.
      }
    }
  }, new Set(['.git', '.expo', '.gradle', 'build', 'local-maven-repo']));
}
// local-maven-repo directories are skipped by walk's skipDirs; search them explicitly.
function findLocalMavenRepos(dir, depth = 0) {
  if (depth > 8) return;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.name === 'local-maven-repo') {
      localMavenRepos.push(fullPath);
    } else if (entry.name !== '.git' && entry.name !== 'android') {
      findLocalMavenRepos(fullPath, depth + 1);
    }
  }
}
findLocalMavenRepos(nodeModulesDir);

check('No local-maven-repo prebuilt AAR directories in node_modules', localMavenRepos.length === 0, localMavenRepos.slice(0, 5).join(', '));
check('No forbidden packages installed in node_modules', forbiddenPackagesInstalled.length === 0, forbiddenPackagesInstalled.slice(0, 5).join(', '));
check('No GMS/Firebase/ML Kit/installreferrer references in native sources', forbiddenNativeHits.length === 0, forbiddenNativeHits.slice(0, 8).join(', '));

const cameraBuildGradle = path.join(nodeModulesDir, 'expo-camera', 'android', 'build.gradle');
check(
  'expo-camera is installed and patched without ML Kit',
  fs.existsSync(cameraBuildGradle) &&
    !readText(cameraBuildGradle).includes('com.google.mlkit:barcode-scanning'),
);

// 4. App source must not import removed Expo modules or proprietary SDKs.
const sourceForbidden = [
  /from\s+['"]expo-location['"]/,
  /from\s+['"]expo-notifications['"]/,
  /from\s+['"]expo-application['"]/,
  /from\s+['"]@react-native-firebase\//,
  /from\s+['"]react-native-mlkit/,
  /from\s+['"]@react-native-google-signin\//,
  /from\s+['"]react-native-google-signin['"]/,
];
let sourceHits = [];
walk(path.join(appDir, 'src'), (fullPath) => {
  if (!/\.(?:ts|tsx|js|jsx)$/.test(fullPath)) return;
  const content = readText(fullPath);
  for (const pattern of sourceForbidden) {
    if (pattern.test(content)) sourceHits.push(`${path.relative(appDir, fullPath)} (${pattern})`);
  }
});
const appTsx = readText(path.join(appDir, 'App.tsx'));
for (const pattern of sourceForbidden) {
  if (pattern.test(appTsx)) sourceHits.push(`App.tsx (${pattern})`);
}
check('No forbidden imports in app source', sourceHits.length === 0, sourceHits.slice(0, 8).join(', '));

// 5. Expo config checks.
const androidConfig = appJson.expo?.android ?? {};
const permissions = androidConfig.permissions ?? [];
const pluginStrings = JSON.stringify(appJson.expo?.plugins ?? []);
check('Android package is com.obktasmota.example', androidConfig.package === 'com.obktasmota.example');
check('Android versionCode is a positive integer', Number.isInteger(androidConfig.versionCode) && androidConfig.versionCode > 0);
check('Android permissions include INTERNET, COARSE_LOCATION, POST_NOTIFICATIONS', ['INTERNET', 'ACCESS_COARSE_LOCATION', 'POST_NOTIFICATIONS'].every((p) => permissions.includes(p)));
check('Android permissions do not request FINE_LOCATION', !permissions.includes('ACCESS_FINE_LOCATION'));
check('Android blocks SYSTEM_ALERT_WINDOW', (androidConfig.blockedPermissions ?? []).includes('android.permission.SYSTEM_ALERT_WINDOW'));
check('Expo plugins do not include expo-location/expo-notifications', !/expo-location|expo-notifications/.test(pluginStrings));
const cameraPlugin = (appJson.expo?.plugins ?? []).find((plugin) => Array.isArray(plugin) && plugin[0] === 'expo-camera');
check('expo-camera barcodeScannerEnabled is false', Boolean(cameraPlugin && cameraPlugin[1]?.barcodeScannerEnabled === false));

// 6. Fastlane metadata checks.
const requiredFiles = [
  'title.txt',
  'short_description.txt',
  'full_description.txt',
  'images/icon.png',
  'changelogs/1.txt',
];
for (const relative of requiredFiles) {
  check(`Fastlane metadata exists: ${relative}`, fs.existsSync(path.join(fastlaneDir, relative)));
}

if (fs.existsSync(fastlaneDir)) {
  const title = fs.existsSync(path.join(fastlaneDir, 'title.txt'))
    ? readText(path.join(fastlaneDir, 'title.txt')).trim()
    : '';
  const shortDescription = fs.existsSync(path.join(fastlaneDir, 'short_description.txt'))
    ? readText(path.join(fastlaneDir, 'short_description.txt')).trim()
    : '';
  const fullDescription = fs.existsSync(path.join(fastlaneDir, 'full_description.txt'))
    ? readText(path.join(fastlaneDir, 'full_description.txt')).trim()
    : '';
  check('Fastlane title is non-empty', title.length > 0);
  check('Fastlane short description is 1-80 characters', shortDescription.length > 0 && shortDescription.length < 80, `length=${shortDescription.length}`);
  check('Fastlane short description has no trailing period', !shortDescription.endsWith('.'));
  check('Fastlane full description is non-empty', fullDescription.length > 0);

  const changelogFiles = ['1.txt', '11.txt', '12.txt'];
  for (const changelog of changelogFiles) {
    const changelogPath = path.join(fastlaneDir, 'changelogs', changelog);
    const text = fs.existsSync(changelogPath) ? readText(changelogPath).trim() : '';
    check(`Fastlane changelog ${changelog} is present and <=500 characters`, text.length > 0 && text.length <= 500, `length=${text.length}`);
  }

  const iconPath = path.join(fastlaneDir, 'images', 'icon.png');
  if (fs.existsSync(iconPath)) {
    const icon = imageDimensions(iconPath);
    check('Fastlane icon is a 512x512 PNG', Boolean(icon && icon.type === 'png' && icon.width === 512 && icon.height === 512), JSON.stringify(icon));
  }
  const screenshotsDir = path.join(fastlaneDir, 'images', 'phoneScreenshots');
  const screenshots = fs.existsSync(screenshotsDir)
    ? fs.readdirSync(screenshotsDir).filter((name) => /^\d+\.(?:jpg|jpeg|png)$/i.test(name)).sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
    : [];
  check('Fastlane has at least 4 phone screenshots', screenshots.length >= 4, `count=${screenshots.length}`);
  const badScreenshots = screenshots.filter((name) => {
    const dimensions = imageDimensions(path.join(screenshotsDir, name));
    return !dimensions || dimensions.width !== 1080 || dimensions.height !== 2340;
  });
  check('All phone screenshots are 1080x2340 JPEG/PNG', badScreenshots.length === 0, badScreenshots.join(', '));
}

const failed = checks.filter((entry) => !entry.ok);
for (const entry of checks) {
  if (!entry.ok) console.error(`FAIL  ${entry.name}${entry.detail ? ` — ${entry.detail}` : ''}`);
}
if (failed.length > 0) {
  console.error(`\nF-Droid compliance check failed: ${failed.length} of ${checks.length} checks failed.`);
  process.exit(1);
}
console.log(`F-Droid compliance check passed (${checks.length} checks).`);
