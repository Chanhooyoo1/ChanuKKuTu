/**
Rule the words! KKuTu Online
Copyright (C) 2017 JJoriping(op@jjo.kr)

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program. If not, see <http://www.gnu.org/licenses/>.
*/

import Const = require('../../const');
import Lizard = require('../../sub/lizard');
var ROBOT_CATCH_RATE = [0.05, 0.1, 0.3, 0.5, 0.7, 1];
var ROBOT_TYPE_COEF = [2000, 1200, 800, 300, 100, 0];
var DB;
var DIC;
var ROOM;

export const init = function (_DB, _DIC, _ROOM) {
	DB = _DB;
	DIC = _DIC;
	ROOM = _ROOM;
};
export const getTitle = function () {
	var R = new Lizard.Tail();
	var my = this;

	my.game.done = [];
	setTimeout(function () {
		R.go("①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳");
	}, 500);
	return R;
};
export const roundReady = function () {
	var my = this;
	var ijl = my.opts.injpick.length;
	function toPlayerId(entry) {
		return (entry && typeof entry == 'object') ? entry.id : entry;
	}
	if (!my.pq) my.pq = {};
	switch (my.pq.order || "order") {
		case "correct":
			if (!my.game.turn) my.game.turn = 0;
			if (my.game.winner && my.game.winner.length > 0) {
				var winner = my.game.seq.findIndex(function (v) {
					return toPlayerId(v) == my.game.winner[0];
				});
				my.game.turn = winner == -1 ? my.game.turn : winner;
			} else if (my.game.round != 0 && my.game.seq && my.game.seq.length > 0) {
				my.game.turn = (my.game.turn + 1) % my.game.seq.length;
			} else {
				my.game.turn = 0;
			}
			break;
		case "random":
			my.game.turn = Math.floor((Math.random() * my.game.seq.length));
			break;
		case "order":
		default:
			if (!my.game.turn) my.game.turn = 0;
			if (my.game.round != 0) my.game.turn++;
			if (my.game.seq.length <= my.game.turn) my.game.turn = 0;
			break;
	}

	clearTimeout(my.game.qTimer);
	my.game.themeBonus = 0.3 * Math.log(0.6 * ijl + 1);
	my.game.winner = [];
	my.game.giveup = [];
	my.game.round++;
	my.game.roundTime = my.time * 1000;
	if (my.game.round <= my.round) {
		my.game.theme = my.opts.injpick[Math.floor(Math.random() * ijl)];
		getAnswer.call(my, my.game.theme, my.pq.wordlength).then(function ($ans) {
			if (!my.game.done) return;
			if (!$ans || !$ans._id) {
				getAnswer.call(my, my.game.theme, "random").then(function ($ans) {
					if (!my.game.done) return;

					// $ans가 null이면 골치아프다...
					if (!$ans || !$ans._id) {
						my.game.answer = null;
						my.byMaster('turnEnd', { answer: "", noAnswer: true }, true);
						my.game._rrt = setTimeout(my.roundReady, 2500);
						return;
					}
					my.game.late = false;
					my.game.answer = $ans;
					my.game.done.push($ans._id);
					my.byMaster('roundReady', {
						round: my.game.round,
						theme: my.game.theme,
						turn: my.game.turn,
						length: my.game.answer._id.length
					}, true);
					my.game.turnTimer = setTimeout(my.turnStart, 2400);
				});
			} else {
				my.game.late = false;
				my.game.answer = $ans;
				my.game.done.push($ans._id);
				my.byMaster('roundReady', {
					round: my.game.round,
					theme: my.game.theme,
					turn: my.game.turn,
					length: my.game.answer._id.length
				}, true);
				my.game.turnTimer = setTimeout(my.turnStart, 2400);
			}
		});
	} else {
		my.roundEnd();
	}
};
export const turnStart = function () {
	var my = this;
	var i;
	if (!my.game || !my.game.seq || !my.game.answer || !my.game.answer._id) return;
	var turnEntry = my.game.seq[my.game.turn];
	var turnId = (turnEntry && typeof turnEntry == 'object') ? turnEntry.id : turnEntry;

	my.game.roundAt = (new Date()).getTime();
	my.game.meaned = 0;
	my.game.primary = 0;
	my.game.qTimer = setTimeout(my.turnEnd, my.game.roundTime);
	my.game.turning = true;
	var text = "";
	for (i = 0; i < my.game.answer._id.length; i++)
		text += "○";
	my.byMaster('turnStart',
		{
			ID: turnId,
			ME: {
				char: my.game.answer._id,
				roundTime: my.game.roundTime
			},
			OTHER: {
				char: text,
				roundTime: my.game.roundTime
			}
		}, true, true);
};
export const turnEnd = function () {
	var my = this;
	var i;

	if (my.game.robots) {
		for (i in my.game.robots) {
			if (my.game.robots[i]) clearTimeout(my.game.robots[i]._timer);
		}
	}
	if (my.game.answer) {
		my.game.late = true;
		my.byMaster('turnEnd', {
			answer: my.game.answer ? my.game.answer._id : ""
		});
		my.game.turning = false;
	}
	clearTimeout(my.game._rrt);
	my.game._rrt = setTimeout(my.roundReady, 2500);
};
export const submit = function (client, text) {
	var my = this;
	var score, t, i;
	var $ans = my.game.answer;
	var inputText = (typeof text == 'string') ? text.trim() : "";
	var surrender = inputText == "ㅈㅈ" || inputText.toLowerCase() == "gg";
	var now = (new Date()).getTime();
	if (!my.game || my.game.late || !my.game.seq || !my.game.winner || !$ans || !$ans._id) return client.chat(text);
	var turnEntry = my.game.seq[my.game.turn];
	var turnId = (turnEntry && typeof turnEntry == 'object') ? turnEntry.id : turnEntry;
	var play = (my.game.seq ? my.game.seq.some(function (v) {
		return ((v && typeof v == 'object') ? v.id : v) == client.id;
	}) : false) || client.robot;
	var gu = my.game.giveup ? my.game.giveup.includes(client.id) : true;

	if (my.game.winner.indexOf(client.id) == -1
		&& inputText == $ans._id
		&& play && !gu
		&& client.id != turnId
		&& my.game.turning
	) {
		t = now - my.game.roundAt;
		if (my.game.primary == 0) if (my.game.roundTime - t > 10000) { // 가장 먼저 맞힌 시점에서 10초 이내에 맞히면 점수 약간 획득
			clearTimeout(my.game.qTimer);
			my.game.qTimer = setTimeout(my.turnEnd, 10000);
			for (i in my.game.robots) {
				if (my.game.roundTime > my.game.robots[i]._delay) {
					clearTimeout(my.game.robots[i]._timer);
					if (client != my.game.robots[i]) if (Math.random() < ROBOT_CATCH_RATE[my.game.robots[i].level])
						my.game.robots[i]._timer = setTimeout(my.turnRobot, ROBOT_TYPE_COEF[my.game.robots[i].level], my.game.robots[i], text);
				}
			}
		}
		score = my.getScore(inputText, t);
		my.game.primary++;
		my.game.winner.push(client.id);
		var drawerScore = 0;
		if (my.game.winner.length == 1 && DIC[turnId]) {
			drawerScore = Math.floor(score * .75);
			DIC[turnId].game.score += drawerScore;
		}
		client.game.score += score;
		client.publish('turnEnd', {
			target: client.id,
			ok: true,
			value: inputText,
			score: score,
			bonus: 0,
			drawerId: drawerScore > 0 ? turnId : undefined,
			drawerScore: drawerScore > 0 ? drawerScore : undefined
		}, true);
		client.invokeWordPiece(inputText, 0.9);
	} else if (play && !gu && client.id != turnId && surrender) {
		my.game.giveup.push(client.id);
		client.publish('turnEnd', {
			target: client.id,
			giveup: true
		}, true);
	} else {
		if (text && $ans._id && text.indexOf($ans._id) !== -1) {
			client.chat(text.split($ans._id).join(new Array($ans._id.length + 1).join("＊")));
		} else {
			client.chat(text);
		}
	}
	if (play && my.game.turning) if (my.game.primary + my.game.giveup.length >= my.game.seq.length - 1) {
		clearTimeout(my.game.qTimer);
		my.turnEnd();
	}
};
export const getScore = function (text, delay) {
	var my = this;
	var rank = my.game.hum - my.game.primary + 3;
	var tr = 1 - delay / my.game.roundTime;
	var score = 6 * Math.pow(rank, 1.4) * (0.5 + 0.5 * tr);

	return Math.round(score * my.game.themeBonus);
};
function getAnswer(theme, wordlength) {
	var my = this;
	var R = new Lizard.Tail();
	var args: any[] = [['_id', { $nin: my.game.done }]];
	switch (wordlength) {
		case "short":
			args.push(['_id', /^.{1,3}$/]);
			break;
		case "normal":
			args.push(['_id', /^.{3,6}$/]);
			break;
		case "long":
			args.push(['_id', /^.{6,10}$/]);
			break;
		case "random":
			args.push(['_id', /^.{1,10}$/]);
			break;
	}

	args.push(['theme', new RegExp("(,|^)(" + theme + ")(,|$)")]);
	args.push(['type', Const.KOR_GROUP]);
	args.push(['flag', { $lte: 7 }]);
	if (!my.opts.injeong) args.push(['flag', { '$nand': Const.KOR_FLAG.INJEONG }]);
	var table = my.getWordTable('ko');
	table.find.apply(table, args).limit(500).on(function ($res) {
		if (!$res) return R.go(null);
		var pick;
		var len = $res.length;

		if (!len) return R.go(null);
		do {
			pick = Math.floor(Math.random() * len);
			if ($res[pick].type == "INJEONG" || typeof $res[pick].mean === "string")
				return R.go($res[pick]);
			$res.splice(pick, 1);
			len--;
		} while (len > 0);
		R.go(null);
	});
	return R;
}