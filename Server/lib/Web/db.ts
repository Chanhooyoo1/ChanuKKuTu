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

const LANG = ["ko", "en"];

import { Pool as PgPool } from "pg";
import * as JLog from "../sub/jjlog";
import * as Pub from "../sub/checkpub";
import * as Lizard from "../sub/lizard";
import Collection = require("../sub/collection");

import { libPath } from "../sub/paths";
const GLOBAL: Record<string, any> = require(libPath("sub/global.json"));

export interface IDBContext {
	kkutu: Record<string, any>;
	kkutu_cw: Record<string, any>;
	kkutu_manner: Record<string, any>;
	redis?: any;
	pg?: PgPool;
	kkutu_injeong?: any;
	kkutu_shop?: any;
	kkutu_shop_desc?: any;
	session?: any;
	users?: any;
	ip_block?: any;
	ready?: (redis: any, pg: any) => void;
	onReady?: (cb: (redis: any, pg: any) => void) => void;
	[key: string]: any;
}

const readyCallbacks: Array<(redis: any, pg: any) => void> = [];
let isDbReady = false;
let readyRedisRef: any = null;
let readyPgRef: any = null;

export const DB: IDBContext = {
	kkutu: {},
	kkutu_cw: {},
	kkutu_manner: {},
	onReady(cb: (redis: any, pg: any) => void) {
		if (isDbReady) cb(readyRedisRef, readyPgRef);
		else readyCallbacks.push(cb);
	}
};

Object.defineProperty(DB, 'ready', {
	get() {
		return readyCallbacks[readyCallbacks.length - 1];
	},
	set(cb: (redis: any, pg: any) => void) {
		if (typeof cb === 'function') {
			DB.onReady!(cb);
		}
	},
	configurable: true,
	enumerable: true
});

const FAKE_REDIS_FUNC = () => {
	const R = new Lizard.Tail();

	R.go({});
	return R;
};
const FAKE_REDIS = {
	putGlobal: FAKE_REDIS_FUNC,
	getGlobal: FAKE_REDIS_FUNC,
	getPage: FAKE_REDIS_FUNC,
	getSurround: FAKE_REDIS_FUNC
};

Pub.setReady(function (isPub: boolean) {
	const Redis = require("redis").createClient({
		host: process.env.REDIS_HOST || GLOBAL.REDIS_HOST || "127.0.0.1",
		port: Number(process.env.REDIS_PORT || GLOBAL.REDIS_PORT || 6379)
	});
	const Pg = new PgPool({
		user: process.env.PG_USER || GLOBAL.PG_USER,
		password: process.env.PG_PASSWORD || GLOBAL.PG_PASSWORD,
		port: Number(process.env.PG_PORT || GLOBAL.PG_PORT),
		database: process.env.PG_DATABASE || GLOBAL.PG_DATABASE,
		host: process.env.PG_HOST || GLOBAL.PG_HOST
	});
	DB.pg = Pg;
	let pgInitializing = false;
	let readyCalled = false;

	Pg.on('error', function (err: any) {
		JLog.error("PostgreSQL 풀 오류: " + err.toString());
	});

	Redis.on('connect', function () {
		if (!pgInitializing) {
			pgInitializing = true;
			connectPg(false);
		}
	});
	Redis.on('error', function (err: any) {
		JLog.error("레디스 오류: " + err);
		if (!pgInitializing) {
			pgInitializing = true;
			JLog.alert("레디스 없이 실행됩니다.");
			try { Redis.quit(); } catch (e) {}
			connectPg(true);
		} else {
			DB.redis = FAKE_REDIS;
		}
	});
	function connectPg(noRedis?: boolean) {
		// (버그 수정) 기존에는 Pool.connect()로 커넥션 1개를 꺼내서 서버 전체가 그 하나를
		// 계속 재사용했습니다. 이 방식은:
		//   1) 동시에 여러 쿼리가 들어오면 pg@8.23+에서 DeprecationWarning이 발생하고
		//      pg@9에서는 완전히 제거됩니다.
		//   2) 해당 커넥션이 끊기면 에러 핸들러가 없어서 워커 프로세스가 죽습니다.
		//   3) 재연결 시에도 단일 커넥션에 직렬화된 쿼리가 쌓여 병목이 생깁니다.
		//
		// Pool.query()를 직접 사용하도록 변경합니다.
		// Pool은 쿼리마다 커넥션을 풀에서 꺼냈다가 자동으로 반납하므로
		// 동시 쿼리 문제가 없고, 커넥션이 끊겨도 자동으로 재연결됩니다.

		// Pool이 실제로 연결 가능한지 첫 쿼리로 확인합니다.
		Pg.query("SELECT 1", function (err: any) {
			if (err) {
				JLog.error("PostgreSQL 서버 연결 오류: " + err.toString());
				JLog.alert("5초 후 재연결을 시도합니다...");
				setTimeout(function () { connectPg(noRedis); }, 5000);
				return;
			}
			if (readyCalled) return;
			readyCalled = true;

			const redisAgent = noRedis ? null : new Collection.Agent("Redis", Redis);
			// Pool 자체가 .query(sql, cb) 메서드를 지원하므로 직접 넘깁니다.
			const mainAgent = new Collection.Agent("Postgres", Pg);

			let i: any;

			DB.kkutu = {};
			DB.kkutu_cw = {};
			DB.kkutu_manner = {};

			DB.redis = noRedis ? FAKE_REDIS : new redisAgent.Table("KKuTu_Score");
			for (i in LANG) {
				DB.kkutu[LANG[i]] = new mainAgent.Table("kkutu_" + LANG[i]);
				DB.kkutu_cw[LANG[i]] = new mainAgent.Table("kkutu_cw_" + LANG[i]);
				DB.kkutu_manner[LANG[i]] = new mainAgent.Table("kkutu_manner_" + LANG[i]);
			}
			/* 낱말집(사전) 선택 기능 [S] */
			DB.kkutu.ko_g = new mainAgent.Table("kkutu_ko_g"); // 기초 사전
			DB.kkutu.ko_p = new mainAgent.Table("kkutu_ko_p"); // 표준 사전
			DB.kkutu.ko_u = new mainAgent.Table("kkutu_ko"); // 복합 사전
			/* 낱말집(사전) 선택 기능 [E] */
			DB.kkutu_injeong = new mainAgent.Table("kkutu_injeong");
			DB.kkutu_shop = new mainAgent.Table("kkutu_shop");
			DB.kkutu_shop_desc = new mainAgent.Table("kkutu_shop_desc");
			DB.kkutu_shop_desc.refreshLanguage = function (this: any, Language: any) {
				this.find().on(function ($docs: any) {
					let lang: any, i: any;

					for (lang in Language) {
						let db: any;

						Language[lang].SHOP = db = {};
						for (i in $docs)
							db[$docs[i]._id] = [$docs[i][`name_${lang}`], $docs[i][`desc_${lang}`]];
					}
				});
			};

			DB.session = new mainAgent.Table("session");
			DB.users = new mainAgent.Table("users");
			/* Enhanced User Block System [S] */
			DB.ip_block = new mainAgent.Table("ip_block");
			/* Enhanced User Block System [E] */

			isDbReady = true;
			readyRedisRef = Redis;
			readyPgRef = Pg;
			if (readyCallbacks.length > 0) {
				while (readyCallbacks.length > 0) {
					const cb = readyCallbacks.shift()!;
					cb(Redis, Pg);
				}
			} else {
				JLog.warn("DB.onReady가 아직 정의되지 않았습니다.");
			}
		});
	}
});