import crypto = require('crypto');
import https = require('https');
import http = require('http');
import fs = require('fs');
import path = require('path');

const digest = (v: string) => crypto.createHash('sha256').update(v).digest('hex');
const random = () => crypto.randomBytes(32).toString('base64url');
const operations = new Set([
	'state', 'events', 'rooms', 'leave', 'ready', 'rules', 'bots', 'start',
	'chat', 'main-chat', 'game-ready', 'word', 'quick-match', 'match-cancel',
	'quick-finish', 'game-exit', 'shop-purchase', 'equip-outfit',
	'claim-level-reward', 'enhance-outfit', 'legal/status', 'legal/accept'
]);

export function browserSocketPort(req: any): number {
	const host = String(req.get('host') || req.hostname || 'localhost');
	const hostUrl = new URL(`${req.secure ? 'https' : 'http'}://${host}`);
	return Number(hostUrl.port) || (req.secure ? 443 : Number(process.env.WEB_PORT) || 18080);
}

export function install(app: any, DB?: any): void {
	const file = require('../sub/paths').libPath('sub/central.json');
	if (!fs.existsSync(file)) {
		app.get('/connect/login', (_req: any, res: any) =>
			res.status(503).type('html').send('<meta charset="utf-8"><link rel="stylesheet" href="/css/ld_brand.css"><link rel="stylesheet" href="/css/connect-login.css"><main class="login-shell"><section class="login-card"><h1>계정 연결 준비 중</h1><p class="login-help">공용 서버의 연결 설정을 준비하고 있습니다.</p><a class="login-primary" href="/">메인으로 돌아가기</a></section></main>')
		);
		return;
	}
	const config = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
	if (
		(config.clientId !== undefined && (typeof config.clientId !== 'string' || !config.clientId)) ||
		(config.clientSecret !== undefined && typeof config.clientSecret !== 'string') ||
		(config.connectionCode !== undefined && (typeof config.connectionCode !== 'string' || config.connectionCode.length < 32 || config.connectionCode.length > 512))
	) {
		throw Error('Invalid central client configuration');
	}
	const origin = new URL(config.origin);
	const callback = new URL(config.redirectUri);
	if (origin.protocol !== 'https:' && !(origin.protocol === 'http:' && origin.hostname === '127.0.0.1')) throw Error('Invalid central origin');
	if (callback.protocol !== 'https:' && !(callback.protocol === 'http:' && callback.hostname === '127.0.0.1')) throw Error('Invalid callback');

	const globalCfg = require(require('../sub/paths').libPath('sub/global.json'));
	let fallbackPool: any = null;
	function getPool() {
		if (DB && DB.pg) return DB.pg;
		if (!fallbackPool) {
			fallbackPool = new (require('pg').Pool)({
				host: globalCfg.PG_HOST,
				port: globalCfg.PG_PORT,
				user: globalCfg.PG_USER,
				password: globalCfg.PG_PASSWORD,
				database: globalCfg.PG_DATABASE,
				max: 3
			});
			fallbackPool.on('error', () => console.error('[central] Session database unavailable'));
		}
		return fallbackPool;
	}
	let readyPromise: Promise<any> | null = null;
	function ensureReady() {
		if (!readyPromise) {
			readyPromise = getPool()
				.query('CREATE TABLE IF NOT EXISTS central_browser_sessions (id text PRIMARY KEY,data jsonb NOT NULL,expires_at bigint NOT NULL)')
				.catch((err: any) => {
					readyPromise = null;
					console.error('[central] Session table unavailable');
					throw err;
				});
		}
		return readyPromise;
	}
	const wrap = (fn: any) => (req: any, res: any, next: any) => Promise.resolve(fn(req, res, next)).catch(next);
	const noCache = (res: any) => res.set({ 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' });
	function sid(req: any): string {
		const match = String(req.headers.cookie || '').match(/(?:^|;\s*)chanu\.connect=([A-Za-z0-9_-]{43})(?:;|$)/);
		return match ? digest(match[1]) : '';
	}
	async function load(req: any) {
		await ensureReady();
		return (await getPool().query('SELECT data FROM central_browser_sessions WHERE id=$1 AND expires_at>$2', [sid(req), Date.now()])).rows[0]?.data;
	}
	async function store(key: string, data: any) {
		await ensureReady();
		await getPool().query(
			'INSERT INTO central_browser_sessions(id,data,expires_at) VALUES($1,$2,$3) ON CONFLICT(id) DO UPDATE SET data=$2,expires_at=$3',
			[key, JSON.stringify(data), Date.now() + 3600000]
		);
	}
	function cookie(res: any, value: string, maxAge = 3600000) {
		res.cookie('chanu.connect', value, {
			httpOnly: true,
			secure: callback.protocol === 'https:',
			sameSite: 'lax',
			path: '/connect',
			maxAge
		});
	}
	function call(endpoint: string, body?: any, token?: string): Promise<any> {
		return new Promise((resolve, reject) => {
			const payload = body ? new URLSearchParams(body).toString() : '';
			const url = new URL(endpoint, origin);
			const request = (url.protocol === 'https:' ? https : http).request(
				url,
				{
					method: body ? 'POST' : 'GET',
					timeout: 12000,
					headers: {
						Accept: 'application/json',
						...(body ? { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(payload) } : {}),
						...(token ? { Authorization: 'Bearer ' + token } : {})
					}
				},
				(res) => {
					let text = '';
					res.setEncoding('utf8');
					res.on('data', (chunk) => {
						text += chunk;
						if (text.length > 65536) request.destroy(Error('Oversize response'));
					});
					res.on('error', reject);
					res.on('end', () => {
						try {
							if (res.statusCode !== 200) {
								console.error('[central] call failed:', endpoint, res.statusCode, text);
								throw Error('Central account connection failed');
							}
							const data = JSON.parse(text);
							resolve(data);
						} catch (e) {
							reject(e);
						}
					});
				}
			);
			request.on('error', reject);
			request.on('timeout', () => request.destroy(Error('Central server timeout')));
			request.end(payload);
		});
	}
	app.get('/connect/status', wrap(async (_req: any, res: any) => {
		noCache(res);
		try {
			const data = await call('/api/online');
			res.json({ online: true, count: Number(data.online) || 0, max: 50 });
		} catch (e) {
			res.json({ online: false, count: 0, max: 50 });
		}
	}));
	app.get('/connect/public-config', (_req: any, res: any) => {
		noCache(res);
		res.json({ origin: origin.origin, ...(config.clientId ? { clientId: config.clientId } : {}) });
	});
	app.get('/connect/login', wrap(async (_req: any, res: any) => {
		noCache(res);
		if (!config.clientId || !config.clientSecret) {
			return res.status(503).type('html').send('<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/css/ld_brand.css"><link rel="stylesheet" href="/css/connect-login.css"><main class="login-shell"><section class="login-card"><h1>회원 로그인 설정이 필요해요</h1><p class="login-help">현재 이 연동 서버는 게스트 연결 코드만 설정되어 있어 회원 닉네임과 계정 정보를 가져올 수 없습니다. 중앙 OAuth Client ID와 Secret을 서버 설정에 등록해야 회원 로그인이 가능합니다.</p><a class="login-primary" href="/connect/play?guest=1">게스트로 입장</a></section></main>');
		}
		const state = random();
		const verifier = random();
		const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
		const key = random();
		await store(digest(key), { pending: { state, verifier, expires: Date.now() + 5 * 60 * 1000 }, expires: Date.now() + 5 * 60 * 1000 });
		cookie(res, key, 5 * 60 * 1000);
		const authorize = new URL('/oauth/authorize', origin);
		authorize.search = new URLSearchParams({
			client_id: config.clientId,
			redirect_uri: config.redirectUri,
			response_type: 'code',
			scope: 'profile game',
			state,
			code_challenge: challenge,
			code_challenge_method: 'S256'
		}).toString();
		res.redirect(303, authorize.toString());
	}));
	app.get('/connect/callback', wrap(async (req: any, res: any) => {
		noCache(res);
		const data = await load(req);
		const pending = data?.pending;
		if (!pending || pending.expires < Date.now() || req.query.state !== pending.state) return res.status(400).send('Invalid or expired login request.');
		const consumed = await getPool().query(
			"DELETE FROM central_browser_sessions WHERE id=$1 AND data->'pending'->>'state'=$2 RETURNING id",
			[sid(req), pending.state]
		);
		if (!consumed.rowCount) return res.status(400).end();
		if (req.query.error) {
			cookie(res, '', 0);
			return res.redirect(303, '/connect/play');
		}
		if (req.query.iss && req.query.iss !== origin.origin) return res.status(400).end();
		if (!config.clientId || !config.clientSecret) return res.status(403).send('This server uses guest-only central access.');
		const tokens = await call('/oauth/token', {
			grant_type: 'authorization_code',
			client_id: config.clientId,
			client_secret: config.clientSecret,
			redirect_uri: config.redirectUri,
			code: String(req.query.code || ''),
			code_verifier: pending.verifier
		});
		const grantedScopes = new Set(String(tokens.scope || '').split(/\s+/));
		if (!grantedScopes.has('profile') || !grantedScopes.has('game')) throw Error('Game permission not granted');
		const profile = await call('/oauth/userinfo', undefined, tokens.access_token);
		const key = random();
		await store(digest(key), { token: tokens.access_token, expires: Date.now() + Number(tokens.expires_in) * 1000, profile, csrf: random() });
		cookie(res, key);
		res.redirect(303, '/connect/play');
		void getPool().query('DELETE FROM central_browser_sessions WHERE expires_at<$1', [Date.now()]).catch(() => {});
	}));
	app.get('/connect/play', wrap(async (req: any, res: any) => {
		noCache(res);
		let data = await load(req);
		if (!data?.token || data.expires <= Date.now()) {
			if (config.clientId && config.clientSecret && !req.query.guest) return res.redirect(303, '/connect/login');
			const issued = await call('/partner/guest-session', {
				...(config.clientId ? { client_id: config.clientId } : {}),
				...(config.clientSecret ? { client_secret: config.clientSecret } : {}),
				...(config.connectionCode ? { connection_code: config.connectionCode } : {})
			});
			const key = random();
			data = { token: issued.access_token, expires: Date.now() + issued.expires_in * 1000, profile: issued.profile, csrf: random() };
			await store(digest(key), data);
			cookie(res, key);
		}
		if (!req.query.server) return res.redirect(303, '/connect/play?server=0');
		const Const = require('../const');
		const protocol = req.secure ? 'wss' : 'ws';
		const values: any = {
			central: true,
			_page: 'kkutu',
			_id: data.profile.sub,
			PORT: browserSocketPort(req),
			HOST: req.hostname,
			PROTOCOL: protocol,
			NICKNAME_LIMIT: globalCfg.NICKNAME_LIMIT
		};
		for (const name of ['MOREMI_PART', 'AVAIL_EQUIP', 'CATEGORIES', 'GROUPS', 'RULE', 'OPTIONS', 'KO_INJEONG', 'EN_INJEONG', 'KO_THEME', 'EN_THEME', 'IJP_EXCEPT', 'SPEEDQUIZ_TOPIC']) {
			values[name] = Const[name];
		}
		values.MODE = Const.GAME_TYPE;
		require('../sub/webinit').page(req, res, 'kkutu', values);
	}));
	app.get('/connect/consent', (_req: any, res: any) => {
		noCache(res);
		res.sendFile(require('../sub/paths').libPath('Web/public/central-consent.html'));
	});
	app.get('/connect/session', wrap(async (req: any, res: any) => {
		noCache(res);
		const data = await load(req);
		res.json({
			connected: !!data?.token && data.expires > Date.now(),
			profile: data?.profile || null,
			csrf: data?.csrf || null,
			consentUrl: new URL('/consent', origin).href
		});
	}));
	function validPost(req: any, data: any) {
		return !!data?.csrf && req.get('X-CSRF-Token') === data.csrf && (!req.get('origin') || req.get('origin') === callback.origin);
	}
	app.post('/connect/logout', require('body-parser').json({ limit: '8kb' }), wrap(async (req: any, res: any) => {
		noCache(res);
		const data = await load(req);
		if (!validPost(req, data)) return res.status(403).end();
		if (data.token && config.clientId && config.clientSecret) {
			await call('/oauth/revoke', { client_id: config.clientId, client_secret: config.clientSecret, token: data.token });
		}
		await getPool().query('DELETE FROM central_browser_sessions WHERE id=$1', [sid(req)]);
		cookie(res, '', 0);
		res.json({ ok: true });
	}));
	app.use('/connect/api', require('body-parser').json({ limit: '8kb' }), wrap(async (req: any, res: any) => {
		noCache(res);
		const operation = req.path.slice(1);
		if (!operations.has(operation) && !/^rooms\/[a-f0-9]{16}\/join$/.test(operation)) return res.status(404).end();
		if (!['GET', 'POST'].includes(req.method) || (req.method === 'GET' && !['state', 'events', 'legal/status'].includes(operation))) return res.status(405).end();
		const data = await load(req);
		if (!data?.token || data.expires <= Date.now()) return res.status(401).json({ error: '접속 정보가 만료되었습니다. 다시 접속해 주세요.' });
		if (req.method === 'POST' && !validPost(req, data)) return res.status(403).json({ error: '요청을 확인해 주세요.' });
		const body = req.method === 'POST' ? JSON.stringify(req.body || {}) : '';
		const url = new URL('/partner/v1/' + (operation.startsWith('legal/') ? '' : 'lobby/') + operation, origin);
		const upstream = (url.protocol === 'https:' ? https : http).request(
			url,
			{
				method: req.method,
				headers: {
					Authorization: 'Bearer ' + data.token,
					Accept: operation === 'events' ? 'text/event-stream' : 'application/json',
					...(body ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } : {})
				}
			},
			(reply) => {
				res.status(reply.statusCode || 502);
				res.set('Content-Type', reply.headers['content-type'] || 'application/json');
				res.set('X-Accel-Buffering', 'no');
				reply.on('error', () => res.end());
				reply.pipe(res);
			}
		);
		upstream.setTimeout(operation === 'events' ? 45000 : 12000, () => upstream.destroy(Error('Central server timeout')));
		upstream.on('error', () => {
			if (!res.headersSent) res.status(502).json({ error: '공용 서버에 연결하지 못했습니다.' });
			else res.end();
		});
		res.on('close', () => upstream.destroy());
		upstream.end(body);
	}));
}
