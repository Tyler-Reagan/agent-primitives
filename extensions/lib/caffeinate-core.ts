import { spawn, type ChildProcess } from "node:child_process";

/** Owns one long-lived child process; `onChange` fires whenever it starts or exits. */
export function createCaffeinate(
  command = "caffeinate",
  args: string[] = ["-i"],
  onChange?: (active: boolean) => void,
) {
  let child: ChildProcess | null = null;

  const clear = (proc: ChildProcess) => {
    if (child !== proc) return;
    child = null;
    onChange?.(false);
  };

  return {
    get active() {
      return child !== null;
    },
    start() {
      if (child) return;
      const proc = spawn(command, args, { stdio: "ignore" });
      child = proc;
      proc.on("error", () => clear(proc));
      proc.on("exit", () => clear(proc));
      onChange?.(true);
    },
    stop() {
      if (!child) return;
      const proc = child;
      proc.kill();
      clear(proc);
    },
  };
}
