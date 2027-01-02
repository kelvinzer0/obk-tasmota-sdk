import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const nodeModulesDir = path.join(appDir, 'node_modules');
const cameraAndroidDir = path.join(nodeModulesDir, 'expo-camera', 'android');
const cameraBuildGradle = path.join(cameraAndroidDir, 'build.gradle');
const patchFile = path.join(appDir, 'patches', 'expo-camera+58.0.15.patch');

if (!fs.existsSync(cameraBuildGradle)) {
  // expo-camera is not installed in this workspace (for example, install only at repo root).
  process.exit(0);
}

const buildGradle = fs.readFileSync(cameraBuildGradle, 'utf8');
if (buildGradle.includes('com.google.mlkit:barcode-scanning')) {
  if (!fs.existsSync(patchFile)) {
    console.error(`Missing expo-camera F-Droid patch: ${patchFile}`);
    process.exit(1);
  }
  try {
    execFileSync('patch', ['-p1', '--forward', '--batch', '-i', patchFile], {
      cwd: cameraAndroidDir,
      stdio: 'inherit',
    });
    console.log('Applied F-Droid expo-camera patch (removed Google ML Kit/GMS barcode scanner).');
  } catch (error) {
    console.error('Failed to apply expo-camera F-Droid patch.');
    console.error(error?.message ?? error);
    process.exit(1);
  }
}

// package.json sets expo.autolinking.android.buildFromSource to ".*", so all Expo
// native modules are compiled from the patched source tree. Remove npm-shipped
// prebuilt AARs (some still contain the unpatched expo-camera ML Kit dependency)
// so F-Droid's source scanner and Gradle cannot pick up prebuilt binaries.
function removePrebuiltMavenRepos(dir) {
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
      fs.rmSync(fullPath, { recursive: true, force: true });
    } else {
      removePrebuiltMavenRepos(fullPath);
    }
  }
}

removePrebuiltMavenRepos(nodeModulesDir);
