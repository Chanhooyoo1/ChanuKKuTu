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

var ROBOT_CATCH_RATE = Const.ROBOT_CATCH_RATE;
var ROBOT_TYPE_COEF = Const.ROBOT_QUIZ_TYPE_COEF;

export const init = function (_DB, _DIC) {
	DB = _DB;
	DIC = _DIC;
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

	clearTimeout(my.game.qTimer);
	clearTimeout(my.game.hintTimer);
	clearTimeout(my.game.hintTimer2);
	my.game.themeBonus = 0.3 * Math.log(0.6 * ijl + 1);
	my.game.winner = [];
	my.game.giveup = [];
	my.game.round++;
	my.game.roundTime = my.time * 1000;
	if (my.game.round <= my.round) {
		pickAnswer.call(my, ijl).then(function ($ans) {
			if (!my.game.done) return;

			if (!$ans) {
				// 이번 라운드에 고른 주제(들)에 사전 단어가 하나도 없어서 계속 실패한 경우.
				// 예전에는 여기서 $ans가 null이어도 my.game.answer = {} 로 그냥 넘어갔는데,
				// 그러면 turnStart()가 answer._id를 읽다가 죽어버려서 다음 라운드로 넘어가지
				// 않고(또는 첫 라운드부터) 게임이 그대로 멈춰버렸다. 이제는 라운드를 정상적으로
				// 건너뛰고 곧바로 다음 라운드를 준비한다.
				my.game.answer = null;
				my.byMaster('turnEnd', { answer: "", noAnswer: true }, true);
				my.game._rrt = setTimeout(my.roundReady, 2500);
				return;
			}

			// $ans가 있는 정상 경로
			my.game.late = false;
			my.game.answer = $ans;
			my.game.done.push($ans._id);
			$ans.mean = $ans._id;
			my.game.hint = getHint($ans);
			my.byMaster('roundReady', {
				round: my.game.round,
				theme: my.game.theme
			}, true);
			my.game.turnTimer = setTimeout(my.turnStart, 2400);
		});
	} else {
		my.roundEnd();
	}
};
export const turnStart = function () {
	var my = this;
	var i;

	if (!my.game.answer || !my.game.answer._id) return;

	my.game.shuffled = shuffleWord(my.game.answer._id);
	my.game.roundAt = (new Date()).getTime();
	my.game.meaned = 0;
	my.game.primary = 0;
	my.game.qTimer = setTimeout(my.turnEnd, my.game.roundTime);
	if (!my.opts.nohint) {
		my.game.hintTimer = setTimeout(function () { turnHint.call(my); }, my.game.roundTime * 0.333);
		my.game.hintTimer2 = setTimeout(function () { turnHint.call(my); }, my.game.roundTime * 0.667);
	}
	my.byMaster('turnStart', {
		char: my.game.shuffled,
		roundTime: my.game.roundTime
	}, true);

	for (i in my.game.robots) {
		my.readyRobot(my.game.robots[i]);
	}
};
function turnHint() {
	var my = this;

	my.byMaster('turnHint', {
		hint: my.game.hint[my.game.meaned++]
	}, true);
}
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
	}
	clearTimeout(my.game._rrt);
	my.game._rrt = setTimeout(my.roundReady, 2500);
};
export const submit = function (client, text) {
	var my = this;
	var score, t, i;
	var $ans = my.game.answer;
	var now = (new Date()).getTime();
	var play = (my.game.seq ? my.game.seq.includes(client.id) : false) || client.robot;
	var gu = my.game.giveup ? my.game.giveup.includes(client.id) : true;

	if (!my.game || my.game.late || !my.game.winner || !$ans || !$ans._id) return client.chat(text);
	if (my.game.winner.indexOf(client.id) == -1
		&& text == $ans._id
		&& play && !gu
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
		clearTimeout(my.game.hintTimer);
		clearTimeout(my.game.hintTimer2);
		score = my.getScore(text, t);
		my.game.primary++;
		my.game.winner.push(client.id);
		client.game.score += score;
		client.publish('turnEnd', {
			target: client.id,
			ok: true,
			value: text,
			score: score,
			bonus: 0
		}, true);
		client.invokeWordPiece(text, 0.9);
		if (!my.opts.nohint) {
			while (my.game.meaned < my.game.hint.length) {
				turnHint.call(my);
			}
		}
	} else if (play && !gu && (text == "gg" || text == "ㅈㅈ")) {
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
	if (play) if (my.game.primary + my.game.giveup.length >= my.game.seq.length) {
		clearTimeout(my.game.hintTimer);
		clearTimeout(my.game.hintTimer2);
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
export const readyRobot = function (robot) {
	var my = this;
	var level = robot.level;
	var delay, text;
	var i;

	if (!my.game.answer) return;
	clearTimeout(robot._timer);
	robot._delay = 99999999;
	for (i = 0; i < 2; i++) {
		if (Math.random() < ROBOT_CATCH_RATE[level]) {
			text = my.game.answer._id;
			delay = my.game.roundTime / 3 * i + text.length * ROBOT_TYPE_COEF[level];
			robot._timer = setTimeout(my.turnRobot, delay, robot, text);
			robot._delay = delay;
			break;
		} else continue;
	}
};
function shuffleWord(word) {
	if (!word || word.length <= 1) return word;
	var shuffled;
	var attempts = 0;
	do {
		var letters = word.split('');
		for (var i = letters.length - 1; i > 0; i--) {
			var j = Math.floor(Math.random() * (i + 1));
			var temp = letters[i];
			letters[i] = letters[j];
			letters[j] = temp;
		}
		shuffled = letters.join('');
		attempts++;
	} while (shuffled === word && attempts < 10);
	return shuffled;
}
function revealRandomly(word, revealRatio) {
	var len = word.length;
	var revealCount = Math.max(1, Math.floor(len * revealRatio));
	var indices = [];
	var result = '';

	for (var i = 0; i < len; i++) {
		indices.push(i);
	}

	for (var i = indices.length - 1; i > 0; i--) {
		var j = Math.floor(Math.random() * (i + 1));
		var temp = indices[i];
		indices[i] = indices[j];
		indices[j] = temp;
	}

	var toReveal = indices.slice(0, revealCount);
	var revealSet = {};
	for (var i = 0; i < toReveal.length; i++) {
		revealSet[toReveal[i]] = true;
	}

	for (var i = 0; i < len; i++) {
		result += revealSet[i] ? word.charAt(i) : '○';
	}
	return result;
}
function getHint($ans) {
	var R = [];
	var word = $ans._id;
	var h1, h2;

	h1 = revealRandomly(word, 0.25);
	R.push(h1);

	h2 = revealRandomly(word, 0.5);
	R.push(h2);

	return R;
}
function getAnswer(theme, nomean) {
	var my = this;
	var R = new Lizard.Tail();
	var args: any[] = [['_id', { $nin: my.game.done }]];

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
			if ($res[pick]._id.length >= 4 && (my.opts.unlimited || $res[pick]._id.length <= 15))
				if ($res[pick].type == "INJEONG" || typeof $res[pick].mean === "string") {
					return R.go($res[pick]);
				}
			$res.splice(pick, 1);
			len--;
		} while (len > 0);
		R.go(null);
	});
	return R;
}
// 라운드마다 my.opts.injpick 중 하나를 무작위로 골라 getAnswer()를 시도한다.
// 그 주제에 조건(길이 4자 이상 등)을 만족하는 단어가 사전에 하나도 없으면 getAnswer가
// null을 돌려주는데, 예전에는 그 즉시 포기해서 answer가 비어버렸다(→ turnStart에서
// answer._id를 읽다가 죽어서 게임이 멈추는 원인). 이제는 고를 수 있는 다른 주제로
// 최대 10번(또는 고른 주제 개수만큼)까지 다시 시도해서, 사전이 얇은 주제 하나 때문에
// 게임 전체가 멎지 않도록 한다.
function pickAnswer(ijl) {
	var my = this;
	var R = new Lizard.Tail();
	var tried = [];
	var maxAttempts = Math.min(ijl, 10);

	function tryNext() {
		var pool = my.opts.injpick.filter(function (t) { return tried.indexOf(t) === -1; });
		if (!pool.length || tried.length >= maxAttempts) return R.go(null);

		var theme = pool[Math.floor(Math.random() * pool.length)];
		tried.push(theme);
		my.game.theme = theme;
		getAnswer.call(my, theme).then(function ($ans) {
			if ($ans) return R.go($ans);
			tryNext();
		});
	}
	tryNext();
	return R;
}