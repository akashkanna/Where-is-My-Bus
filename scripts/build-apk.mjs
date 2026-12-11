import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const rootDir = process.cwd();
const androidDir = path.join(rootDir, 'user-driver', 'android');
const isWindows = process.platform === 'win32';

function run(command, args, env = process.env) {
  const needsShell = isWindows && !command.endsWith('.exe');
  const executable = needsShell && command.includes(' ') ? `"${command}"` : command;
  const result = spawnSync(executable, args, {
    cwd: rootDir,
    env,
    stdio: 'inherit',
    shell: needsShell,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function resolveJavaHome(env) {
  if (env.JAVA_HOME && existsSync(env.JAVA_HOME)) return env.JAVA_HOME;
  if (isWindows && env.LOCALAPPDATA) {
    const jdkBase = path.join(process.env.LOCALAPPDATA, 'WhereIsMyBus', 'jdk21');
    if (existsSync(jdkBase)) {
      const jdkDir = readdirSync(jdkBase, { withFileTypes: true }).find((entry) => entry.isDirectory());
      if (jdkDir) return path.join(jdkBase, jdkDir.name);
    }
  }
  return env.JAVA_HOME;
}

function resolveAndroidHome(env) {
  if (env.ANDROID_HOME && existsSync(env.ANDROID_HOME)) return env.ANDROID_HOME;
  if (isWindows && env.LOCALAPPDATA) {
    const sdkDir = path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk');
    if (existsSync(sdkDir)) return sdkDir;
  }
  return env.ANDROID_HOME;
}

run('npm', ['run', 'build:user']);
run('npx', ['cap', 'sync', 'android']);

const gradleEnv = { ...process.env };
const javaHome = resolveJavaHome(gradleEnv);
const androidHome = resolveAndroidHome(gradleEnv);
if (javaHome) gradleEnv.JAVA_HOME = javaHome;
if (androidHome) gradleEnv.ANDROID_HOME = androidHome;

const gradlew = path.join('user-driver', 'android', isWindows ? 'gradlew.bat' : 'gradlew');
run(gradlew, ['-p', 'user-driver/android', 'assembleDebug'], gradleEnv);

console.log('\nAPK built successfully: user-driver/android/app/build/outputs/apk/debug/app-debug.apk');
