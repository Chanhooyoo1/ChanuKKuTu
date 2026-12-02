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

import Const = require('../../const');
import Lizard = require('../../sub/lizard');
var DB;
var DIC;

const ROBOT_START_DELAY = Const.ROBOT_START_DELAY;
const ROBOT_TYPE_COEF = Const.ROBOT_TYPE_COEF;
const ROBOT_THINK_COEF = Const.ROBOT_THINK_COEF;
const getMission = Const.getMission;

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
		if (my.opts.mission) my.game.mission = getMission(my.rule.lang);
		my.byMaster('roundReady', {
			round: my.game.round,
			theme: my.game.theme,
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
	getAuto.call(my, my.game.theme, 0).then(function (w) {
		if (!my.gaming || !my.game.seq) return;
		my.byMaster('turnEnd', {
			ok: false,
			target: target ? target.id : null,
			score: score,
			hint: w
		}, true);
		my.game._rrt = setTimeout(my.roundReady, 3000);
	});
	clearTimeout(my.game.robotTimer);
};
export const submit = function (client, text, data) {
	var score, l, t;
	var my = this;
	var tv = (new Date()).getTime();
	var mgt = my.game.seq[my.game.turn];

	if (!mgt) return client.chat(text);
	if (mgt.robot) {
		if (client !== mgt) return client.chat(text);
	} else if (mgt != client.id) {
		return client.chat(text);
	}
	if (!my.game.theme) return client.chat(text);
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

		l = my.rule.lang;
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
					my.game.mission = getMission(my.rule.lang);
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
				if (!client.robot) {
					client.invokeWordPiece(text, 1);
					my.getWordTable(l).update(['_id', text]).set(['hit', $doc.hit + 1]).on();
				}
			}
			function denied(code?) {
				my.game.loading = false;
				client.publish('turnError', { code: code || 404, value: text }, true);
			}
			if ($doc) {
				if (!my.opts.injeong && ($doc.flag & Const.KOR_FLAG.INJEONG)) denied();
				else if (my.opts.strict && (!$doc.type.match(Const.KOR_STRICT) || $doc.flag >= 4)) denied(406);
				else if (my.opts.loanword && ($doc.flag & Const.KOR_FLAG.LOANWORD)) denied(405);
				else if ($doc.theme.match(toRegex(my.game.theme)) == null) denied(407);
				else preApproved();
			} else {
				denied();
			}
		}
		my.getWordTable(l).findOne(['_id', text]).on(onDB);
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

	getAuto.call(my, my.game.theme, 2).then(function (list) {
		if (list.length) {
			list.sort(function () { return Math.random() - 0.5; });

			pickList(list);
		} else denied();
	});
	function denied(code?) {
		text = "... T.T";
		after();
	}
	function pickList(list) {
		if (list) do {
			if (!(w = list.shift())) break;
		} while (false);
		if (w) {
			text = w._id;
			delay += 500 * ROBOT_THINK_COEF[level] * Math.random() / Math.log(1.1 + w.hit);
			after();
		} else denied();
	}
	function after() {
		if (!my.gaming || !my.game.seq || my.game.late || my.game.seq[my.game.turn] !== robot) return;
		delay += text.length * ROBOT_TYPE_COEF[level];
		clearTimeout(my.game.robotTimer);
		my.game.robotTimer = setTimeout(my.turnRobot, delay, robot, text);
	}
};
function toRegex(theme) {
	return new RegExp(`(^|,)${theme}($|,)`);
}
function getAuto(theme, type) {
	/* type
		0 무작위 단어 하나
		1 존재 여부
		2 단어 목록
	*/
	var my = this;
	var R = new Lizard.Tail();
	var bool = type == 1;

	var aqs: any[] = [['theme', toRegex(theme)]];
	var aft;
	var raiser;
	var lst = false;

	if (my.game.chain) aqs.push(['_id', { '$nin': my.game.chain }]);
	// 어인정 모드가 꺼져 있으면 어인정 단어는 제외
	if (my.rule.lang == "ko" && !my.opts.injeong) aqs.push(['flag', { '$nand': Const.KOR_FLAG.INJEONG }]);
	raiser = my.getWordTable().find(...aqs).limit(bool ? 1 : 123);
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