// Builds a signed Android APK.  Needs Android Studio (Android SDK) and Java 21.
//   cd mobile && npm run apk         → shop app  "Uthaya Milk"
//        frontend/public/download/uthaya-milk.apk  (→ https://uthayamilkproduct.com.lk/download/uthaya-milk.apk)
//   cd mobile && npm run apk:admin   → admin app "Uthaya Admin" (opens /admin)
//        mobile/dist/uthaya-milk-admin.apk  (NOT put on the website — send it to the shop owner's phone yourself)
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const android = path.join(root, 'android');
const flavor = process.argv[2] === 'admin' ? 'admin' : 'shop';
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

// Admin app: same settings, but it starts at /admin and has its own user-agent tag.
// (A file in src/admin/assets replaces the one cap sync writes to src/main/assets.)
const config = JSON.parse(fs.readFileSync(path.join(android, 'app', 'src', 'main', 'assets', 'capacitor.config.json'), 'utf8'));
config.appId = 'lk.com.uthayamilkproduct.admin';
config.appName = 'Uthaya Admin';
config.server.url = config.server.url.replace(/\/+$/, '') + '/admin';
config.appendUserAgent = 'UthayaMilkApp UthayaMilkAdmin';
const adminAssets = path.join(android, 'app', 'src', 'admin', 'assets');
fs.mkdirSync(adminAssets, { recursive: true });
fs.writeFileSync(path.join(adminAssets, 'capacitor.config.json'), JSON.stringify(config, null, 2));

const Flavor = flavor[0].toUpperCase() + flavor.slice(1);
run(`"${gradlew}" assemble${Flavor}Release`, android, env);

const apk = path.join(android, 'app', 'build', 'outputs', 'apk', flavor, 'release', `app-${flavor}-release.apk`);
const dest = flavor === 'admin'
  ? path.join(root, 'dist', 'uthaya-milk-admin.apk')
  : path.resolve(root, '..', 'frontend', 'public', 'download', 'uthaya-milk.apk');
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.copyFileSync(apk, dest);
console.log(`\nAPK ready: ${dest} (${(fs.statSync(dest).size / 1024 / 1024).toFixed(1)} MB)`);
if (flavor === 'shop') console.log('Publish it with:  cd .. && npm run deploy');
else console.log("Send this file to the shop owner's phone (WhatsApp, Google Drive or USB). Do not put it on the website.");
