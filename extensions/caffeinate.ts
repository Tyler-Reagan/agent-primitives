import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { createCaffeinate } from "./lib/caffeinate-core";

export default function caffeinateExtension(pi: ExtensionAPI) {
  let currentCtx: ExtensionContext | undefined;
  // -w ties caffeinate to this process, so it exits even if pi dies without shutdown cleanup.
  const caffeinate = createCaffeinate("caffeinate", ["-i", "-w", String(process.pid)], (active) => {
    currentCtx?.ui.setStatus("caffeinate", active ? "☕ caffeinate" : undefined);
  });

  pi.registerCommand("caffeinate", {
    description: "Toggle caffeinate to keep the machine awake for this session",
    handler: async (_args, ctx) => {
      currentCtx = ctx;
      if (caffeinate.active) {
        caffeinate.stop();
        ctx.ui.notify("caffeinate off", "info");
        return;
      }
      if (process.platform !== "darwin") {
        ctx.ui.notify("caffeinate is macOS-only", "warning");
        return;
      }
      caffeinate.start();
      ctx.ui.notify("caffeinate on", "info");
    },
  });

  pi.on("session_shutdown", async () => {
    caffeinate.stop();
  });
}
