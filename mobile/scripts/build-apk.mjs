// Builds the signed Android APK and copies it to the website's download folder.
//   cd mobile && npm run apk
// Needs Android Studio (Android SDK) and Java 21. Output:
//   frontend/public/download/uthaya-milk.apk  → https://uthayamilkproduct.com.lk/download/uthaya-milk.apk
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const android = path.join(root, 'android');
const run = (cmd, cwd = root, env = process.env) => execSync(cmd, { cwd, stdio: 'inherit', env });

if (!fs.existsSync(path.join(root, 'keystore', 'keystore.properties'))) {
  console.error('Missing mobile/keystore/keystore.properties (the signing key). Restore it from your backup.');
  process.exit(1);
}

// Find the Android SDK and Java if they aren't set
const env = { ...process.env };
if (!env.ANDROID_HOME) {
  const sdk = path.join(os.homedir(), 'AppData', 'Local', 'Android', 'Sdk');
  if (fs.existsSync(sdk)) env.ANDROID_HOME = sdk;
}
if (!env.JAVA_HOME) {
  for (const base of ['C:\\Program Files\\Eclipse Adoptium', 'C:\\Program Files\\Android\\Android Studio']) {
    if (!fs.existsSync(base)) continue;
    const jdk = base.endsWith('Studio') ? path.join(base, 'jbr') : fs.readdirSync(base).filter((d) => d.startsWith('jdk-21')).map((d) => path.join(base, d))[0];
    if (jdk && fs.existsSync(jdk)) { env.JAVA_HOME = jdk; break; }
  }
}
const localProps = path.join(android, 'local.properties');
if (env.ANDROID_HOME && !fs.existsSync(localProps)) {
  fs.writeFileSync(localProps, `sdk.dir=${env.ANDROID_HOME.replace(/\\/g, '\\\\').replace(/:/g, '\\:')}\n`);
}

run('npx cap sync android');
const gradlew = path.join(android, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew');
run(`"${gradlew}" assembleRelease`, android, env);

const apk = path.join(android, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
const dest = path.resolve(root, '..', 'frontend', 'public', 'download', 'uthaya-milk.apk');
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.copyFileSync(apk, dest);
console.log(`\nAPK ready: ${dest} (${(fs.statSync(dest).size / 1024 / 1024).toFixed(1)} MB)`);
console.log('Publish it with:  cd .. && npm run deploy');
