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

$lib.Speedquiz = $lib.Speedquiz || {};

$lib.Speedquiz.roundReady = function (data: any): void {
	var tv: string = L['sqTheme'] + ": " + L['speedquiz_' + data.topic];

	clearBoard();
	$data._roundTime = $data.room.time * 1000;
	$data._fastTime = 10000;
	$stage.game.display.html(tv);
	$stage.game.items.hide();
	$stage.game.hints.show();
	$(".jjo-turn-time .graph-bar")
		.width("100%")
		.html(tv)
		.css('text-align', "center");
	drawRound(data.round);
	playSound('round_start');
	clearInterval($data._tTime);
};

$lib.Speedquiz.turnStart = function (data: any): void {
	$(".game-user-current").removeClass("game-user-current");
	$(".game-user-bomb").removeClass("game-user-bomb");
	$stage.game.here.css('display', ($data.room.game.seq.indexOf($data.id) >= 0) ? "block" : "none");
	if ($data.room.game.seq.indexOf($data.id) >= 0) {
		if (mobile) $stage.game.hereText.val("").focus();
		else $stage.talk.focus();
	}

	var qVal: string = data.question;
	$stage.game.display.html($data._question = qVal);

	clearInterval($data._tTime);
	$data._tTime = addInterval(turnGoing, TICK);
	playBGM('jaqwi');
};

$lib.Speedquiz.turnGoing = function (): void {
	var $rtb: JQuery = $stage.game.roundBar;
	var bRate: number;
	var tt: string;

	if (!$data.room || !$data.room.gaming) clearInterval($data._tTime);
	$data._roundTime = Math.max(0, $data._roundTime - TICK);

	tt = $data._spectate ? L['stat_spectate'] : ($data._roundTime * 0.001).toFixed(1) + L['SECOND'];
	$rtb
		.width($data._roundTime / $data.room.time * 0.1 + "%")
		.html(tt);

	if (!$rtb.hasClass("round-extreme")) if ($data._roundTime <= $data._fastTime) {
		var bgm = $data.bgm;

		if (bgm && bgm.audio && isFinite(bgm.audio.duration) && bgm.audio.duration > 0) {
			bRate = bgm.audio.currentTime / bgm.audio.duration;
		}
		if (bgm && bgm.audio) {
			if (bgm.audio.paused) stopBGM();
			else playBGM('jaqwiF');
			if (isFinite(bRate!) && $data.bgm && $data.bgm.audio) {
				$data.bgm.audio.currentTime = $data.bgm.audio.duration * bRate!;
			}
		}
		$rtb.addClass("round-extreme");
	}
};

$lib.Speedquiz.turnHint = function (data: any): void {
	playSound('mission');
	pushHint(data.hint);
};

$lib.Speedquiz.turnEnd = function (id: string, data: any): void {
	var $sc: JQuery = $("<div>").addClass("deltaScore").html("+" + data.score);
	var $uc: JQuery = $("#game-user-" + id);

	if (data.noAnswer || data.error) {
		$stage.game.here.hide();
		stopBGM();
		return;
	}
	if (data.giveup) {
		$uc.addClass("game-user-bomb");
	} else if (data.answer) {
		$stage.game.here.hide();
		$stage.game.display.html($("<label>").css('color', "#FFFF44").html(data.answer));
		stopBGM();
		playSound('horr');
	} else {
		if (id == $data.id) $stage.game.here.hide();
		addScore(id, data.score);
		if ($data._roundTime > 10000) $data._roundTime = 10000;
		drawObtainedScore($uc, $sc);
		updateScore(id, getScore(id)).addClass("game-user-current");
		playSound('success');
	}
};
