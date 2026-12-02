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

import File = require('fs');
import { DB as MainDB } from '../db';
import { libPath } from '../../sub/paths';
const GLOBAL: Record<string, any> = require(libPath('sub/global.json'));
import * as JLog from '../../sub/jjlog';
import Lizard = require('../../sub/lizard');
var Language = {
	'ko_KR': require(libPath("Web/lang/ko_KR.json")),
};

export const run = function (Server, page) {

	Server.get("/gwalli", function (req, res) {
		if (!checkAdmin(req, res)) return;

		req.session.admin = true;
		page(req, res, "gwalli");
	});
	Server.get("/gwalli/injeong", function (req, res) {
		if (!checkAdmin(req, res)) return;

		MainDB.kkutu_injeong.find(['theme', { $not: "~" }]).limit(100).on(function ($list) {
			res.send({ list: $list });
		});
	});
	Server.get("/gwalli/gamsi", function (req, res) {
		if (!checkAdmin(req, res)) return;

		MainDB.users.findOne(['_id', req.query.id]).limit(['server', true]).on(function ($u) {
			if (!$u) return res.sendStatus(404);
			var data: any = { _id: $u._id, server: $u.server };

			MainDB.session.findOne(['profile.id', $u._id]).limit(['profile', true]).on(function ($s) {
				if ($s) data.title = $s.profile.title || $s.profile.name;
				res.send(data);
			});
		});
	});
	Server.get("/gwalli/users", function (req, res) {
		if (!checkAdmin(req, res)) return;

		if (req.query.name) {
			MainDB.session.find(['profile.title', req.query.name]).on(function ($u) {
				if ($u && $u.length) return onSession($u);
				MainDB.session.find(['profile.name', req.query.name]).on(function ($u) {
					if ($u && $u.length) return onSession($u);
					res.sendStatus(404);
				});
			});
		} else {
			MainDB.users.findOne(['_id', req.query.id]).on(function ($u) {
				if ($u) return res.send({ list: [$u] });
				res.sendStatus(404);
			});
		}
		function onSession(list) {
			var board = {};

			Lizard.all(list.map(function (v) {
				if (!v || !v.profile || !v.profile.id) return null;
				if (board[v.profile.id]) return null;
				else {
					board[v.profile.id] = true;
					return getProfile(v.profile.id);
				}
			})).then(function (data) {
				res.send({ list: data });
			});
		}
		function getProfile(id) {
			var R = new Lizard.Tail();

			if (id) MainDB.users.findOne(['_id', id]).on(function ($u) {
				R.go($u);
			}); else R.go(null);
			return R;
		}
	});
	Server.get("/gwalli/kkutudb/:word", function (req, res) {
		if (!checkAdmin(req, res)) return;

		var lang = String(req.query.lang || "");
		var TABLE = Object.prototype.hasOwnProperty.call(MainDB.kkutu, lang) ? MainDB.kkutu[lang] : null;
		var word: string;
		try {
			word = decodeURIComponent(req.params.word);
		} catch (e) {
			return res.sendStatus(400);
		}

		if (!TABLE) return res.sendStatus(400);
		if (!TABLE.findOne) return res.sendStatus(400);
		TABLE.findOne(['_id', word]).on(function ($doc) {
			res.send($doc);
		});
	});
	Server.get("/gwalli/kkututheme", function (req, res) {
		if (!checkAdmin(req, res)) return;

		var lang = String(req.query.lang || "");
		var TABLE = Object.prototype.hasOwnProperty.call(MainDB.kkutu, lang) ? MainDB.kkutu[lang] : null;

		if (!TABLE) return res.sendStatus(400);
		if (!TABLE.find) return res.sendStatus(400);
		var regex: RegExp;
		try {
			regex = new RegExp(String(req.query.theme || ""));
		} catch (e) {
			return res.sendStatus(400);
		}
		TABLE.find(['theme', regex]).limit(['_id', true]).on(function ($docs) {
			res.send({ list: ($docs || []).map(v => v._id) });
		});
	});
	Server.get("/gwalli/kkutuhot", function (req, res) {
		if (!checkAdmin(req, res)) return;

		File.readFile(GLOBAL.KKUTUHOT_PATH, function (err, file) {
			if (err || !file) return res.sendStatus(400);

			var data: any;
			try {
				data = JSON.parse(file.toString());
			} catch (e) {
				return res.sendStatus(500);
			}

			parseKKuTuHot().then(function ($kh) {
				res.send({ prev: data, data: $kh });
			});
		});
	});
	Server.get("/gwalli/shop/:key", function (req, res) {
		if (!checkAdmin(req, res)) return;

		var q = (req.params.key == "~ALL") ? undefined : ['_id', req.params.key];

		MainDB.kkutu_shop.find(q).on(function ($docs) {
			MainDB.kkutu_shop_desc.find(q).on(function ($desc) {
				res.send({ goods: $docs, desc: $desc });
			});
		});
	});
	Server.post("/gwalli/injeong", function (req, res) {
		if (!checkAdmin(req, res)) return;
		if (req.body.pw != GLOBAL.PASS) return res.sendStatus(400);

		var parsed: any;
		try {
			parsed = JSON.parse(req.body.list);
		} catch (e) {
			return res.sendStatus(400);
		}
		var list = parsed && parsed.list;
		if (!Array.isArray(list)) return res.sendStatus(400);

		list.forEach(function (v) {
			if (!v || typeof v !== 'object') return;
			if (v.ok) {
				var cleanId = String(v._id || "").replace(/[^가-힣0-9]/g, "");
				if (!cleanId) return;
				String(v.theme || "").split(',').forEach(function (w) {
					var theme = w.trim();
					if (theme) insertOrUpdateInjeongWords("ko", theme, [cleanId]);
				});
			} else if (v._origin) {
				MainDB.kkutu_injeong.update(['_id', v._origin]).set(['theme', "~"]).on();
			}
		});
		res.sendStatus(200);
	});
	Server.post("/gwalli/kkutudb", onKKuTuDB);
	function insertOrUpdateInjeongWords(lang: string, theme: string, list: string[]) {
		var TABLE = Object.prototype.hasOwnProperty.call(MainDB.kkutu, lang) ? MainDB.kkutu[lang] : null;
		if (!TABLE || !TABLE.insert) return false;

		list.forEach(function (item) {
			if (!item) return;
			item = item.trim();
			if (!item.length) return;
			TABLE.findOne(['_id', item]).on(function ($doc) {
				if (!$doc) return TABLE.insert(['_id', item], ['type', "INJEONG"], ['theme', theme], ['mean', "＂1＂"], ['flag', 2]).on();
				var means = ($doc.mean || "").split(/＂[0-9]+＂/g).slice(1);
				var len = means.length;

				var existingThemes = ($doc.theme || "").split(',').map(function (t: string) { return t.trim(); }).filter(Boolean);
				if (existingThemes.indexOf(theme) === -1) {
					$doc.type = $doc.type ? ($doc.type + ",INJEONG") : "INJEONG";
					$doc.theme = $doc.theme ? ($doc.theme + "," + theme) : theme;
					$doc.mean = ($doc.mean || "") + `＂${len + 1}＂`;
					TABLE.update(['_id', item]).set(['type', $doc.type], ['theme', $doc.theme], ['mean', $doc.mean]).on();
				} else {
					JLog.warn(`단어 '${item}'에는 이미 '${theme}'라는 주제가 있습니다!`);
				}
			});
		});
		return true;
	}
	function onKKuTuDB(req, res) {
		if (!checkAdmin(req, res)) return;
		if (req.body.pw != GLOBAL.PASS) return res.sendStatus(400);

		var theme = req.body.theme;
		var list = req.body.list;
		var lang = String(req.body.lang || "");

		if (typeof list === 'string' && list) list = list.split(/[,\r\n]+/);
		else return res.sendStatus(400);

		noticeAdmin(req, theme, list.length);
		if (!insertOrUpdateInjeongWords(lang, theme, list)) return res.sendStatus(400);
		if (!req.body.nof) res.sendStatus(200);
	}
	Server.post("/gwalli/kkutudb/:word", function (req, res) {
		if (!checkAdmin(req, res)) return;
		if (req.body.pw != GLOBAL.PASS) return res.sendStatus(400);
		var lang = String(req.body.lang || "");
		var TABLE = Object.prototype.hasOwnProperty.call(MainDB.kkutu, lang) ? MainDB.kkutu[lang] : null;
		var data: any;
		try {
			data = JSON.parse(req.body.data);
		} catch (e) {
			return res.sendStatus(400);
		}
		if (!data || typeof data !== 'object') return res.sendStatus(400);

		if (!TABLE) return res.sendStatus(400);
		if (!TABLE.upsert) return res.sendStatus(400);

		noticeAdmin(req, data._id);
		if (data.mean == "") {
			TABLE.remove(['_id', data._id]).on(function ($res) {
				res.send($res ? $res.toString() : "OK");
			});
		} else {
			TABLE.upsert(['_id', data._id]).set(['flag', data.flag], ['type', data.type], ['theme', data.theme], ['mean', data.mean]).on(function ($res) {
				res.send($res ? $res.toString() : "OK");
			});
		}
	});
	Server.post("/gwalli/kkutuhot", function (req, res) {
		if (!checkAdmin(req, res)) return;
		if (req.body.pw != GLOBAL.PASS) return res.sendStatus(400);

		noticeAdmin(req);
		parseKKuTuHot().then(function ($kh) {
			var i, j, obj = {};

			for (i in $kh) {
				for (j in $kh[i]) {
					obj[$kh[i][j]._id] = $kh[i][j].hit;
				}
			}
			File.writeFile(GLOBAL.KKUTUHOT_PATH, JSON.stringify(obj), function (err) {
				if (err) {
					JLog.error(err.toString());
					return res.sendStatus(500);
				}
				res.sendStatus(200);
			});
		});
	});
	Server.post("/gwalli/users", function (req, res) {
		if (!checkAdmin(req, res)) return;
		if (req.body.pw != GLOBAL.PASS) return res.sendStatus(400);

		var parsed: any;
		try {
			parsed = JSON.parse(req.body.list);
		} catch (e) {
			return res.sendStatus(400);
		}
		var list = parsed && parsed.list;
		if (!Array.isArray(list)) return res.sendStatus(400);

		list.forEach(function (item) {
			if (!item || typeof item !== 'object' || !item._id) return;
			MainDB.users.upsert(['_id', item._id]).set(item).on();
		});
		res.sendStatus(200);
	});
	Server.post("/gwalli/shop", function (req, res) {
		if (!checkAdmin(req, res)) return;
		if (req.body.pw != GLOBAL.PASS) return res.sendStatus(400);

		var parsed: any;
		try {
			parsed = JSON.parse(req.body.list);
		} catch (e) {
			return res.sendStatus(400);
		}
		var list = parsed && parsed.list;
		if (!Array.isArray(list)) return res.sendStatus(400);

		list.forEach(function (item) {
			if (!item || !item.core || !item._id) return;
			try {
				if (typeof item.core.options === 'string') {
					item.core.options = JSON.parse(item.core.options);
				}
			} catch (e) {
				item.core.options = {};
			}
			MainDB.kkutu_shop.upsert(['_id', item._id]).set(item.core).on();
			if (item.text) MainDB.kkutu_shop_desc.upsert(['_id', item._id]).set(item.text).on();
		});
		MainDB.kkutu_shop_desc.refreshLanguage(Language);
		res.sendStatus(200);
	});
	Server.get("/gwalli/ipblock", function (req, res) {
		if (!checkAdmin(req, res)) return;

		MainDB.ip_block.find(['reasonBlocked', { $not: null }]).on(function ($list) {
			res.send({ list: ($list || []).filter(function (v) { return v && v.reasonBlocked !== null && v.reasonBlocked !== undefined; }) });
		});
	});
	Server.post("/gwalli/ipblock", function (req, res) {
		if (!checkAdmin(req, res)) return;
		if (req.body.pw != GLOBAL.PASS) return res.sendStatus(400);

		var ip = String(req.body.ip || "").trim().replace(/^::ffff:/, '');
		if (!ip) return res.sendStatus(400);

		if (req.body.action === "unban") {
			MainDB.ip_block.update(['_id', ip]).set(['reasonBlocked', null], ['ipBlockedUntil', 0]).on(function () {
				JLog.info(`[Block] (/gwalli) IP 주소 ${ip} 차단 해제`);
				res.sendStatus(200);
			});
			return;
		}
		var reason = String(req.body.reason ?? "").trim();
		var days = parseInt(req.body.days, 10);
		var until: any = (!isNaN(days) && days > 0) ? (Date.now() + days * 24 * 60 * 60 * 1000) : null;

		MainDB.ip_block.upsert(['_id', ip]).set(['reasonBlocked', reason], ['ipBlockedUntil', until]).on(function () {
			JLog.info(`[Block] (/gwalli) IP 주소 ${ip} 차단 (${reason})`);
			res.sendStatus(200);
		});
	});

	// 스피드퀴즈 질문 추가

};
function noticeAdmin(req, ...args) {
	JLog.info(`[운영자] ${req.originalUrl} ${req.ip} | ${args.join(' | ')}`);
}
function checkAdmin(req, res) {
	if (global.isPublic) {
		if (req.session.profile) {
			if (GLOBAL.ADMIN.indexOf(req.session.profile.id) == -1) {
				req.session.admin = false;
				return res.send({ error: 400 }), false;
			}
		} else {
			req.session.admin = false;
			return res.send({ error: 400 }), false;
		}
	}
	return true;
}
function parseKKuTuHot() {
	var R = new Lizard.Tail();

	Lizard.all([
		query(`SELECT * FROM kkutu_ko WHERE hit > 0 ORDER BY hit DESC LIMIT 50`),
		query(`SELECT * FROM kkutu_ko WHERE _id ~ '^...$' AND hit > 0 ORDER BY hit DESC LIMIT 50`),
		query(`SELECT * FROM kkutu_ko WHERE type = 'INJEONG' AND hit > 0 ORDER BY hit DESC LIMIT 50`),
		query(`SELECT * FROM kkutu_en WHERE hit > 0 ORDER BY hit DESC LIMIT 50`)
	]).then(function ($docs) {
		R.go($docs);
	});
	function query(q) {
		var R = new Lizard.Tail();

		MainDB.kkutu['ko'].direct(q, function (err, $docs) {
			if (err) {
				JLog.error(err.toString());
				return R.go([]);
			}
			R.go(($docs && $docs.rows) || []);
		});
		return R;
	}
	return R;
}