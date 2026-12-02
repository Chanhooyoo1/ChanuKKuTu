import crypto = require('crypto');
import https = require('https');
import Ticket = require('../sub/unified-ticket');

export const install = function (app: any, DB: any, _options: any) {
	const config = require(require('../sub/paths').libPath('sub/unified.json'));
	let fallbackPool: any;

	function secret() {
		return process.env[config.secretEnv] || config.sharedKey;
	}
	function available(res: any) {
		if (!config.enabled || !secret()) {
			res.status(503).send('연동서버 연결을 아직 설정하지 않았습니다.');
			return false;
		}
		return true;
	}
	function noCache(res: any) {
		res.set('Cache-Control', 'no-store');
		res.set('Referrer-Policy', 'no-referrer');
	}
	function pg() {
		if (DB && DB.pg) return DB.pg;
		if (!fallbackPool) {
			const g = require(require('../sub/paths').libPath('sub/global.json'));
			fallbackPool = new (require('pg').Pool)({
				host: g.PG_HOST,
				port: g.PG_PORT,
				user: g.PG_USER,
				password: g.PG_PASSWORD,
				database: g.PG_DATABASE,
				max: 2,
				connectionTimeoutMillis: 3000,
				statement_timeout: 5000
			});
			fallbackPool.on('error', function () {
				console.error('[unified] PostgreSQL connection unavailable');
			});
		}
		return fallbackPool;
	}

	if (config.role !== 'peer') throw Error('차누 연동 설정의 role은 peer여야 합니다.');

	app.post('/unified/accept', function (_req: any, res: any) {
		noCache(res);
		res.status(410).send('지원하지 않는 연결 방식입니다.');
	});
	app.get('/unified/finish', function (_req: any, res: any) {
		noCache(res);
		res.status(410).send('지원하지 않는 연결 방식입니다.');
	});

	let issuedTable: any = null;
	function issuanceDB() {
		if (!issuedTable) {
			issuedTable = pg()
				.query('CREATE TABLE IF NOT EXISTS kkutu_unified_issued (jti text PRIMARY KEY, digest text NOT NULL, expires_at bigint NOT NULL)')
				.catch(function (e: any) {
					issuedTable = null;
					throw e;
				});
		}
		return issuedTable;
	}

	app.post('/unified/verify', function (req: any, res: any) {
		noCache(res);
		if (!available(res)) return;
		const token = req.body && req.body.ticket;
		let claim: any;
		try {
			claim = Ticket.verify(token, config, secret());
		} catch (e) {
			return res.status(403).json({ ok: false });
		}
		issuanceDB()
			.then(function () {
				const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
				return pg().query(
					'DELETE FROM kkutu_unified_issued WHERE jti=$1 AND digest=$2 AND expires_at>$3 RETURNING jti',
					[claim.jti, tokenHash, Date.now()]
				);
			})
			.then(function (result: any) {
				const ok = result.rowCount === 1;
				res.status(ok ? 200 : 403).json({ ok, jti: ok ? claim.jti : undefined });
			})
			.catch(function () {
				res.status(503).json({ ok: false });
			});
	});

	let cache: any = null;
	let cacheAt = 0;
	let inFlight: any = null;

	function status() {
		if (cache && Date.now() - cacheAt < 2000) return Promise.resolve(cache);
		if (inFlight) return inFlight;
		inFlight = new Promise(function (resolve) {
			const url = new URL('/api/unified-server', config.authorityOrigin);
			let settled = false;
			function finish(value: any) {
				if (settled) return;
				settled = true;
				cache = value;
				cacheAt = Date.now();
				resolve(value);
			}
			const request = https.get(url, { timeout: 3000 }, function (response) {
				let text = '';
				response.on('data', function (chunk) {
					text += chunk;
					if (text.length > 16384) {
						response.destroy();
						finish({ online: false });
					}
				});
				response.on('error', function () {
					finish({ online: false });
				});
				response.on('end', function () {
					try {
						const data = JSON.parse(text);
						if (response.statusCode !== 200) throw Error();
						finish({ online: !!data.online, count: Number(data.count) || 0, max: 10 });
					} catch (e) {
						finish({ online: false });
					}
				});
			});
			request.on('timeout', function () {
				request.destroy();
				finish({ online: false });
			});
			request.on('error', function () {
				finish({ online: false });
			});
		}).then(function (value) {
			inFlight = null;
			return value;
		});
		return inFlight;
	}

	app.get('/api/unified-server', function (_req: any, res: any) {
		noCache(res);
		if (!config.enabled) return res.json({ name: '연동서버', online: false, max: 10 });
		status().then(function (value: any) {
			res.json(Object.assign({ name: '연동서버', max: 10 }, value));
		});
	});

	require('./unified-peer-client').install(app, DB, config, {
		status: status,
		issuanceDB: issuanceDB,
		pg: pg,
		secret: secret
	});
};
