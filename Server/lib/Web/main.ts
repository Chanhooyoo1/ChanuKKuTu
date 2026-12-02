/**
 * Rule the words! KKuTu Online
 * Copyright (C) 2017 JJoriping(op@jjo.kr)
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program. If not, see <http://www.gnu.org/licenses/>.
 */

/**
 * 볕뉘 수정사항:
 * Login 을 Passport 로 수행하기 위한 수정
 */

import WS = require("ws");
import Express = require("express");
import Exession = require("express-session");
import Parser = require("body-parser");
import https = require('https');
import fs = require('fs');
import passport = require('passport');
import * as JLog from "../sub/jjlog";
import * as WebInit from "../sub/webinit";
import Secure = require('../sub/secure');
import Const = require("../const");
import { DB } from "./db";
import { install as installUnified } from "./unified-server";
import "../sub/checkpub";

import { libPath } from "../sub/paths";
const GLOBAL: Record<string, any> = require(libPath("sub/global.json"));
const Server = Express();
//볕뉘 수정 구문삭제 (28)
//볕뉘 수정
//볕뉘 수정 끝

const Language: Record<string, any> = {
	'ko_KR': require(libPath("Web/lang/ko_KR.json")),
};
//볕뉘 수정
const ROUTES: Record<string, any> = { major: {}, consume: {}, admin: {}, login: {}, wordsearch: {} };
//볕뉘 수정 끝
const page = WebInit.page;
const gameServers: GameClient[] = [];

WebInit.setMobileAvailable([
	"portal", "main", "kkutu"
]);

JLog.info("<< 끄투 웹 >>");
Server.set('trust proxy', 1);
Server.set('views', libPath("Web/views"));
Server.set('view engine', "pug");
Server.use("/media", Express.static(libPath("Web/public/media"), { maxAge: "7d" }));
Server.use("/img", Express.static(libPath("Web/public/img"), { maxAge: "7d" }));
Server.use(Express.static(libPath("Web/public")));
Server.use(Parser.urlencoded({ extended: true }));

const SESSION_MAX_AGE = 3600000 * 24 * 7;

class PgSessionStore extends Exession.Store {
	db: any;
	constructor(db: any) {
		super();
		this.db = db;
	}

	get(sid: string, callback: any) {
		this.db.session.findOne(['_id', sid]).on(function ($ses) {
			if ($ses && $ses.profile) {
				try {
					const profile = typeof $ses.profile === 'string' ? JSON.parse($ses.profile) : $ses.profile;
					if (!profile || !profile.id) {
						return callback(null, null);
					}
					const isLoggedIn = Boolean(profile.id && !profile.guest && profile.id !== sid);
					const sessionData = {
						profile: profile,
						admin: isLoggedIn && GLOBAL.ADMIN.includes(profile.id),
						authType: profile.authType,
						createdAt: $ses.createdAt,
						cookie: {
							originalMaxAge: SESSION_MAX_AGE,
							maxAge: SESSION_MAX_AGE,
							httpOnly: true,
							path: '/',
							sameSite: 'lax'
						}
					};
					callback(null, sessionData);
				} catch (err) {
					callback(err);
				}
			} else {
				callback(null, null);
			}
		});
	}

	set(sid: string, sessionData: any, callback?: any) {
		const now = Date.now();
		const profile = sessionData && sessionData.profile;
		if (!profile || !profile.id) {
			if (callback) callback(null);
			return;
		}
		this.db.session.upsert(['_id', sid]).set({
			'_id': sid,
			'profile': profile,
			'createdAt': now
		}).on(function () {
			if (callback) callback(null);
		});
	}

	destroy(sid: string, callback?: any) {
		this.db.session.remove(['_id', sid]).on(function () {
			if (callback) callback(null);
		});
	}

	touch(sid: string, sessionData: any, callback?: any) {
		if (callback) callback(null);
	}
}

Server.use(Exession({
	store: new PgSessionStore(DB),
	secret: 'kkutu',
	resave: false,
	saveUninitialized: true,
	cookie: {
		maxAge: SESSION_MAX_AGE, // 7일
		httpOnly: true,
		sameSite: 'lax'
	}
}));
//볕뉘 수정
Server.use(passport.initialize());
Server.use(passport.session());

installUnified(Server, DB, {});
require('./central-connect').install(Server, DB);

Server.use((req, res, next) => {
	if (req.session.passport) {
		delete req.session.passport;
	}
	next();
});
Server.use((req, res, next) => {
	if (Const.IS_SECURED) {
		if (req.protocol == 'http') {
			let url = 'https://' + req.get('host') + req.originalUrl;
			res.status(302).redirect(url);
		} else {
			next();
		}
	} else {
		next();
	}
});
//볕뉘 수정 끝
/* use this if you want

DDDoS = new DDDoS({
	maxWeight: 6,
	checkInterval: 10000,
	rules: [{
		regexp: "^/(cf|dict|gwalli)",
		maxWeight: 20,
		errorData: "429 Too Many Requests"
	}, {
		regexp: ".*",
		errorData: "429 Too Many Requests"
	}]
});
DDDoS.rules[0].logFunction = DDDoS.rules[1].logFunction = function(ip, path){
	JLog.warn(`DoS from IP ${ip} on ${path}`);
};
Server.use(DDDoS.express());*/

WebInit.init(Server, true);
Object.keys(ROUTES).forEach((v) => {
	ROUTES[v] = require(`./routes/${v}`);
});
DB.ready = function () {
	// 오래된 세션 정리 (7일 이상 미사용 세션)
	setInterval(function () {
		var q = ['createdAt', { $lte: Date.now() - 3600000 * 24 * 7 }];

		DB.session.remove(q).on();
	}, 600000);
	setInterval(function () {
		gameServers.forEach(function (v) {
			v.checkHealth();
		});
	}, 4000);
	JLog.success("DB가 준비되었습니다.");

	DB.kkutu_shop_desc.refreshLanguage(Language);
	Server.listen(Number(process.env.WEB_PORT || 80), process.env.WEB_HOST || '0.0.0.0');
	if (Const.IS_SECURED) {
		const options = Secure();
		https.createServer(options, Server).listen(443);
	}
};
const RECONNECT_BASE_DELAY_MS = 1000;
const RECONNECT_MAX_DELAY_MS = 30000;
const CONNECT_TIMEOUT_MS = 5000;
const SEEK_STALE_THRESHOLD = 3;

class GameClient {
	index: number;
	port: number;
	id: string;
	url: string;
	socket: WS | null = null;
	seek: number | undefined = undefined;
	state: 'connecting' | 'connected' | 'reconnecting' | 'disconnected' = 'disconnected';
	reconnectAttempts = 0;
	reconnectTimer: ReturnType<typeof setTimeout> | null = null;
	connectTimeoutTimer: ReturnType<typeof setTimeout> | null = null;
	pendingSeek = false;
	consecutiveSeekMisses = 0;
	lastSeekSentAt: number | null = null;
	lastSeekAckAt: number | null = null;
	lastLatencyMs: number | null = null;
	lastError: string | null = null;

	constructor(index: number, port: number, id: string, url: string) {
		this.index = index;
		this.port = port;
		this.id = id;
		this.url = url;
		this.connect();
	}

	private label(): string {
		return `게임 서버 #${this.index + 1} (포트 ${this.port}, key=${this.id})`;
	}

	private clearReconnectTimer() {
		if (this.reconnectTimer) {
			clearTimeout(this.reconnectTimer);
			this.reconnectTimer = null;
		}
	}

	private clearConnectTimeout() {
		if (this.connectTimeoutTimer) {
			clearTimeout(this.connectTimeoutTimer);
			this.connectTimeoutTimer = null;
		}
	}

	connect() {
		this.clearReconnectTimer();
		if (this.socket && (this.socket.readyState === WS.OPEN || this.socket.readyState === WS.CONNECTING)) {
			return;
		}

		this.state = this.reconnectAttempts > 0 ? 'reconnecting' : 'connecting';
		this.pendingSeek = false;
		this.consecutiveSeekMisses = 0;

		const socket = new WS(this.url, {
			perMessageDeflate: false,
			rejectUnauthorized: false,
			handshakeTimeout: CONNECT_TIMEOUT_MS
		});
		this.socket = socket;

		this.clearConnectTimeout();
		this.connectTimeoutTimer = setTimeout(() => {
			if (this.socket === socket && socket.readyState === WS.CONNECTING) {
				this.lastError = 'Connection handshake timeout';
				JLog.warn(`${this.label()} 연결 시간 초과 - 재시도 예정`);
				socket.terminate();
			}
		}, CONNECT_TIMEOUT_MS + 500);

		socket.on('open', () => {
			this.clearConnectTimeout();
			this.state = 'connected';
			this.reconnectAttempts = 0;
			this.lastError = null;
			this.consecutiveSeekMisses = 0;
			JLog.info(`${this.label()} 연결됨`);
			this.requestSeek();
		});

		socket.on('error', (err) => {
			this.lastError = err.message || err.toString();
			JLog.warn(`${this.label()} 오류 발생: ${this.lastError}`);
		});

		socket.on('close', (code: number) => {
			this.clearConnectTimeout();
			socket.removeAllListeners();
			if (this.socket === socket) {
				this.socket = null;
			}
			this.seek = undefined;
			this.pendingSeek = false;
			this.state = 'disconnected';
			JLog.error(`${this.label()} 종료됨: ${code}`);
			this.scheduleReconnect();
		});

		socket.on('message', (data: any) => {
			const raw = typeof data === 'string' ? data : data.toString();
			let parsed: any;
			try {
				parsed = JSON.parse(raw);
			} catch (_e) {
				return;
			}
			if (!parsed || typeof parsed !== 'object') return;

			switch (parsed.type) {
				case "seek":
					this.pendingSeek = false;
					this.consecutiveSeekMisses = 0;
					this.lastSeekAckAt = Date.now();
					if (this.lastSeekSentAt !== null) {
						this.lastLatencyMs = this.lastSeekAckAt - this.lastSeekSentAt;
					}
					this.seek = parsed.value;
					break;
				case "narrate-friend":
					for (const idx in parsed.list) {
						const target = gameServers[Number(idx)];
						if (target) {
							target.send('narrate-friend', { id: parsed.id, s: parsed.s, stat: parsed.stat, list: parsed.list[idx] });
						}
					}
					break;
				default:
			}
		});
	}

	private scheduleReconnect() {
		if (this.reconnectTimer) return;
		const attempt = this.reconnectAttempts;
		const expDelay = Math.min(RECONNECT_BASE_DELAY_MS * Math.pow(2, attempt), RECONNECT_MAX_DELAY_MS);
		const jitter = Math.floor(Math.random() * 500);
		const delay = expDelay + jitter;
		this.reconnectAttempts += 1;
		this.state = 'reconnecting';
		JLog.info(`${this.label()} ${delay}ms 후 재연결 시도 (#${this.reconnectAttempts})`);
		this.reconnectTimer = setTimeout(() => {
			this.reconnectTimer = null;
			this.connect();
		}, delay);
	}

	send(type: string, data?: any): boolean {
		if (!this.socket || this.socket.readyState !== WS.OPEN) {
			return false;
		}
		const payload = data ? { ...data, type } : { type };
		try {
			this.socket.send(JSON.stringify(payload));
			return true;
		} catch (err: any) {
			this.lastError = err && err.message ? err.message : String(err);
			return false;
		}
	}

	requestSeek(): boolean {
		if (!this.socket || this.socket.readyState !== WS.OPEN) {
			return false;
		}
		this.pendingSeek = true;
		this.lastSeekSentAt = Date.now();
		if (!this.send('seek')) {
			this.pendingSeek = false;
			return false;
		}
		return true;
	}

	checkHealth() {
		if (!this.socket || this.socket.readyState !== WS.OPEN) {
			this.seek = undefined;
			if (!this.socket && !this.reconnectTimer) {
				this.scheduleReconnect();
			}
			return;
		}
		if (this.pendingSeek) {
			this.consecutiveSeekMisses += 1;
			if (this.consecutiveSeekMisses >= SEEK_STALE_THRESHOLD) {
				this.lastError = `Health check timeout (${this.consecutiveSeekMisses} consecutive misses)`;
				JLog.warn(`${this.label()} 헬스체크 응답 없음 (${this.consecutiveSeekMisses}회 연속) - 강제 재연결`);
				this.seek = undefined;
				this.socket.terminate();
				return;
			}
		}
		this.requestSeek();
	}

	isHealthy(): boolean {
		return Boolean(this.socket && this.socket.readyState === WS.OPEN && typeof this.seek === 'number');
	}

	getHealthStatus() {
		return {
			index: this.index,
			port: this.port,
			online: this.isHealthy(),
			state: this.state,
			players: typeof this.seek === 'number' ? this.seek : null,
			latencyMs: this.lastLatencyMs,
			lastAckAt: this.lastSeekAckAt,
			consecutiveMisses: this.consecutiveSeekMisses,
			reconnectAttempts: this.reconnectAttempts,
			lastError: this.lastError
		};
	}
}

Const.MAIN_PORTS.forEach(function (v, i) {
	const KEY = process.env['WS_KEY'] || '1';
	const protocol = Const.IS_SECURED ? 'wss' : 'ws';
	const host = process.env['GAME_SERVER_HOST'] || GLOBAL.GAME_SERVER_HOST;
	gameServers[i] = new GameClient(i, v, KEY, `${protocol}://${host}:${v}/${KEY}`);
});
for (const route of Object.values(ROUTES)) route.run(Server, WebInit.page);
Server.get("/", function (req, res) {
	var server: any = req.query.server;
	const sessionID = req.sessionID;

	// [버그 수정] 이전에는 여기서 DB.session.findOne()으로 세션 테이블을
	// 다시 직접 조회했습니다. 하지만 express-session(PgSessionStore)이
	// 이미 요청 시작 시점에 req.session.profile을 복원해 둔 상태이고,
	// 다른 모든 라우트(consume.js, major.js, admin.js 등)도 이 값을
	// 그대로 신뢰해서 씁니다. 이 라우트만 별도로 재조회를 했는데, 그
	// 재조회가 DB 연결 순간 끊김/재연결 등의 이유로 한 번이라도 빈 값을
	// 반환하면 무조건 "게스트"로 판단해서 req.session.profile을 지우고
	// DB의 실제 로그인 정보까지 게스트로 덮어써버리는 문제가 있었습니다.
	// (그래서 로그인 직후엔 정상이다가, 나중에 다시 접속하면 로그아웃
	// 상태로 보이는 현상이 발생함) 불필요한 재조회를 없애고, 이미 복원된
	// req.session.profile을 그대로 신뢰하도록 수정합니다.
	if (!req.session.profile || !req.session.profile.id) {
		req.session.profile = { id: sessionID, guest: true };
		const now = Date.now();
		DB.session.upsert(['_id', sessionID]).set({
			'profile': { id: sessionID, guest: true },
			'createdAt': now
		}).on();
	} else if (!req.session.profile.guest && req.session.profile.sid !== sessionID) {
		req.session.profile.sid = sessionID;
	}

	onFinish();

	function onFinish() {
		var id = sessionID || req.session.profile.sid || req.session.profile.id;

		if (!id || typeof id !== 'string' || id.length === 0) {
			id = sessionID || 'guest_' + Date.now();
		}

		page(req, res, Const.MAIN_PORTS[server] ? "kkutu" : "portal", {
			'_page': "kkutu",
			'_id': id,
			'PORT': Const.MAIN_PORTS[server],
			'HOST': req.hostname,
			'PROTOCOL': Const.IS_SECURED ? 'wss' : 'ws',
			'TEST': req.query.test,
			'MOREMI_PART': Const.MOREMI_PART,
			'AVAIL_EQUIP': Const.AVAIL_EQUIP,
			'CATEGORIES': Const.CATEGORIES,
			'GROUPS': Const.GROUPS,
			'MODE': Const.GAME_TYPE,
			'RULE': Const.RULE,
			'OPTIONS': Const.OPTIONS,
			'NICKNAME_LIMIT': GLOBAL.NICKNAME_LIMIT,
			'KO_INJEONG': Const.KO_INJEONG,
			'EN_INJEONG': Const.EN_INJEONG,
			'KO_THEME': Const.KO_THEME,
			'EN_THEME': Const.EN_THEME,
			'IJP_EXCEPT': Const.IJP_EXCEPT,
			'SPEEDQUIZ_TOPIC': Const.SPEEDQUIZ_TOPIC,
			'ogImage': "https://legendkkutu.kr/img/kkutu/logo.png",
			'ogURL': "https://chanukkutu.kro.kr",
			'ogTitle': "Rule the Words! 차누끄투",
			'ogDescription': "차누끄투에서 나만의 단어 실력을 뽐내보세요!"
		});
	}
});

Server.get("/servers", function (req, res) {
	res.set('Cache-Control', 'no-store');
	const list = gameServers.map(v => v.seek);
	const details = gameServers.map(v => v.getHealthStatus());
	res.send({ list, max: Const.KKUTU_MAX, details });
});

Server.get("/health", function (_req, res) {
	res.set('Cache-Control', 'no-store');
	const servers = gameServers.map(v => v.getHealthStatus());
	const onlineCount = servers.filter(s => s.online).length;
	const allHealthy = servers.length > 0 && onlineCount === servers.length;
	res.status(allHealthy ? 200 : 503).json({
		status: allHealthy ? 'ok' : (onlineCount > 0 ? 'degraded' : 'down'),
		timestamp: Date.now(),
		onlineCount,
		totalCount: servers.length,
		servers
	});
});

//볕뉘 수정 구문 삭제(274~353)

Server.get("/legal/:page", function (req, res) {
	page(req, res, "legal/" + req.params.page);
});
