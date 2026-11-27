import { spawn, spawnSync } from "child_process";
import "dotenv/config";
import { existsSync } from "fs";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "fs/promises";
import os from "os";
import path from "path";

async function refreshWindowsPath() {
  if (process.platform !== "win32") return;

  const readRegistryPath = (key) => {
    const result = spawnSync("reg.exe", ["query", key, "/v", "Path"], {
      encoding: "utf8",
      windowsHide: true,
    });
    const line = result.stdout?.split(/\r?\n/).find((entry) => /\sPath\s+REG_/.test(entry));
    const value = line?.trim().split(/\s{2,}/).slice(2).join("  ");
    return value?.replace(/%([^%]+)%/g, (_match, name) => process.env[name] || `%${name}%`);
  };

  const machinePath = readRegistryPath("HKLM\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Environment");
  const userPath = readRegistryPath("HKCU\\Environment");
  const discoveredPaths = [];
  const portableMingwBin = process.env.BYTELEEP_MINGW_BIN || "D:\\ByteLeepTools\\bin";
  if (existsSync(portableMingwBin)) discoveredPaths.push(portableMingwBin);
  const packageRoot = path.join(process.env.LOCALAPPDATA || "", "Microsoft", "WinGet", "Packages");
  try {
    for (const packageName of await readdir(packageRoot)) {
      const packagePath = path.join(packageRoot, packageName);
      if (/WinLibs/i.test(packageName)) discoveredPaths.push(path.join(packagePath, "mingw64", "bin"));
      if (/PHP\.PHP/i.test(packageName)) discoveredPaths.push(packagePath);
    }
  } catch {
    // WinGet is optional; runtimes can also be installed on the normal PATH.
  }
  if (process.env.USERPROFILE) discoveredPaths.push(path.join(process.env.USERPROFILE, ".cargo", "bin"));
  try {
    for (const programDirectory of [process.env.ProgramFiles, process.env["ProgramFiles(x86)"]].filter(Boolean)) {
      for (const install of await readdir(programDirectory)) {
        if (!/^Rust.*GNU/i.test(install)) continue;
        const rustBin = path.join(programDirectory, install, "bin");
        if (existsSync(path.join(rustBin, "rustc.exe"))) discoveredPaths.push(rustBin);
      }
    }
  } catch {
    // Rust's GNU toolchain is optional; fall back to the configured compiler PATH.
  }
  const rustInstallPath = "C:\\Program Files\\Rust stable MSVC 1.100\\bin";
  if (existsSync(path.join(rustInstallPath, "rustc.exe"))) discoveredPaths.push(rustInstallPath);
  const swiftToolchains = path.join(process.env.LOCALAPPDATA || "", "Programs", "Swift", "Toolchains");
  try {
    for (const toolchain of await readdir(swiftToolchains)) {
      const swiftBin = path.join(swiftToolchains, toolchain, "usr", "bin");
      if (existsSync(path.join(swiftBin, "swift.exe"))) discoveredPaths.push(swiftBin);
    }
  } catch {
    // Swift is optional unless selected in the compiler.
  }
  const swiftRoot = path.join(process.env.LOCALAPPDATA || "", "Programs", "Swift");
  const swiftPlatforms = path.join(swiftRoot, "Platforms");
  try {
    const versions = (await readdir(swiftPlatforms)).sort().reverse();
    for (const version of versions) {
      const sdk = path.join(swiftPlatforms, version, "Windows.platform", "Developer", "SDKs", "Windows.sdk");
      if (existsSync(sdk)) {
        process.env.BYTELEEP_SWIFT_SDK = sdk;
        const runtimeBin = path.join(swiftRoot, "Runtimes", version, "usr", "bin");
        if (existsSync(runtimeBin)) discoveredPaths.push(runtimeBin);
        break;
      }
    }
  } catch {
    // Swift is optional unless selected in the compiler.
  }
  const visualStudioTools = "C:\\Program Files (x86)\\Microsoft Visual Studio\\2022\\BuildTools";
  const developerCommand = path.join(visualStudioTools, "Common7", "Tools", "VsDevCmd.bat");
  if (existsSync(developerCommand)) {
    const commandLine = `call "${developerCommand}" -no_logo -arch=x64 -host_arch=x64 && set`;
    const devEnvironment = spawnSync(process.env.ComSpec || "cmd.exe", ["/d", "/s", "/c", commandLine], {
      encoding: "utf8",
      windowsHide: true,
      maxBuffer: 4 * 1024 * 1024,
    });
    if (devEnvironment.status === 0) {
      for (const line of devEnvironment.stdout.split(/\r?\n/)) {
        const separator = line.indexOf("=");
        if (separator > 0) process.env[line.slice(0, separator)] = line.slice(separator + 1);
      }
    }
  }
  const msvcRoot = "C:\\Program Files (x86)\\Microsoft Visual Studio\\2022\\BuildTools\\VC\\Tools\\MSVC";
  try {
    for (const version of await readdir(msvcRoot)) {
      const toolset = path.join(msvcRoot, version);
      const linkerBin = path.join(toolset, "bin", "Hostx64", "x64");
      const msvcInclude = path.join(toolset, "include");
      const msvcLib = path.join(toolset, "lib", "x64");
      if (existsSync(path.join(linkerBin, "link.exe"))) discoveredPaths.push(linkerBin);
      if (existsSync(msvcInclude)) process.env.INCLUDE = [msvcInclude, process.env.INCLUDE].filter(Boolean).join(";");
      if (existsSync(msvcLib)) process.env.LIB = [msvcLib, process.env.LIB].filter(Boolean).join(";");
    }
  } catch {
    // Visual Studio build tools are optional for other languages.
  }
  const windowsSdkRoot = "C:\\Program Files (x86)\\Windows Kits\\10";
  const windowsSdkIncludeRoot = path.join(windowsSdkRoot, "Include");
  const windowsSdkLibRoot = path.join(windowsSdkRoot, "Lib");
  try {
    const sdkVersions = (await readdir(windowsSdkIncludeRoot)).sort().reverse();
    const sdkVersion = sdkVersions.find((version) => existsSync(path.join(windowsSdkIncludeRoot, version, "ucrt", "stdlib.h")));
    if (sdkVersion) {
      const sdkInclude = path.join(windowsSdkIncludeRoot, sdkVersion);
      for (const component of ["ucrt", "shared", "um", "winrt", "cppwinrt"]) {
        const includePath = path.join(sdkInclude, component);
        if (existsSync(includePath)) process.env.INCLUDE = [process.env.INCLUDE, includePath].filter(Boolean).join(";");
      }
      for (const component of ["ucrt", "um"]) {
        const libPath = path.join(windowsSdkLibRoot, sdkVersion, component, "x64");
        if (existsSync(libPath)) process.env.LIB = [process.env.LIB, libPath].filter(Boolean).join(";");
      }
      process.env.BYTELEEP_WINDOWS_SDK_LIB = path.join(windowsSdkLibRoot, sdkVersion);
      process.env.WindowsSdkDir = `${windowsSdkRoot}\\`;
      process.env.WindowsSDKVersion = `${sdkVersion}\\`;
    }
  } catch {
    // The Windows SDK is optional unless Swift/Rust is selected.
  }
  process.env.PATH = [...discoveredPaths, machinePath, userPath, process.env.PATH]
    .filter(Boolean)
    .join(path.delimiter);
}

const pathReady = refreshWindowsPath();
const commandCache = new Map();

function resolveCommand(command) {
  if (process.platform !== "win32") return command;
  if (commandCache.has(command)) return commandCache.get(command);

  const executableName = command.toLowerCase().endsWith(".exe") ? command : `${command}.exe`;
  const fullPath = process.env.PATH.split(path.delimiter)
    .map((directory) => path.join(directory.replace(/^"|"$/g, ""), executableName))
    .find((candidate) => existsSync(candidate));
  if (!fullPath) return command;

  const powershell = path.join(process.env.SystemRoot || "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
  const script = "Add-Type -TypeDefinition 'using System; using System.Text; using System.Runtime.InteropServices; public static class ByteLeepPath { [DllImport(\"kernel32.dll\", CharSet=CharSet.Auto)] public static extern uint GetShortPathName(string longPath, StringBuilder shortPath, uint length); }'; $short=New-Object System.Text.StringBuilder 1024; [ByteLeepPath]::GetShortPathName($env:BYTELEEP_EXECUTABLE,$short,1024) | Out-Null; [Console]::Out.Write($short.ToString())";
  const encodedScript = Buffer.from(script, "utf16le").toString("base64");
  const result = spawnSync(powershell, ["-NoProfile", "-EncodedCommand", encodedScript], {
    encoding: "utf8",
    windowsHide: true,
    env: { ...process.env, BYTELEEP_EXECUTABLE: fullPath },
  });
  const resolved = result.status === 0 && result.stdout.trim() ? result.stdout.trim() : fullPath;
  commandCache.set(command, resolved);
  return resolved;
}

const executable = (name) =>
  process.platform === "win32" ? `${name}.exe` : name;

const languageOptions = {
  c: { file: "main.c", compile: (file, out) => ["gcc", [file, "-o", out]], run: (out) => [out, []] },
  "c++": { file: "main.cpp", compile: (file, out) => ["g++", [file, "-std=c++17", "-o", out]], run: (out) => [out, []] },
  java: { file: "Main.java", compile: (file) => ["javac", ["-encoding", "UTF-8", file]], run: (_out, dir) => ["java", ["-cp", dir, "Main"]] },
  python: { file: "main.py", run: (file) => [process.env.PYTHON_EXECUTABLE || (process.platform === "win32" ? "python" : "python3"), [file]] },
  php: { file: "main.php", run: (file) => ["php", [file]] },
  "go-lang": { file: "main.go", runtimeTimeoutMs: 30_000, run: (file) => ["go", ["run", file]] },
  swift: {
    file: "main.swift",
    runtimeTimeoutMs: 30_000,
    compile: (file, out) => ["swiftc", [
      ...(process.env.BYTELEEP_SWIFT_SDK ? ["-sdk", process.env.BYTELEEP_SWIFT_SDK] : []),
      file,
      "-o",
      out,
    ]],
    run: (out) => [out, []],
  },
  rust: {
    file: "main.rs",
    compile: (file, out) => ["rustc", [
      file,
      ...(process.env.BYTELEEP_WINDOWS_SDK_LIB
        ? ["-L", `native=${path.join(process.env.BYTELEEP_WINDOWS_SDK_LIB, "um", "x64")}`, "-L", `native=${path.join(process.env.BYTELEEP_WINDOWS_SDK_LIB, "ucrt", "x64")}`]
        : []),
      "-o",
      out,
    ]],
    run: (out) => [out, []],
  },
  javascript: { file: "main.js", run: (file) => ["node", [file]] },
};

function runProcess(command, args, { cwd, input, timeoutMs }) {
  return new Promise((resolve, reject) => {
    let stdout = "";
    let stderr = "";
    const executablePath = resolveCommand(command);
    const child = spawn(executablePath, args, { cwd, windowsHide: true });
    const timeout = setTimeout(() => child.kill(), timeoutMs);

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    const collect = (current, chunk) => {
      const next = current + chunk;
      if (next.length > 1_000_000) {
        child.kill();
        return `${next.slice(0, 1_000_000)}\nOutput stopped after 1 MB.`;
      }
      return next;
    };
    child.stdout.on("data", (chunk) => { stdout = collect(stdout, chunk); });
    child.stderr.on("data", (chunk) => { stderr = collect(stderr, chunk); });
    child.on("error", (error) => {
      clearTimeout(timeout);
      if (error.code === "ENOENT") {
        reject(new Error(`Required runtime '${command}' was not found. Install it and add it to PATH, then restart the backend.`));
      } else {
        reject(error);
      }
    });
    child.on("close", (code, signal) => {
      clearTimeout(timeout);
      if (signal) return reject(new Error(`Program exceeded the ${timeoutMs / 1000}s time limit.`));
      if (code !== 0) return reject(new Error((stderr || stdout || `Process exited with code ${code}`).trim()));
      resolve({ stdout, stderr });
    });
    if (input) child.stdin.write(input);
    child.stdin.end();
  });
}

export async function runCode(language, code, input = "") {
  await pathReady;
  if (typeof code !== "string" || !code.trim()) throw new Error("Code is required.");
  if (code.length > 100_000) throw new Error("Code must be 100 KB or smaller.");

  const key = String(language).trim().toLowerCase();
  const normalized = ({
    cpp: "c++",
    c_cpp: "c++",
    "c/c++": "c++",
    go: "go-lang",
  })[key] || key;
  const config = languageOptions[normalized];
  if (!config) throw new Error(`Unsupported language: ${language}`);

  const portableRunnerTemp = "D:\\ByteLeepTools\\jobs";
  const tempRoot = process.env.BYTELEEP_RUNNER_TEMP ||
    (process.platform === "win32" && existsSync("D:\\ByteLeepTools\\bin")
      ? portableRunnerTemp
      : os.tmpdir());
  await mkdir(tempRoot, { recursive: true });
  const directory = await mkdtemp(path.join(tempRoot, "byteleep-run-"));
  const sourcePath = path.join(directory, config.file);
  const outputPath = path.join(directory, executable("program"));

  try {
    await writeFile(sourcePath, code, "utf8");
    if (config.compile) {
      const [compiler, args] = config.compile(sourcePath, outputPath);
      await runProcess(compiler, args, { cwd: directory, timeoutMs: 30_000 });
    }
    const [command, args] = config.run(config.compile ? outputPath : sourcePath, directory);
    const { stdout, stderr } = await runProcess(command, args, {
      cwd: directory,
      input: typeof input === "string" ? input : "",
      timeoutMs: config.runtimeTimeoutMs || 10_000,
    });
    return `${stdout}${stderr ? `${stdout.endsWith("\n") || !stdout ? "" : "\n"}${stderr}` : ""}`;
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
