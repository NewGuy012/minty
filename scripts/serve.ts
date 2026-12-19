import path from "node:path";
import indexHtml from "../index.html";

const isProd = Bun.argv.includes("--prod");
const distDir = path.resolve(import.meta.dir, "../dist/client");
const port = Number(Bun.env.PORT) || (isProd ? 4173 : 3000);

async function serveStatic(req: Request): Promise<Response> {
	let pathname: string;
	try {
		pathname = decodeURIComponent(new URL(req.url).pathname);
	} catch {
		return new Response("Bad Request", { status: 400 });
	}
	const target = path.resolve(distDir, pathname.replace(/^\/+/, ""));
	if (target !== distDir && !target.startsWith(distDir + path.sep)) {
		return new Response("Forbidden", { status: 403 });
	}
	if (target !== distDir) {
		const file = Bun.file(target);
		const isFile = await file
			.stat()
			.then((s) => s.isFile())
			.catch(() => false);
		if (isFile) return new Response(file);
	}
	return new Response(Bun.file(path.join(distDir, "index.html")));
}

const server = isProd
	? Bun.serve({ port, fetch: serveStatic })
	: Bun.serve({
			port,
			routes: { "/*": indexHtml },
			development: { hmr: true, console: true },
		});

console.log(
	`Minty ${isProd ? "preview" : "dev"} server listening at ${server.url}`,
);
