import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// `expo prebuild` regenerates android/app/build.gradle from the Expo template,
// which only wires the release build type to the debug keystore. The Android CI
// workflow uses this script after prebuild to restore the release signing config
// that reads keystoreFile/keyAlias/storePassword/keyPassword Gradle properties.
// F-Droid builds do not run this script: they strip signingConfig lines themselves
// and sign the resulting unsigned APK with F-Droid's own key.
const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const buildGradlePath = path.join(appDir, 'android', 'app', 'build.gradle');

if (!fs.existsSync(buildGradlePath)) {
  console.error(`Missing generated Gradle file: ${buildGradlePath}`);
  process.exit(1);
}

let source = fs.readFileSync(buildGradlePath, 'utf8');

if (source.includes('signingConfigs.release')) {
  console.log('Release signing config is already present.');
  process.exit(0);
}

const debugSigningBlock = `        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }`;

const releaseSigningBlock = `        release {
            def keystorePath = findProperty('keystoreFile') ?: 'release.keystore'
            def alias = findProperty('keyAlias') ?: 'obk-tasmota-example'
            storeFile file(keystorePath)
            storePassword findProperty('storePassword') ?: ''
            keyAlias alias
            keyPassword findProperty('keyPassword') ?: ''
        }`;

if (!source.includes(debugSigningBlock)) {
  console.error('Could not find the generated debug signingConfig block in android/app/build.gradle');
  process.exit(1);
}

source = source.replace(debugSigningBlock, `${debugSigningBlock}\n${releaseSigningBlock}`);

const buildTypesIndex = source.indexOf('buildTypes {');
const releaseTypeIndex =
  buildTypesIndex === -1 ? -1 : source.indexOf('        release {', buildTypesIndex);
if (releaseTypeIndex === -1) {
  console.error('Could not find the generated release buildType in android/app/build.gradle');
  process.exit(1);
}

const beforeReleaseType = source.slice(0, releaseTypeIndex);
const releaseType = source.slice(releaseTypeIndex);
const updatedReleaseType = releaseType.replace(
  'signingConfig signingConfigs.debug',
  'signingConfig signingConfigs.release',
);
if (updatedReleaseType === releaseType) {
  console.error('Could not update the release buildType signingConfig in android/app/build.gradle');
  process.exit(1);
}

fs.writeFileSync(buildGradlePath, beforeReleaseType + updatedReleaseType);
console.log('Configured Android release signing in android/app/build.gradle.');
