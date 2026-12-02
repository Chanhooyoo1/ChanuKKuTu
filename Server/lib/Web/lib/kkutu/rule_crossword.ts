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

$lib.Crossword.roundReady = function (data: any, spec?: boolean): void {
	var turn: number = data.seq ? data.seq.indexOf($data.id) : -1;

	clearBoard();
	$(".jjoriping,.rounds,.game-body").addClass("cw");
	$data._roundTime = $data.room.time * 1000;
	$data._fastTime = 30000;
	$data.selectedRound = (turn == -1) ? 1 : (turn % $data.room.round + 1);
	$stage.game.items.hide();
	$stage.game.cwcmd.show().css('opacity', 0);
	drawRound($data.selectedRound);
	if (!spec) playSound('round_start');
	clearInterval($data._tTime);
};

$lib.Crossword.turnEnd = function (id: string, data: any): void {
	var $sc: JQuery = $("<div>").addClass("deltaScore").html("+" + data.score);
	var $uc: JQuery = $("#game-user-" + id);
	var $cr: JQuery;
	var key: string;

	if (data.score) {
		key = data.pos.join(',');
		if (id == $data.id) {
			$stage.game.cwcmd.css('opacity', 0);
			playSound('success');
		} else {
			if ($data._sel) if (data.pos.join(',') == $data._sel.join(',')) $stage.game.cwcmd.css('opacity', 0);
			playSound('mission');
		}
		$data._bdb[key][4] = data.value;
		$data._bdb[key][5] = id;
		if (data.pos[0] == $data.selectedRound - 1) $lib.Crossword.drawDisplay();
		else {
			$cr = $($stage.game.round.children("label").get(data.pos[0])).addClass("round-effect");
			addTimeout(function () { $cr.removeClass("round-effect"); }, 800);
		}
		addScore(id, data.score);
		updateScore(id, getScore(id));
		drawObtainedScore($uc, $sc);
	} else {
		stopBGM();
		$stage.game.round.empty();
		playSound('horr');
	}
};

$lib.Crossword.drawDisplay = function (): void {
	var CELL: number = 100 / 8;
	var board: any = $data._boards[$data.selectedRound - 1];
	var $pane: JQuery = $stage.game.display.empty();
	var $bar: JQuery;
	var i: string, j: number, x: number, y: number, vert: boolean, len: number, word: string, key: string;
	var $w: Record<string, string> = {};

	for (i in board) {
		x = Number(board[i][0]);
		y = Number(board[i][1]);
		vert = board[i][2] == "1";
		len = Number(board[i][3]);
		word = board[i][4];
		$pane.append($bar = $("<div>").addClass("cw-bar")
			.attr('id', "cw-" + x + "-" + y + "-" + board[i][2])
			.css({
				top: y * CELL + "%", left: x * CELL + "%",
				width: (vert ? 1 : len) * CELL + "%",
				height: (vert ? len : 1) * CELL + "%"
			})
		);
		if (word) $bar.addClass("cw-open");
		if (board[i][5] == $data.id) $bar.addClass("cw-my-open");
		else $bar.on('click', $lib.Crossword.onBar).on('mouseleave', $lib.Crossword.onSwap);
		for (j = 0; j < len; j++) {
			key = x + "-" + y;

			if (word) $w[key] = word.charAt(j);
			$bar.append($("<div>").addClass("cw-cell")
				.attr('id', "cwc-" + key)
				.html($w[key] || "")
			);
			if (vert) y++; else x++;
		}
	}
};

$lib.Crossword.onSwap = function (e: any): void {
	$stage.game.display.prepend($(e.currentTarget));
};

$lib.Crossword.onRound = function (e: any): void {
	var round: number = $(e.currentTarget).html().charCodeAt(0) - 9311;

	drawRound($data.selectedRound = round);
	$(".rounds label").on('click', $lib.Crossword.onRound);
	$lib.Crossword.drawDisplay();
};

$lib.Crossword.onBar = function (e: any): void {
	var $bar: JQuery = $(e.currentTarget);
	var pos: string[] = ($bar.attr('id') || '').slice(3).split('-');
	var data: any = $data._means[$data.selectedRound - 1][pos.join(',')];
	var vert: boolean = data.dir == "1";

	$stage.game.cwcmd.css('opacity', 1);
	$data._sel = [$data.selectedRound - 1, pos[0], pos[1], pos[2]];
	$(".cw-q-head").html(L[vert ? 'cwVert' : 'cwHorz'] + data.len + L['cwL']);
	$("#cw-q-input").val("").focus();
	$(".cw-q-body").html(processWord("★", data.mean, data.theme, (data.type || "").split(',')));
};

$lib.Crossword.turnStart = function (data: any, spec?: boolean): void {
	var i: string, j: string;

	$data._bdb = {};
	$data._boards = data.boards;
	$data._means = data.means;
	for (i in data.boards) {
		for (j in data.boards[i]) {
			$data._bdb[[i, data.boards[i][j][0], data.boards[i][j][1], data.boards[i][j][2]].join(',')] = data.boards[i][j];
		}
	}
	$(".rounds label").on('click', $lib.Crossword.onRound);
	$lib.Crossword.drawDisplay();
	clearInterval($data._tTime);
	$data._tTime = addInterval(turnGoing, TICK);
	playBGM('jaqwi');
};

$lib.Crossword.turnGoing = $lib.Jaqwi.turnGoing;

$lib.Crossword.turnHint = function (data: any): void {
	playSound('fail');
};
