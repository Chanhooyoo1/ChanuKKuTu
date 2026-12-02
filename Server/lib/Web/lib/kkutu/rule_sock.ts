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

$lib.Sock.roundReady = function (data: any, spec?: boolean): void {
	var turn: number = data.seq ? data.seq.indexOf($data.id) : -1;

	clearBoard();
	$data._relay = true;
	$(".jjoriping,.rounds,.game-body").addClass("cw");
	$data._va = [];
	$data._lang = RULE[MODE[$data.room.mode]].lang;
	$data._board = data.board;
	$data._answers = data.answers || null;

	$data._maps = [];
	$data._roundTime = $data.room.time * 1000;
	$data._fastTime = 10000;
	$stage.game.items.hide();
	$stage.game.bb.show();
	$lib.Sock.drawDisplay();
	drawRound(data.round);
	if (!spec) playSound('round_start');
	clearInterval($data._tTime);
};

$lib.Sock.turnEnd = function (id: string, data: any): void {
	var $sc: JQuery = $("<div>").addClass("deltaScore").html("+" + data.score);
	var $uc: JQuery = $("#game-user-" + id);
	var key: string;
	var i: number, j: number, l: number;

	if (data.score) {
		key = data.value;
		l = key.length;
		$data._maps.push(key);
		for (i = 0; i < l; i++) {
			$data._board = $data._board.replace(key.charAt(i), "　");
		}
		if (id == $data.id) {
			playSound('success');
		} else {
			playSound('mission');
		}
		$lib.Sock.drawDisplay();
		addScore(id, data.score);
		updateScore(id, getScore(id));
		drawObtainedScore($uc, $sc);
	} else {
		stopBGM();
		$data._relay = false;
		playSound('horr');
	}
};

$lib.Sock.drawMaps = function (): void {
	var i: number;

	$stage.game.bb.empty();

	if ($data._answers) {
		$data._answers.forEach(function (item: string) {
			var isFound: boolean = $data._maps.includes(item);
			$stage.game.bb.append($word(item, isFound));
		});
	}
	else {
		$data._maps.sort(function (a: string, b: string) { return b.length - a.length; }).forEach(function (item: string) {
			$stage.game.bb.append($word(item, true));
		});
	}
	function $word(text: string, isFound: boolean): JQuery {
		var $R: JQuery = $("<div>").addClass("bb-word");
		var i: number, len: number = text.length;
		var $c: JQuery;
		var charToShow: string;

		for (i = 0; i < len; i++) {
			charToShow = text.charAt(i);
			$c = $("<div>").addClass("bb-char");
			if ($data._answers && !isFound && i > 0) {
				charToShow = "？";
				$c.css('color', 'rgba(255, 255, 255, 0.4)');
			}

			$c.html(charToShow);
			$R.append($c);
		}
		return $R;
	}
};

$lib.Sock.drawDisplay = function (): void {
	var $a: JQuery = $("<div>").css('height', "100%"), $c: JQuery;
	var va: string[] = $data._board.split("");
	var size: string = ($data._lang == "ko") ? "12.5%" : "10%";

	va.forEach(function (item: string, index: number) {
		$a.append($c = $("<div>").addClass("sock-char sock-" + item).css({ width: size, height: size }).html(item));
		if ($data._va[index] && $data._va[index] != item) {
			$c.html($data._va[index]).addClass("sock-picked").animate({ 'opacity': 0 }, 500);
		}
	});
	$data._va = va;
	$stage.game.display.empty().append($a);
	$lib.Sock.drawMaps();
};

$lib.Sock.turnStart = function (data: any, spec?: boolean): void {
	var i: any, j: any;

	clearInterval($data._tTime);
	$data._tTime = addInterval(turnGoing, TICK);
	playBGM('jaqwi');
};

$lib.Sock.turnGoing = $lib.Jaqwi.turnGoing;

$lib.Sock.turnHint = function (data: any): void {
	playSound('fail');
};
