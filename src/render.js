const BG = "#0b0d12";
const FG = "#f5f7fa";
const MUTED = "#8b949e";

const escape = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const toDataUri = (svg) => `data:image/svg+xml;charset=utf8,${encodeURIComponent(svg)}`;

export function counterKey({ label, value, accent, footer = "", progress }) {
	const text = String(value);
	const size = text.length > 3 ? 44 : text.length > 2 ? 54 : 66;
	const bar = Number.isFinite(progress)
		? `<rect x="0" y="0" width="144" height="8" fill="#21262d"/><rect x="0" y="0" width="${Math.round(1.44 * Math.max(0, Math.min(100, progress)))}" height="8" fill="${accent}"/>`
		: `<rect x="0" y="0" width="144" height="8" fill="${accent}"/>`;
	return toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144">
<rect width="144" height="144" fill="${BG}"/>
${bar}
<text x="72" y="36" font-family="Segoe UI, Arial, sans-serif" font-size="17" font-weight="600" fill="${MUTED}" text-anchor="middle" letter-spacing="1">${escape(label.toUpperCase())}</text>
<text x="72" y="${92 + (66 - size) / 3}" font-family="Segoe UI, Arial, sans-serif" font-size="${size}" font-weight="700" fill="${FG}" text-anchor="middle">${escape(text)}</text>
<text x="72" y="128" font-family="Segoe UI, Arial, sans-serif" font-size="15" fill="${accent}" text-anchor="middle">${escape(footer)}</text>
</svg>`);
}

export function labelKey({ label, sub = "", accent }) {
	return toDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144">
<rect width="144" height="144" fill="${BG}"/>
<rect x="0" y="136" width="144" height="8" fill="${accent}"/>
<text x="72" y="72" font-family="Segoe UI, Arial, sans-serif" font-size="26" font-weight="700" fill="${FG}" text-anchor="middle">${escape(label)}</text>
<text x="72" y="104" font-family="Segoe UI, Arial, sans-serif" font-size="16" fill="${MUTED}" text-anchor="middle">${escape(sub)}</text>
</svg>`);
}
