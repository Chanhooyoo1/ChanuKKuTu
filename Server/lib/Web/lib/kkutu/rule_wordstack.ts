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

var RIEUL_TO_NIEUN: number[] = [4449, 4450, 4457, 4460, 4462, 4467];
var RIEUL_TO_IEUNG: number[] = [4451, 4455, 4456, 4461, 4466, 4469];
var NIEUN_TO_IEUNG: number[] = [4455, 4461, 4466, 4469];

function getDueumChar(char: string): string {
    if (!$data.room || $data.room.opts.dueum) return char;

    var code: number = char.charCodeAt(0);
    if (code < 44032) return char;

    var k: number = code - 0xAC00;
    if (k < 0 || k > 11171) return char;

    var ca: number[] = [Math.floor(k / 28 / 21), Math.floor(k / 28) % 21, k % 28];
    var cb: number[] = [ca[0] + 0x1100, ca[1] + 0x1161, ca[2] + 0x11A7];
    var cc: boolean = false;

    if (cb[0] == 4357) {
        cc = true;
        if (RIEUL_TO_NIEUN.includes(cb[1])) cb[0] = 4354;
        else if (RIEUL_TO_IEUNG.includes(cb[1])) cb[0] = 4363;
        else cc = false;
    } else if (cb[0] == 4354) {
        if (NIEUN_TO_IEUNG.indexOf(cb[1]) != -1) {
            cb[0] = 4363;
            cc = true;
        }
    }

    if (cc) {
        cb[0] -= 0x1100; cb[1] -= 0x1161; cb[2] -= 0x11A7;
        return String.fromCharCode(((cb[0] * 21) + cb[1]) * 28 + cb[2] + 0xAC00);
    }

    return char;
}

function formatPoolDisplay(pool: string[]): string {
    return pool.map(function (char: string) {
        var dueumChar: string = getDueumChar(char);
        if (dueumChar === char) {
            return char;
        } else {
            return char + '(' + dueumChar + ')';
        }
    }).join(' ');
}

function updatePoolBar(): void {
    var $bar: JQuery = $(".jjo-turn-time .graph-bar");
    var poolLength: number = $data._pool ? $data._pool.length : 0;
    var width: number = Math.min(poolLength / 8 * 100, 100);
    var bgColor: string = poolLength > 8 ? "#FF4444" : "#E6E846";

    $bar.width(width + "%")
        .html(poolLength + "/8")
        .css({ 'text-align': "right", 'background-color': bgColor });
}

$lib.Wordstack.roundReady = function (data: any): void {
    var i: number, len: number = $data.room.game.title.length;
    var $l: JQuery;

    clearBoard();
    $data._round = data.round;
    $data._roundTime = $data.room.time * 1000;
    $data._fastTime = 10000;
    $data.chain = 0;

    if (!$data._spectate) {
        $data._pool = data.pool || [];
        $stage.game.display.html(formatPoolDisplay($data._pool));
        updatePoolBar();
    } else {
        $stage.game.display.html(L['spectateWordstack']);
    }

    $stage.game.chain.show().html($data.chain);
    if ($data.room.opts.mission) {
        $stage.game.items.show().css('opacity', 1).html($data.mission = data.mission);
    }
    drawRound(data.round);
    if (!$data._spectate) playSound('round_start');
    clearInterval($data._tTime);
    recordEvent('roundReady', { data: data });
};

$lib.Wordstack.turnStart = function (data: any): void {
    if (!$data._spectate) {
        $stage.game.here.show();
        if (mobile) $stage.game.hereText.val("").focus();
        else $stage.talk.val("").focus();

        if (data.pool && Array.isArray(data.pool)) {
            $data._pool = data.pool;
        }
        if ($data.room.opts.mission && data.mission) {
            $stage.game.items.show().css('opacity', 1).html($data.mission = data.mission);
        }
        var poolDisplay: string = formatPoolDisplay($data._pool);
        $stage.game.display.html($data._char = poolDisplay || "🔤");
        updatePoolBar();
        playBGM('jaqwi');
    } else {
        $stage.game.display.html(L['spectateWordstack']);
    }

    ws.onmessage = _onMessage;
    clearInterval($data._tTime);
    clearTrespasses();
    $data._tTime = addInterval($lib.Wordstack.turnGoing, TICK);
    $data._roundTime = data.roundTime;
    recordEvent('turnStart', {
        data: data
    });
};

$lib.Wordstack.turnGoing = function (): void {
    var $rtb: JQuery = $stage.game.roundBar;
    var bRate: number;
    var tt: string;

    if (!$data.room) clearInterval($data._tTime);
    $data._roundTime = Math.max(0, $data._roundTime - TICK);

    tt = $data._spectate ? L['stat_spectate'] : ($data._roundTime * 0.001).toFixed(1) + L['SECOND'];
    $rtb
        .width($data._roundTime / $data.room.time * 0.1 + "%")
        .html(tt);

    if (!$data._spectate && !$rtb.hasClass("round-extreme")) {
        if ($data._roundTime <= $data._fastTime) {
            var bgm = $data.bgm;

            if (bgm && bgm.audio && isFinite(bgm.audio.duration) && bgm.audio.duration > 0) {
                bRate = bgm.audio.currentTime / bgm.audio.duration;
            }
            if (bgm && bgm.audio) {
                if (bgm.audio.paused) stopBGM();
                else playBGM('jaqwiF');
                if (isFinite(bRate!) && $data.bgm && $data.bgm.audio) $data.bgm.audio.currentTime = $data.bgm.audio.duration * bRate!;
            } else if (bgm) {
                playBGM('jaqwiF');
            }
            $rtb.addClass("round-extreme");
        }
    }
};

$lib.Wordstack.turnEnd = function (id: string, data: any): void {
    var $sc: JQuery = $("<div>")
        .addClass("deltaScore")
        .html((data.score > 0) ? ("+" + (data.score - data.bonus)) : data.score);
    var $uc: JQuery = $("#game-user-" + id);

    if (data.ok) {
        if ($data._spectate) {
            $stage.game.display.html(L['spectateWordstack']);
            pushHistory(data.value, data.mean, data.theme, data.wc);
        } else if ($data.id == id) {
            checkFailCombo();
            clearTimeout($data._fail);
            $data.chain++;
            $stage.game.chain.html($data.chain);
            playSound('mission');
            pushHistory(data.value, data.mean, data.theme, data.wc);

            if ($data.room.opts.mission && data.mission) {
                $stage.game.items.html($data.mission = data.mission);
            }

            if (data.pools && data.pools[$data.id]) {
                $data._pool = data.pools[$data.id];
                var poolDisplay: string = formatPoolDisplay($data._pool);
                $stage.game.display.html(poolDisplay);
                $data._char = poolDisplay;
                updatePoolBar();
            }
        } else {
            pushHistory(data.value, data.mean, data.theme, data.wc);

            if (data.pools && data.pools[$data.id]) {
                $data._pool = data.pools[$data.id];
                var poolDisplay: string = formatPoolDisplay($data._pool);
                $stage.game.display.html(poolDisplay);
                $data._char = poolDisplay;
                updatePoolBar();
            }
        }

        addScore(id, data.score);
    } else {
        clearInterval($data._tTime);
        $stage.game.here.hide();
        if (!$data._spectate) {
            stopBGM();
            playSound('horr');
        }
        if ($data._round < $data.room.round) restGoing(10);
    }

    if (data.bonus) {
        mobile ? $sc.html("+" + (data.score - data.bonus) + "+" + data.bonus) : addTimeout(function () {
            var $bc: JQuery = $("<div>")
                .addClass("deltaScore bonus")
                .html("+" + data.bonus);

            drawObtainedScore($uc, $bc);
        }, 500);
    }
    drawObtainedScore($uc, $sc);
    updateScore(id, getScore(id));
};
