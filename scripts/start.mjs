import { spawn } from "node:child_process"

const port = process.env.PORT || "43123"
const child = spawn(
  "node_modules/.bin/next",
  ["start", "-H", "0.0.0.0", "-p", port],
  { stdio: "inherit" },
)

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal)
    return
  }
  process.exit(code ?? 1)
})
