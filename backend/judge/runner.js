const { spawn, execFile } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const LANGS = {
  python: { image: "python:3.12-alpine", file: "main.py", cmd: ["python", "/work/main.py"], version: "Python 3.12" },
  javascript: { image: "node:20-alpine", file: "main.js", cmd: ["node", "/work/main.js"], version: "Node.js 20" },
  cpp: { image: "gcc:latest", file: "main.cpp", cmd: ["sh", "-c", "g++ -o /tmp/main /work/main.cpp && /tmp/main"], version: "C++ (GCC 14)" },
  java: { image: "eclipse-temurin:21-alpine", file: "Main.java", cmd: ["sh", "-c", "javac -d /tmp /work/Main.java && java -cp /tmp Main"], version: "Java 21" },
};

const LIMITS = { timeMs: 15000, memory: "256m", maxOutputBytes: 64 * 1024, maxProcesses: 64 };

function run(code, language, input = "") {
  return new Promise((resolve) => {
    const lang = LANGS[language];
    if (!lang) return resolve({ status: "internal_error", stdout: "", stderr: "Unsupported language", timeMs: 0 });

    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cc-"));
    fs.chmodSync(dir, 0o755);
    fs.writeFileSync(path.join(dir, lang.file), code, { mode: 0o644 });
    const name = "cc-" + crypto.randomBytes(6).toString("hex");

    const args = [
      "run", "--rm", "-i", "--name", name,
      "--network", "none",
      "--memory", LIMITS.memory, "--memory-swap", LIMITS.memory,
      "--cpus", "0.5",
      "--pids-limit", String(LIMITS.maxProcesses),
      "--read-only", "--tmpfs", "/tmp:rw,exec,size=32m",
      "--cap-drop", "ALL", "--security-opt", "no-new-privileges",
      "--user", "65534:65534",
      "-v", `${dir}:/work:ro`, "-w", "/work",
      lang.image, ...lang.cmd,
    ];

    const start = Date.now();
    let stdout = "", stderr = "", timedOut = false, tooMuch = false;
    const kill = () => execFile("docker", ["kill", name], () => {});

    const child = spawn("docker", args);
    const timer = setTimeout(() => { timedOut = true; kill(); }, LIMITS.timeMs);

    child.stdout.on("data", (d) => {
      stdout += d;
      if (stdout.length > LIMITS.maxOutputBytes && !tooMuch) { tooMuch = true; kill(); }
    });
    child.stderr.on("data", (d) => { if (stderr.length < 8192) stderr += d; });
    child.stdin.on("error", () => {});
    child.stdin.write(input);
    child.stdin.end();

    child.on("close", (exitCode) => {
      clearTimeout(timer);
      fs.rmSync(dir, { recursive: true, force: true });
      let status = "ok";
      if (timedOut) status = "time_limit_exceeded";
      else if (tooMuch) status = "output_limit_exceeded";
      else if (exitCode === 125 || exitCode === 126 || exitCode === 127) status = "internal_error";
      else if (exitCode === 137) status = "memory_limit_exceeded";
      else if (exitCode !== 0) status = /SyntaxError|error:/.test(stderr) ? "compile_error" : "runtime_error";
      resolve({
        status,
        stdout: stdout.slice(0, LIMITS.maxOutputBytes),
        stderr: stderr.slice(0, 4096),
        timeMs: Date.now() - start,
      });
    });
  });
}

module.exports = { run, LANGS, LIMITS };
