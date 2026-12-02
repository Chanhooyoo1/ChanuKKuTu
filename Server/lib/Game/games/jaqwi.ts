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
var ROBOT_CATCH_RATE = Const.ROBOT_CATCH_RATE;
var ROBOT_TYPE_COEF = Const.ROBOT_QUIZ_TYPE_COEF;

export function createQuizRule(maskFn: (word: string, lucky?: number) => string, fallbackHintMask: boolean) {
	var DB: any;
	var DIC: any;

	function turnHint(this: any) {
		var my = this;
		my.byMaster('turnHint', {
			hint: my.game.hint[my.game.meaned++]
		}, true);
	}

	function getHint($ans: any) {
		var R = [];
		var h1;
		var h2;
		var attempts = 0;
		if (!fallbackHintMask || ($ans.mean && $ans.mean.replace(/＂\d+＂|［\d+］|（\d+）/g, "").length)) {
			h1 = $ans.mean.replace(new RegExp($ans._id, "g"), "★");
		} else {
			h1 = maskFn($ans._id, Math.ceil($ans._id.length / 3));
		}

		R.push(h1);
		do {
			h2 = maskFn($ans._id, Math.ceil($ans._id.length / 2));
			attempts++;
		} while (h1 == h2 && attempts < 10);
		R.push(h2);

		return R;
	}

	function getAnswer(this: any, theme: string, _nomean?: any) {
		var my = this;
		var R = new Lizard.Tail();
		var args: any[] = [['_id', { $nin: my.game.done }]];

		args.push(['theme', new RegExp("(,|^)(" + theme + ")(,|$)")]);
		args.push(['type', Const.KOR_GROUP]);
		args.push(['flag', { $lte: 7 }]);
		if (!my.opts.injeong) args.push(['flag', { '$nand': Const.KOR_FLAG.INJEONG }]);
		var table = my.getWordTable('ko');
		table.find.apply(table, args).limit(500).on(function ($res: any) {
			if (!$res) return R.go(null);
			var pick;
			var len = $res.length;

			if (!len) return R.go(null);
			do {
				pick = Math.floor(Math.random() * len);
				if ($res[pick]._id.length >= 2 && (my.opts.unlimited || $res[pick]._id.length <= 15))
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

	function pickAnswer(this: any, ijl: number) {
		var my = this;
		var R = new Lizard.Tail();
		var tried: string[] = [];
		var maxAttempts = Math.min(ijl, 10);

		function tryNext() {
			var pool = my.opts.injpick.filter(function (t: string) { return tried.indexOf(t) === -1; });
			if (!pool.length || tried.length >= maxAttempts) return R.go(null);

			var theme = pool[Math.floor(Math.random() * pool.length)];
			tried.push(theme);
			my.game.theme = theme;
			getAnswer.call(my, theme).then(function ($ans: any) {
				if ($ans) return R.go($ans);
				tryNext();
			});
		}
		tryNext();
		return R;
	}

	return {
		init: function (_DB: any, _DIC: any) {
			DB = _DB;
			DIC = _DIC;
		},
		getTitle: function (this: any) {
			var R = new Lizard.Tail();
			var my = this;

			my.game.done = [];
			setTimeout(function () {
				R.go("①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳");
			}, 500);
			return R;
		},
		roundReady: function (this: any) {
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
				pickAnswer.call(my, ijl).then(function ($ans: any) {
					if (!my.game.done) return;

					if (!$ans || !$ans._id) {
						my.game.answer = null;
						my.byMaster('turnEnd', { answer: "", noAnswer: true }, true);
						my.game._rrt = setTimeout(my.roundReady, 2500);
						return;
					}
					my.game.late = false;
					my.game.answer = $ans;
					my.game.done.push($ans._id);
					$ans.mean = ($ans.mean && $ans.mean.length > 20) ? $ans.mean : maskFn($ans._id, Math.round($ans._id.length / 2));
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
		},
		turnStart: function (this: any) {
			var my = this;
			var i;

			if (!my.game.answer || !my.game.answer._id) return;

			my.game.conso = maskFn(my.game.answer._id, 1);
			my.game.roundAt = (new Date()).getTime();
			my.game.meaned = 0;
			my.game.primary = 0;
			my.game.qTimer = setTimeout(my.turnEnd, my.game.roundTime);
			if (!my.opts.nohint) {
				my.game.hintTimer = setTimeout(function () { turnHint.call(my); }, my.game.roundTime * 0.333);
				my.game.hintTimer2 = setTimeout(function () { turnHint.call(my); }, my.game.roundTime * 0.667);
			}
			my.byMaster('turnStart', {
				char: my.game.conso,
				roundTime: my.game.roundTime
			}, true);

			for (i in my.game.robots) {
				my.readyRobot(my.game.robots[i]);
			}
		},
		turnEnd: function (this: any) {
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
		},
		submit: function (this: any, client: any, text: any) {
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
				if (my.game.primary == 0) if (my.game.roundTime - t > 10000) {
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
		},
		getScore: function (this: any, _text: any, delay: any) {
			var my = this;
			var rank = my.game.hum - my.game.primary + 3;
			var tr = 1 - delay / my.game.roundTime;
			var score = 6 * Math.pow(rank, 1.4) * (0.5 + 0.5 * tr);

			return Math.round(score * my.game.themeBonus);
		},
		readyRobot: function (this: any, robot: any) {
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
				}
			}
		}
	};
}

const jaqwiRule = createQuizRule(Const.getConsonants, true);
export const init = jaqwiRule.init;
export const getTitle = jaqwiRule.getTitle;
export const roundReady = jaqwiRule.roundReady;
export const turnStart = jaqwiRule.turnStart;
export const turnEnd = jaqwiRule.turnEnd;
export const submit = jaqwiRule.submit;
export const getScore = jaqwiRule.getScore;
export const readyRobot = jaqwiRule.readyRobot;