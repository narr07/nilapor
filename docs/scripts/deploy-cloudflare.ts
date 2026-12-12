// Build ulang situs lalu unggah ke Cloudflare Pages (project "nilapor", domain nilapor.permadi.dev).
// Jalankan dari folder docs: bun run deploy
// Butuh CLOUDFLARE_API_TOKEN dan CLOUDFLARE_ACCOUNT_ID di environment. Kalau tidak ada, keduanya
// dibaca dari CLOUDFLARE_ENV_FILE (berkas berisi baris "Account ID=..." dan "Your API Token=...").
// Nilai token tidak pernah dicetak.

const envFile = process.env.CLOUDFLARE_ENV_FILE;
let token = process.env.CLOUDFLARE_API_TOKEN ?? "";
let account = process.env.CLOUDFLARE_ACCOUNT_ID ?? "";
if ((!token || !account) && envFile) {
	const isi = await Bun.file(envFile).text();
	const ambil = (k: string) => new RegExp(`${k}\\s*=\\s*(\\S+)`).exec(isi)?.[1] ?? "";
	token ||= ambil("Your API Token");
	account ||= ambil("Account ID");
}
if (!token || !account) {
	console.error("Isi CLOUDFLARE_API_TOKEN dan CLOUDFLARE_ACCOUNT_ID, atau CLOUDFLARE_ENV_FILE.");
	process.exit(1);
}

const jalan = async (cmd: string[], env: Record<string, string> = {}) => {
	const p = Bun.spawn(cmd, { env: { ...process.env, ...env }, stdout: "inherit", stderr: "inherit" });
	if (await p.exited !== 0)
		process.exit(1);
};

await jalan(["bun", "run", "generate"]);
await jalan(["bunx", "wrangler@4", "pages", "deploy", ".output/public", "--project-name", "nilapor", "--branch", "main", "--commit-dirty=true"], {
	CLOUDFLARE_API_TOKEN: token,
	CLOUDFLARE_ACCOUNT_ID: account,
	WRANGLER_SEND_METRICS: "false"
});
console.log("Selesai: https://nilapor.permadi.dev");
