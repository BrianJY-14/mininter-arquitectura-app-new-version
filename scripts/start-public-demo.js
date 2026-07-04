const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const cwd = path.resolve(__dirname, "..");
const log = fs.openSync(path.join(cwd, ".codex-next-public.log"), "a");
const command = "call .\\node_modules\\.bin\\next.cmd start --hostname 127.0.0.1 --port 3000";

const child = spawn("cmd.exe", ["/d", "/s", "/c", command], {
  cwd,
  detached: true,
  stdio: ["ignore", log, log],
  windowsHide: true
});

child.unref();
console.log(child.pid);
