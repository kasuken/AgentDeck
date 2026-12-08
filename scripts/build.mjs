import { build } from "esbuild";
import { writeFileSync } from "node:fs";

const outdir = "com.kasuken.agentdeck.sdPlugin/bin";

await build({
	entryPoints: ["src/plugin.js"],
	outfile: `${outdir}/plugin.js`,
	bundle: true,
	platform: "node",
	format: "esm",
	target: "node24",
	banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
	logLevel: "info",
});

writeFileSync(`${outdir}/package.json`, JSON.stringify({ type: "module" }, null, "\t") + "\n");
