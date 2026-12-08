// Exercises the live data sources without Stream Deck: npm run smoke
process.env.AGENTDECK_NO_CONNECT = "1";
const { countFor } = await import("../src/plugin.js");
const { fetchQuota, formatReset } = await import("../src/quota.js");

for (const kind of ["review", "mine", "failing", "assigned", "notifications"]) {
	try { console.log(`github ${kind}: ${await countFor(kind)}`); }
	catch (e) { console.log(`github ${kind}: ERROR ${e.message}`); }
}
for (const provider of ["copilot", "claude", "codex"]) {
	try { console.log(`quota ${provider}: ${(await fetchQuota(provider)).map((w) => `${w.label} ${w.left}% left (resets ${formatReset(w.resetsAt)})`).join(", ")}`); }
	catch (e) { console.log(`quota ${provider}: ${e.state ?? "error"} - ${e.message}`); }
}
