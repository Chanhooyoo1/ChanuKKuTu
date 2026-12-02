/**
 * Rule the words! KKuTu Online
 * Copyright (C) 2017 JJoriping(op@jjo.kr)
 * * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 * * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 * * You should have received a copy of the GNU General Public License
 * along with this program. If not, see <http://www.gnu.org/licenses/>.
 */

import Const = require('../../const');
import Lizard = require('../../sub/lizard');
var DB;
var DIC;

const ROBOT_START_DELAY = Const.ROBOT_START_DELAY;
const ROBOT_TYPE_COEF = Const.ROBOT_TYPE_COEF;
const ROBOT_THINK_COEF = Const.ROBOT_THINK_COEF;
const ROBOT_HIT_LIMIT = Const.ROBOT_HIT_LIMIT;

export const init = function (_DB, _DIC) {
	DB = _DB;
	DIC = _DIC;
};
export const getTitle = function () {
	var R = new Lizard.Tail();
	var my = this;

	setTimeout(function () {
		R.go("①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳");
	}, 500);
	return R;
};
export const roundReady = function () {
	var my = this;
	var ijl = my.opts.injpick.length;

	clearTimeout(my.game.turnTimer);
	clearTimeout(my.game.robotTimer);
	clearTimeout(my.game._turnT);
	my.game.loading = false;
	my.game._turnEndRetry = 0;
	my.game.round++;
	my.game.roundTime = my.time * 1000;
	if (my.game.round <= my.round) {
		my.game.theme = my.opts.injpick[Math.floor(Math.random() * ijl)];
		my.game.chain = [];
		if (my.opts.mission) my.game.mission = getMission(my);
		my.byMaster('roundReady', {
			round: my.game.round,
			theme: 'ALL',
			mission: my.game.mission
		}, true);
		my.game.turnTimer = setTimeout(my.turnStart, 2400);
	} else {
		my.roundEnd();
	}
};
export const turnStart = function (force) {
	var my = this;
	var speed;
	var si;

	if (!my.game.chain) return;
	my.game.roundTime = Math.min(my.game.roundTime, Math.max(10000, 150000 - my.game.chain.length * 1500));
	speed = my.getTurnSpeed(my.game.roundTime);
	my.game.speed = speed;
	clearTimeout(my.game.turnTimer);
	clearTimeout(my.game.robotTimer);
	clearTimeout(my.game._turnT);
	my.game.loading = false;
	my.game._turnEndRetry = 0;
	my.game.late = false;
	my.game.turnTime = 15000 - 1400 * speed;
	my.game.turnAt = (new Date()).getTime();
	my.byMaster('turnStart', {
		turn: my.game.turn,
		speed: speed,
		roundTime: my.game.roundTime,
		turnTime: my.game.turnTime,
		mission: my.game.mission,
		seq: force ? my.game.seq : undefined
	}, true);
	my.game.turnTimer = setTimeout(my.turnEnd, Math.min(my.game.roundTime, my.game.turnTime + 100));
	if (si = my.game.seq[my.game.turn]) if (si.robot) {
		my.readyRobot(si);
	}
};
export const turnEnd = function () {
	var my = this;
	var target = DIC[my.game.seq[my.game.turn]] || my.game.seq[my.game.turn];
	var score;

	if (my.game.loading) {
		my.game._turnEndRetry = (my.game._turnEndRetry || 0) + 1;
		if (my.game._turnEndRetry <= 10) {
			my.game.turnTimer = setTimeout(my.turnEnd, 100);
			return;
		}
		my.game.loading = false;
	}
	my.game._turnEndRetry = 0;
	my.game.loading = false;
	if (!my.game.chain) return;

	my.game.late = true;
	if (target) if (target.game) {
		if (my.opts.boom) {
			score = -target.game.score;
			target.game.score = 0;
		} else {
			score = Const.getPenalty(my.game.chain, target.game.score);
			target.game.score += score;
		}
	}
	my.byMaster('turnEnd', {
		ok: false,
		target: target ? target.id : null,
		score: score,
		hint: ''
	}, true);
	my.game._rrt = setTimeout(my.roundReady, 3000);
	clearTimeout(my.game.robotTimer);
};
export const submit = function (client, text, data) {
	var score, t;
	var my = this;
	var tv = (new Date()).getTime();
	var mgt = my.game.seq[my.game.turn];

	if (!mgt) return client.chat(text);
	if (mgt.robot) {
		if (client !== mgt) return client.chat(text);
	} else if (mgt != client.id) {
		return client.chat(text);
	}
	if (my.game.loading) return;

	var dupCount = 0;
	if (my.game.chain) {
		for (var i = 0; i < my.game.chain.length; i++) {
			if (my.game.chain[i] === text) dupCount++;
		}
	}

	var isAllowed = false;
	if (my.opts.return) {
		if (dupCount < 5) isAllowed = true;
	} else {
		if (dupCount === 0) isAllowed = true;
	}

	if (isAllowed) {
		var searchLang = 'ko';

		if (/^[a-zA-Z0-9\s']+$/.test(text)) {
			searchLang = 'en';
		}

		my.game.loading = true;
		my.game._loadingAt = tv;

		function onDB($doc) {
			if (!my.game || !my.game.chain) {
				if (my.game) my.game.loading = false;
				return;
			}
			function preApproved() {
				if (my.game) my.game.loading = false;
				if (!my.game || my.game.late) return;
				if (!my.game.chain) return;

				my.game.late = true;
				clearTimeout(my.game.turnTimer);
				t = tv - my.game.turnAt;
				var bonus = 0;
				if (my.opts.return && dupCount > 0) {
					score = 0;
				} else {
					var baseScore = my.getScore(text, t, true);
					score = my.getScore(text, t);
					bonus = (my.game.mission === true) ? score - baseScore : 0;
				}
				my.game.chain.push(text);
				my.game.roundTime = Math.max(1, my.game.roundTime - t);
				client.game.score += score;
				client.game.bonus += bonus;
				client.publish('turnEnd', {
					ok: true,
					value: text,
					mean: $doc.mean,
					theme: $doc.theme,
					wc: $doc.type,
					score: score,
					bonus: bonus,
					baby: $doc.baby
				}, true);

				if (my.game.mission === true || (my.opts.mission && my.opts.randommission)) {
					my.game.mission = getMission(my);
				}
				clearTimeout(my.game._turnT);
				my.game._turnT = setTimeout(function () {
					if (!my.game || !my.game.seq) {
						if (my.turnNext) my.turnNext();
						return;
					}
					if (my.opts.randomturn) {
						var len = my.game.seq.length;
						if (len > 0) {
							my.game.turn = Math.floor(Math.random() * len);
							my.turnStart();
							return;
						}
					}
					my.turnNext();
				}, my.game.turnTime / 6);

				if (!client.robot && $doc.type !== 'unknown') {
					client.invokeWordPiece(text, 1);
					my.getWordTable(searchLang).update(['_id', text]).set(['hit', $doc.hit + 1]).on();
				}
			}

			function denied(code?) {
				my.game.loading = false;
				client.publish('turnError', { code: code || 404, value: text }, true);
			}

			if ($doc) {
				preApproved();
			} else {
				if (my.opts.free) {

					if (/[!-\&(-\/:-@\[-`{-~]/.test(text)) {
						denied(411);
						return;
					}

					$doc = {
						mean: "",
						theme: "",
						type: "unknown",
						hit: 0,
						baby: 0
					};
					preApproved();
				} else {
					denied();
				}
			}
		}

		my.getWordTable(searchLang).findOne(['_id', text]).on(onDB);
	} else {
		client.publish('turnError', { code: 409, value: text }, true);
	}
};
export const getScore = function (text, delay, ignoreMission) {
	var my = this;
	var tr = 1 - delay / my.game.turnTime;
	var score = Const.getPreScore(text, my.game.chain, tr);
	var arr;

	if (!ignoreMission) if (arr = text.match(new RegExp(my.game.mission, "g"))) {
		score += score * 0.5 * arr.length;
		my.game.mission = true;
	}
	return Math.round(score);
};
export const readyRobot = function (robot) {
	var my = this;
	var level = robot.level;
	var delay = ROBOT_START_DELAY[level];
	var w, text;

	// (신규) 자유 모드에서는 봇도 사전 단어만 치지 않고, 이따금 랜덤한
	// 글자 조합(예: "ㅇㅁ로나어로머나옮ㄴㅇㅎ" 같은)을 칠 수 있도록 합니다.
	// (기존에는 항상 사전 검색 결과만 사용했음)
	if (my.opts.free && Math.random() < 0.35) {
		var randomLen = Math.floor(Math.random() * 6) + 2; // 2~7자
		var b = "";

		for (var k = 0; k < randomLen; k++) {
			b += String.fromCharCode(0xAC00 + Math.floor(Math.random() * 11172));
		}
		text = b;
		delay += text.length * ROBOT_TYPE_COEF[level];
		clearTimeout(my.game.robotTimer);
		my.game.robotTimer = setTimeout(my.turnRobot, delay, robot, text);
		return;
	}

	var targetLang = (Math.random() < 0.5) ? 'en' : 'ko';

	var skipCount = Math.floor(Math.random() * 10000);

	function trySearch(sv) {
		getAuto.call(my, 2, targetLang, sv).then(function (list) {
			if (list && list.length > 0) {
				processList(list);
			} else {
				if (sv > 0) {
					trySearch(0);
				} else {
					denied();
				}
			}
		});
	}

	trySearch(skipCount);

	function denied(code?) {
		text = "... T.T";
		after();
	}

	function processList(list) {
		list.sort(function (a, b) { return b.hit - a.hit; });
		if (ROBOT_HIT_LIMIT[level] > list[0].hit) denied();
		else pickList(list);
	}

	function pickList(list) {
		w = null;
		if (list) {
			while (list.length > 0) {
				var item = list.shift();
				if (!item) break;

				if (/[!-\&(-\/:-@\[-`{-~]/.test(item._id)) {
					continue;
				}

				w = item;
				break;
			}
		}

		if (w) {
			text = w._id;
			delay += 500 * ROBOT_THINK_COEF[level] * Math.random() / Math.log(1.1 + w.hit);
			after();
		} else {
			denied();
		}
	}

	function after() {
		if (!my.gaming || !my.game.seq || my.game.late || my.game.seq[my.game.turn] !== robot) return;
		delay += text.length * ROBOT_TYPE_COEF[level];
		clearTimeout(my.game.robotTimer);
		my.game.robotTimer = setTimeout(my.turnRobot, delay, robot, text);
	}
};
function getMission(my) {
	var arrKo = Const.MISSION_ko || [];
	var arrEn = Const.MISSION_en || [];
	var arr = arrKo.concat(arrEn);

	if (!arr || arr.length === 0) return "-";
	return arr[Math.floor(Math.random() * arr.length)];
}
function getAuto(type, targetLang, skipVal) {
	/* type
		0 무작위 단어 하나
		1 존재 여부
		2 단어 목록
	*/
	var my = this;
	var R = new Lizard.Tail();
	var bool = type == 1;

	var searchLang = targetLang || my.rule.lang;

	var aqs: any[] = [];
	var aft;
	var raiser;
	var lst = false;

	if (my.game.chain) aqs.push(['_id', { '$nin': my.game.chain }]);
	// 어인정 모드가 꺼져 있으면 한국어 어인정 단어는 제외
	if (searchLang == "ko" && !my.opts.injeong) aqs.push(['flag', { '$nand': Const.KOR_FLAG.INJEONG }]);

	var query = my.getWordTable(searchLang).find(...aqs);

	if (skipVal && skipVal > 0 && typeof query.skip === 'function') {
		query = query.skip(skipVal);
	}

	raiser = query.limit(bool ? 1 : 123);

	switch (type) {
		case 0:
		default:
			aft = function ($md) {
				R.go($md[Math.floor(Math.random() * $md.length)]);
			};
			break;
		case 1:
			aft = function ($md) {
				R.go($md.length ? true : false);
			};
			break;
		case 2:
			aft = function ($md) {
				R.go($md);
			};
			break;
	}
	raiser.on(aft);

	return R;
}