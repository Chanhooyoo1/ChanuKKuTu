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

import https = require('https');
import { DB as MainDB } from '../db';
import * as JLog from '../../sub/jjlog';
import { libPath } from '../../sub/paths';
const GLOBAL: Record<string, any> = require(libPath('sub/global.json'));
import Const = require('../../const');

const obtain = Const.obtainBoxItem;
const consume = Const.consumeBoxItem;

export const run = function (Server, page) {

	Server.get("/box", function (req, res) {
		if (req.session.profile) {
			/*if(Const.ADMIN.indexOf(req.session.profile.id) == -1){
				return res.send({ error: 555 });
			}*/
		} else {
			return res.send({ error: 400 });
		}
		MainDB.users.findOne(['_id', req.session.profile.id]).limit(['box', true]).on(function ($body) {
			if (!$body) {
				res.send({ error: 400 });
			} else {
				res.send($body.box);
			}
		});
	});
	Server.get("/help", function (req, res) {
		page(req, res, "help", {
			'KO_INJEONG': Const.KO_INJEONG
		});
	});
	Server.get("/ranking", function (req, res) {
		var pg = Number(req.query.p);
		var id = req.query.id;

		function process($body) {
			if (!$body || !$body.data || $body.data.length == 0) return res.send($body);

			var ids = $body.data.map(function (e) { return e.id; });
			MainDB.users.find(['_id', { '$in': ids }]).limit(['nickname', true]).on(function ($res) {
				if ($res) {
					var map = {};
					$res.forEach(function (e) { map[e._id] = e.nickname; });
					$body.data.forEach(function (e) {
						if (map[e.id]) e.nickname = map[e.id];
					});
				}
				res.send($body);
			});
		}

		if (id) {
			MainDB.redis.getSurround(id, 15).then(process);
		} else {
			if (isNaN(pg)) pg = 0;
			MainDB.redis.getPage(pg, 15).then(process);
		}
	});
	Server.get("/injeong/:word", function (req, res) {
		if (!req.session.profile) return res.send({ error: 402 });
		var word = req.params.word;
		var theme = req.query.theme;
		var now = Date.now();

		if (now - req.session.injBefore < 2000) return res.send({ error: 429 });
		req.session.injBefore = now;

		MainDB.kkutu['ko'].findOne(['_id', word.replace(/[^가-힣0-9]/g, "")]).on(function ($word) {
			if ($word) return res.send({ error: 409 });
			MainDB.kkutu_injeong.findOne(['_id', word]).on(function ($ij) {
				if ($ij) {
					if ($ij.theme == '~') return res.send({ error: 406 });
					else return res.send({ error: 403 });
				}
				https.get("https://namu.moe/w/" + encodeURI(word), function (_res) {
					_res.resume();
					if (_res.statusCode != 200) return res.send({ error: 405 });
					MainDB.kkutu_injeong.insert(['_id', word], ['theme', theme], ['createdAt', now], ['writer', req.session.profile.id]).on(function ($res) {
						res.send({ message: "OK" });
					});
				}).on('error', function () {
					return res.send({ error: 400 });
				});
			});
		});
	});
	Server.get("/cf/:word", function (req, res) {
		res.send(getCFRewards(req.params.word, Number(req.query.l || 0), req.query.b == "1"));
	});
	Server.get("/shop", function (req, res) {
		MainDB.kkutu_shop.find().limit(['cost', true], ['term', true], ['group', true], ['options', true], ['updatedAt', true]).on(function ($goods) {
			res.json({ goods: $goods });
		});
		// res.json({ error: 555 });
	});
	Server.get("/user/:id", function (req, res) {
		var userId = req.params.id;

		MainDB.users.findOne(['_id', userId]).limit(['nickname', true], ['exordial', true], ['kkutu', true], ['equip', true]).on(function ($user) {
			if (!$user) return res.json({ error: 405 });

			res.json({
				id: $user._id,
				nickname: $user.nickname,
				profile: {
					title: $user.nickname,
					name: $user.nickname,
					image: "/img/kkutu/guest.png"
				},
				exordial: $user.exordial || "",
				data: {
					score: ($user.kkutu && $user.kkutu.score) || 0,
					record: ($user.kkutu && $user.kkutu.record) || {}
				},
				equip: $user.equip || {},
				offline: true
			});
		});
	});
	Server.get("/user-id", function (req, res) {
		var nickname = String(req.query.nickname || "").trim();

		if (!nickname) return res.json({ error: 400 });
		MainDB.users.findOne(['nickname', nickname]).limit(['nickname', true]).on(function ($user) {
			if (!$user) return res.json({ error: 405 });

			res.json({
				id: $user._id,
				nickname: $user.nickname
			});
		});
	});

	// POST
	Server.post("/profile", function (req, res) {
		let nickname = typeof req.body.nickname === 'string' ? req.body.nickname.trim() : "";
		const exordial = typeof req.body.exordial === 'string' ? req.body.exordial : undefined;

		if (!req.session.profile) return res.send({ error: 400 });

		if (exordial !== undefined) MainDB.users.update(['_id', req.session.profile.id]).set(['exordial', exordial.slice(0, 100)]).on();
		if (!nickname) return res.send({ result: 200 });

		if (nickname.length > 16) nickname = nickname.slice(0, 16);
		MainDB.users.findOne(['nickname', nickname]).on(function (data) {
			if (data) return res.send({ error: 456 });
			MainDB.users.findOne(['_id', req.session.profile.id]).on(function (requester) {
				if (!requester) return res.send({ error: 400 });
				const now = Number(new Date());
				if (GLOBAL.NICKNAME_LIMIT.TERM > 0 && requester.nickChanged) {
					const changedDate = new Date(Number(requester.nickChanged));

					changedDate.setDate(changedDate.getDate() + GLOBAL.NICKNAME_LIMIT.TERM);
					if (now < Number(changedDate)) return res.send({ error: 457 });
				}

				MainDB.users.update(['_id', req.session.profile.id]).set(['nickname', nickname], ['nickChanged', now]).on();
				req.session.profile = { ...req.session.profile, name: nickname, title: nickname, nickname };
				MainDB.session.update(['_id', req.sessionID]).set(['profile', req.session.profile]).on();
				return res.send({ result: 200 });
			});
		});
	});
	Server.post("/buy/:id", function (req, res) {
		if (req.session.profile) {
			var uid = req.session.profile.id;
			var gid = req.params.id;

			MainDB.kkutu_shop.findOne(['_id', gid]).on(function ($item) {
				if (!$item) return res.json({ error: 400 });
				if ($item.cost < 0) return res.json({ error: 400 });
				MainDB.users.findOne(['_id', uid]).limit(['money', true], ['box', true]).on(function ($user) {
					if (!$user) return res.json({ error: 400 });
					if (!$user.box) $user.box = {};
					var postM = $user.money - $item.cost;

					if (postM < 0) return res.send({ error: 400 });

					obtain($user, gid, 1, $item.term);
					MainDB.users.update(['_id', uid]).set(
						['money', postM],
						['box', $user.box]
					).on(function ($fin) {
						res.send({ result: 200, money: postM, box: $user.box });
						JLog.log("[구매] " + gid + " by " + uid);
					});
					// HIT를 올리는 데에 동시성 문제가 발생한다. 조심하자.
					MainDB.kkutu_shop.update(['_id', gid]).set(['hit', $item.hit + 1]).on();
				});
			});
		} else res.json({ error: 423 });
	});
	Server.post("/equip/:id", function (req, res) {
		if (!req.session.profile) return res.json({ error: 400 });
		var uid = req.session.profile.id;
		var gid = req.params.id;
		var isLeft = req.body.isLeft == "true";
		var now = Date.now() * 0.001;

		MainDB.users.findOne(['_id', uid]).limit(['box', true], ['equip', true]).on(function ($user) {
			if (!$user) return res.json({ error: 400 });
			if (!$user.box) $user.box = {};
			if (!$user.equip) $user.equip = {};
			var q = $user.box[gid], r;

			MainDB.kkutu_shop.findOne(['_id', gid]).limit(['group', true], ['term', true]).on(function ($item) {
				if (!$item) return res.json({ error: 430 });
				if (!Const.AVAIL_EQUIP.includes($item.group) && $item.group != "Mfront") return res.json({ error: 400 });

				var part = $item.group;
				if (part.substr(0, 3) == "BDG") part = "BDG";
				if (part == "Mhand") part = isLeft ? "Mlhand" : "Mrhand";
				var qid = $user.equip[part];

				if (qid) {
					r = $user.box[qid];
					if (r && r.expire) {
						obtain($user, qid, 1, r.expire, true);
					} else {
						obtain($user, qid, 1, 0, true);
					}
				}
				if (qid == $item._id) {
					delete $user.equip[part];
				} else {
					if (!q || (q.value !== undefined && q.value <= 0) || (q.expire && q.expire < now)) return res.json({ error: 430 });
					consume($user, gid, 1);
					$user.equip[part] = $item._id;
				}
				MainDB.users.update(['_id', uid]).set(['box', $user.box], ['equip', $user.equip]).on(function ($res) {
					res.send({ result: 200, box: $user.box, equip: $user.equip });
				});
			});
		});
	});
	Server.post("/payback/:id", function (req, res) {
		if (!req.session.profile) return res.json({ error: 400 });
		var uid = req.session.profile.id;
		var gid = req.params.id;
		var isDyn = gid.charAt(0) == '$';
		var now = Date.now() * 0.001;

		MainDB.users.findOne(['_id', uid]).limit(['money', true], ['box', true], ['equip', true]).on(function ($user) {
			if (!$user) return res.json({ error: 400 });
			if (!$user.box) $user.box = {};
			var q = $user.box[gid];

			if (!q || (q.value !== undefined && q.value <= 0) || (q.expire && q.expire < now)) return res.json({ error: 430 });
			MainDB.kkutu_shop.findOne(['_id', isDyn ? gid.slice(0, 4) : gid]).limit(['cost', true]).on(function ($item) {
				if (!$item) return res.json({ error: 430 });

				var isEquipped = false;
				if ($user.equip) {
					for (var ek in $user.equip) {
						if ($user.equip[ek] == gid) {
							isEquipped = true;
							break;
						}
					}
				}
				consume($user, gid, 1, !isEquipped);
				$user.money = Number($user.money) + Math.round(0.2 * Number($item.cost));
				MainDB.users.update(['_id', uid]).set(['money', $user.money], ['box', $user.box]).on(function ($res) {
					res.send({ result: 200, box: $user.box, money: $user.money });
				});
			});
		});
	});
	function blendWord(word) {
		var lang = parseLanguage(word);
		var i, kl = [];
		var kr = [];

		if (lang == "en") return String.fromCharCode(97 + Math.floor(Math.random() * 26));
		if (lang == "ko") {
			if (!word || word.length < 3) return "가";
			for (i = word.length - 1; i >= 0; i--) {
				var k = word.charCodeAt(i) - 0xAC00;
				if (k < 0 || k > 11171) k = 0;

				kl.push([Math.floor(k / 28 / 21), Math.floor(k / 28) % 21, k % 28]);
			}
			var order = [0, 1, 2];
			for (i = order.length - 1; i > 0; i--) {
				var j = Math.floor(Math.random() * (i + 1));
				var tmp = order[i];
				order[i] = order[j];
				order[j] = tmp;
			}
			order.forEach((v, idx) => {
				kr.push(kl[v][idx]);
			});
			return String.fromCharCode(((kr[0] * 21) + kr[1]) * 28 + kr[2] + 0xAC00);
		}
	}
	function parseLanguage(word) {
		return word.match(/[a-zA-Z]/) ? "en" : "ko";
	}
	Server.post("/cf", function (req, res) {
		if (!req.session.profile) return res.json({ error: 400 });
		if (typeof req.body.tray !== 'string') return res.json({ error: 400 });
		var uid = req.session.profile.id;
		var tray = (req.body.tray || "").split('|');
		var i, o;

		if (tray.length < 1 || tray.length > 6) return res.json({ error: 400 });
		for (i in tray) {
			if (!/^\$WP[A-C].$/.test(tray[i])) return res.json({ error: 400 });
		}
		MainDB.users.findOne(['_id', uid]).limit(['money', true], ['box', true]).on(function ($user) {
			if (!$user) return res.json({ error: 400 });
			if (!$user.box) $user.box = {};
			var req = {}, word = "", level = 0;
			var cfr, gain = [];
			var blend;

			for (i in tray) {
				word += tray[i].slice(4);
				level += 68 - tray[i].charCodeAt(3);
				req[tray[i]] = (req[tray[i]] || 0) + 1;
				var owned = $user.box[tray[i]];
				var qty = (owned && owned.value !== undefined) ? owned.value : (owned || 0);
				if (qty < req[tray[i]]) return res.json({ error: 434 });
			}
			MainDB.kkutu[parseLanguage(word)].findOne(['_id', word]).on(function ($dic) {
				if (!$dic) {
					if (word.length == 3) {
						blend = true;
					} else return res.json({ error: 404 });
				}
				cfr = getCFRewards(word, level, blend);
				if ($user.money < cfr.cost) return res.json({ error: 407 });
				for (i in req) consume($user, i, req[i]);
				for (i in cfr.data) {
					o = cfr.data[i];

					if (Math.random() >= o.rate) continue;
					if (o.key.charAt(4) == "?") {
						o.key = o.key.slice(0, 4) + (blend ? blendWord(word) : word.charAt(Math.floor(Math.random() * word.length)));
					}
					obtain($user, o.key, o.value, o.term);
					gain.push(o);
				}
				$user.money -= cfr.cost;
				MainDB.users.update(['_id', uid]).set(['money', $user.money], ['box', $user.box]).on(function ($res) {
					res.send({ result: 200, box: $user.box, money: $user.money, gain: gain });
				});
			});
		});
		// res.send(getCFRewards(req.params.word, Number(req.query.l || 0)));
	});
	Server.get("/dict/:word", function (req, res) {
		var word = req.params.word;
		var lang = String(req.query.lang || "");
		var db = String(req.query.db || "");
		var tableKey = lang === "ko" && ["g", "p", "u"].indexOf(db) !== -1 ? lang + "_" + db : lang;
		var DB = Object.prototype.hasOwnProperty.call(MainDB.kkutu, tableKey) ? MainDB.kkutu[tableKey] : null;

		if (!DB) return res.send({ error: 400 });
		if (!DB.findOne) return res.send({ error: 400 });
		DB.findOne(['_id', word]).on(function ($word) {
			if (!$word) return res.send({ error: 404 });
			function sendWord($definition) {
				res.send({
					word: $word._id,
					mean: $definition.mean,
					theme: $word.theme,
					type: $definition.type
				});
			}
			if (lang === "ko" && (db === "g" || db === "p")) {
				return MainDB.kkutu.ko_u.findOne(['_id', word]).on(function ($compoundWord) {
					sendWord($compoundWord || $word);
				});
			}
			sendWord($word);
		});
	});

};
function getCFRewards(word, level, blend) {
	var R = [];
	var f = {
		len: word.length, // 최대 6
		lev: level // 최대 18
	};
	var cost = 20 * f.lev;
	var wur = f.len / 36; // 최대 2.867

	if (blend) {
		if (wur >= 0.5) {
			R.push({ key: "$WPA?", value: 1, rate: 1 });
		} else if (wur >= 0.35) {
			R.push({ key: "$WPB?", value: 1, rate: 1 });
		} else if (wur >= 0.05) {
			R.push({ key: "$WPC?", value: 1, rate: 1 });
		}
		cost = Math.round(cost * 0.2);
	} else {
		R.push({ key: "dictPage", value: Math.round(f.len * 0.6), rate: 1 });
		R.push({ key: "boxB4", value: 1, rate: Math.min(1, f.lev / 7) });
		if (f.lev >= 5) {
			R.push({ key: "boxB3", value: 1, rate: Math.min(1, f.lev / 15) });
			cost += 10 * f.lev;
			wur += f.lev / 20;
		}
		if (f.lev >= 10) {
			R.push({ key: "boxB2", value: 1, rate: Math.min(1, f.lev / 30) });
			cost += 20 * f.lev;
			wur += f.lev / 10;
		}
		if (wur >= 0.05) {
			if (wur > 1) R.push({ key: "$WPC?", value: Math.floor(wur), rate: 1 });
			R.push({ key: "$WPC?", value: 1, rate: wur % 1 });
		}
		if (wur >= 0.35) {
			if (wur > 2) R.push({ key: "$WPB?", value: Math.floor(wur / 2), rate: 1 });
			R.push({ key: "$WPB?", value: 1, rate: (wur / 2) % 1 });
		}
		if (wur >= 0.5) {
			R.push({ key: "$WPA?", value: 1, rate: wur / 3 });
		}
	}
	return { data: R, cost: cost };
}