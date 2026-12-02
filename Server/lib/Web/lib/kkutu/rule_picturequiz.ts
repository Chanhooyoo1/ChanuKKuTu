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

var PQ_MOVE_INTERVAL: number = 16;
var PQ_MOVE_DISTANCE: number = 0.5;

function canSendMove(pos: { X: number; Y: number }): boolean {
    var my: any = $data.pq;
    var now: number = Date.now();

    if (!my.drawing) return false;
    if (my.lastMoveAt && now - my.lastMoveAt < PQ_MOVE_INTERVAL) return false;
    if (my.lastMovePos) {
        var dx: number = Math.abs(pos.X - my.lastMovePos.X);
        var dy: number = Math.abs(pos.Y - my.lastMovePos.Y);
        if (dx + dy < PQ_MOVE_DISTANCE) return false;
    }
    my.lastMoveAt = now;
    my.lastMovePos = pos;
    return true;
}

function getMousePos(evt: any): { X: number; Y: number } {
    var rect: DOMRect = ($data.pq && $data.pq.rect) ? $data.pq.rect : ($data.pq.rect = $data.pq.canvas.getBoundingClientRect());
    var point: any = evt;

    if (evt.touches && evt.touches.length) point = evt.touches[0];
    else if (evt.changedTouches && evt.changedTouches.length) point = evt.changedTouches[0];

    return {
        X: point.clientX - rect.left,
        Y: point.clientY - rect.top
    };
}

function listener(event: any): void {
    if ($data.pq && $data.pq.myturn) {
        switch (event.type) {
            case "mousedown":
            case "touchstart":
                event.preventDefault();
                if ($data.pq.canvas) $data.pq.rect = $data.pq.canvas.getBoundingClientRect();
                var downPos = getMousePos(event);
                $data.pq.drawing = true;
                $data.pq.lastMoveAt = 0;
                $data.pq.lastMovePos = null;
                $lib.PictureQuiz.initDraw(downPos);
                send('pictureQuiz', {
                    eventtype: "mousedown",
                    pos: downPos
                });
                break;
            case "mousemove":
            case "touchmove":
                if (event.type === "mousemove" && !event.buttons) break;
                if (event.type === "touchmove") event.preventDefault();
                var pos = getMousePos(event);
                $lib.PictureQuiz.draw(pos);
                if (!canSendMove(pos)) break;
                send('pictureQuiz', {
                    eventtype: "mousemove",
                    pos: pos
                });
                break;
            case "mouseup":
            case "touchend":
            case "touchcancel":
            case "mouseleave":
                if (!$data.pq.drawing) break;
                $data.pq.drawing = false;
                $lib.PictureQuiz.finishDraw();
                send('pictureQuiz', {
                    eventtype: "mouseup"
                });
                break;
        }
    }
}

$lib.PictureQuiz.initDraw = function (pos: { X: number; Y: number }): void {
    var my: any = $data.pq;
    my.ctx.beginPath();
    my.pos.drawable = true;
    my.pos.X = pos.X;
    my.pos.Y = pos.Y;
    my.ctx.moveTo(my.pos.X, my.pos.Y);
    my.ctx.lineJoin = 'round';
    my.ctx.lineCap = 'round';
    my.ctx.lineTo(my.pos.X + 0.01, my.pos.Y + 0.01);
    my.ctx.stroke();
    my.ctx.beginPath();
    my.ctx.moveTo(my.pos.X, my.pos.Y);
};

$lib.PictureQuiz.draw = function (pos: { X: number; Y: number }): void {
    var my: any = $data.pq;
    if (my.pos.drawable) {
        var startX: number = my.pos.X;
        var startY: number = my.pos.Y;
        var dx: number = pos.X - startX;
        var dy: number = pos.Y - startY;
        var distance: number = Math.sqrt(dx * dx + dy * dy);
        var steps: number = Math.max(1, Math.min(18, Math.ceil(distance / 1.2)));
        var i: number, t: number, ix: number, iy: number, midX: number, midY: number;

        for (i = 1; i <= steps; i++) {
            t = i / steps;
            ix = startX + dx * t;
            iy = startY + dy * t;
            midX = (my.pos.X + ix) / 2;
            midY = (my.pos.Y + iy) / 2;

            my.ctx.quadraticCurveTo(my.pos.X, my.pos.Y, midX, midY);
            my.pos.X = ix;
            my.pos.Y = iy;
        }
        my.ctx.stroke();
    }
};

$lib.PictureQuiz.finishDraw = function (): void {
    var my: any = $data.pq;
    if (my.pos.drawable) {
        my.ctx.lineTo(my.pos.X, my.pos.Y);
        my.ctx.stroke();
    }
    my.pos.drawable = false;
    my.pos.X = -1;
    my.pos.Y = -1;
};

$lib.PictureQuiz.clearAll = function (): void {
    var my: any = $data.pq;
    if (!my || !my.ctx || !my.canvas) return;
    my.ctx.fillStyle = "#fff";
    my.ctx.fillRect(0, 0, my.canvas.width, my.canvas.height);
};

$lib.PictureQuiz.setColor = function (c: string): void {
    var my: any = $data.pq;
    var color: string = $(".pqColor[color=" + c + "]").css("background-color") || "#000000";
    my.ctx.strokeStyle = color;
};

$lib.PictureQuiz.setWidth = function (c: number): void {
    var my: any = $data.pq;
    my.ctx.lineWidth = c * 3;
};

$lib.PictureQuiz.roundReady = function (data: any): void {
    var tv: string = L['jqTheme'] + ": " + L['theme_' + data.theme];
    var turnPlayer: any = $data.room.game.seq[data.turn];
    var turnPlayerId: string = (turnPlayer && typeof turnPlayer === 'object') ? turnPlayer.id : turnPlayer;
    var myturn: boolean = $data.id == turnPlayerId;

    clearBoard();
    $(".jjoriping,.rounds,.game-body").addClass("pq");
    $data._roundTime = $data.room.time * 1000;
    $data._fastTime = 10000;
    $stage.game.display.html($("<div id='PQBar'>" + tv + "</div>"));
    $stage.game.display.append($("<canvas id='PQCanvas' width='298' height='250'></canvas>"));
    $stage.game.items.hide();
    $stage.game.hints.hide();
    drawRound(data.round);
    playSound('round_start');
    clearInterval($data._tTime);
    $(".pqcmd").show().css('opacity', 1).css('visibility', 'hidden');

    $(".pqColor").removeClass("pqSelected");
    $(".pqWidth").removeClass("pqSelected");
    $(".pqColor[color=black]").addClass("pqSelected");
    $(".pqWidth[width=1]").addClass("pqSelected");
    $(".game-user-pqturn").remove();
    $("#game-user-" + turnPlayerId).append('<div class="game-user-pqturn">술래</div>');
    if ($data.box && $data.box.hasOwnProperty("pkg_specialpalette")) {
        $(".pqNoSpecialColorList").hide();
        $(".pqSpecialColorList").show();
    } else {
        $(".pqNoSpecialColorList").show();
        $(".pqSpecialColorList").hide();
    }
    if (myturn) {
        $(".pqcmd").css('visibility', 'visible');
        $(".pqColor").off("click");
        $(".pqWidth").off("click");
        $(".pqColor").click(function (this: any) {
            $(".pqColor").removeClass("pqSelected");
            $(this).addClass("pqSelected");
            $lib.PictureQuiz.setColor($(this).attr("color"));
            send('pictureQuiz', {
                eventtype: "setColor",
                color: $(this).attr("color")
            });
        });
        $(".pqWidth").click(function (this: any) {
            $(".pqWidth").removeClass("pqSelected");
            $(this).addClass("pqSelected");
            $lib.PictureQuiz.setWidth(Number($(this).attr("width")));
            send('pictureQuiz', {
                eventtype: "setWidth",
                width: $(this).attr("width")
            });
        });
    } else {
        $(".pqcmd").css('visibility', 'hidden');
        $(".pqColor").off("click");
        $(".pqWidth").off("click");
    }
    $("#pq_clear").off("click");
    $("#pq_clear").click(function () {
        if (myturn) {
            $lib.PictureQuiz.clearAll();
            send('pictureQuiz', {
                eventtype: "clearall"
            });
        }
    });
    $data.pq = {};
    $data.pq.myturn = myturn;
    $data.pq.drawing = false;
    $data.pq.lastMoveAt = 0;
    $data.pq.lastMovePos = null;
    var canvas: any = document.getElementById("PQCanvas");
    var ctx: any = canvas ? canvas.getContext("2d") : null;
    $data.pq.canvas = canvas;
    $data.pq.ctx = ctx;
    if (ctx) {
        $data.pq.ctx.imageSmoothingEnabled = true;
        $data.pq.ctx.lineWidth = 3;
    }
    $lib.PictureQuiz.clearAll();
    $data.pq.pos = {
        drawable: false,
        X: -1,
        Y: -1
    };
    if (canvas) {
        canvas.addEventListener('mousedown', listener);
        canvas.addEventListener('mousemove', listener);
        canvas.addEventListener('mouseup', listener);
        canvas.addEventListener('mouseleave', listener);
        canvas.addEventListener('touchstart', listener);
        canvas.addEventListener('touchmove', listener);
        canvas.addEventListener('touchend', listener);
        canvas.addEventListener('touchcancel', listener);
    }
    document.removeEventListener('mouseup', listener);
    document.removeEventListener('touchend', listener);
    document.removeEventListener('touchcancel', listener);
    document.addEventListener('mouseup', listener);
    document.addEventListener('touchend', listener);
    document.addEventListener('touchcancel', listener);
};

$lib.PictureQuiz.drawCanvas = function (data: any): void {
    switch (data.eventtype) {
        case "mousedown":
            $lib.PictureQuiz.initDraw(data.pos);
            break;
        case "mousemove":
            $lib.PictureQuiz.draw(data.pos);
            break;
        case "mouseup":
            $lib.PictureQuiz.finishDraw();
            break;
        case "clearall":
            $lib.PictureQuiz.clearAll();
            break;
        case "setColor":
            $lib.PictureQuiz.setColor(data.color);
            break;
        case "setWidth":
            $lib.PictureQuiz.setWidth(data.width);
            break;
    }
};

$lib.PictureQuiz.turnStart = function (data: any): void {
    var payload: any = data;
    var turnOwnerId: any = data && data.ID !== undefined ? data.ID : null;
    var isDrawer: boolean = turnOwnerId !== null && turnOwnerId == $data.id;
    var canPlay: boolean = $data.room && $data.room.game && $data.room.game.seq && $data.room.game.seq.some(function (v: any) {
        var id = (v && typeof v === 'object') ? v.id : v;
        return id == $data.id;
    });

    if (data && data.ID !== undefined) {
        payload = (data.ID == $data.id) ? data.ME : data.OTHER;
    }

    $(".game-user-current").removeClass("game-user-current");
    $(".game-user-bomb").removeClass("game-user-bomb");
    $data._char = payload ? payload.char : "";

    if (canPlay) {
        $stage.game.here.hide();
        $stage.talk.focus();
        $data._relay = true;
    } else {
        $stage.game.here.hide();
        $data._relay = false;
    }

    $("#PQBar").append("<br>" + $data._char);
    clearInterval($data._tTime);
    $data._tTime = addInterval(turnGoing, TICK);
    playBGM('jaqwi');
};

$lib.PictureQuiz.turnGoing = function (): void {
    var $rtb: JQuery = $stage.game.roundBar;
    var bRate: number;
    var tt: string;

    if (!$data.room) clearInterval($data._tTime);
    $data._roundTime = Math.max(0, $data._roundTime - TICK);

    tt = $data._spectate ? L['stat_spectate'] : ($data._roundTime * 0.001).toFixed(1) + L['SECOND'];
    $rtb
        .width($data._roundTime / $data.room.time * 0.1 + "%")
        .html(tt);

    if (!$rtb.hasClass("round-extreme"))
        if ($data._roundTime <= $data._fastTime) {
            var bgm = $data.bgm;

            if (bgm && bgm.audio && isFinite(bgm.audio.duration) && bgm.audio.duration > 0) {
                bRate = bgm.audio.currentTime / bgm.audio.duration;
            }
            if (bgm && bgm.audio && bgm.audio.paused) stopBGM();
            else playBGM('jaqwiF');
            if (isFinite(bRate!) && $data.bgm && $data.bgm.audio) {
                $data.bgm.audio.currentTime = $data.bgm.audio.duration * bRate!;
            }
            $rtb.addClass("round-extreme");
        }
};

$lib.PictureQuiz.turnHint = function (data: any): void {
    playSound('mission');
    pushHint(data.hint);
};

$lib.PictureQuiz.turnEnd = function (id: string, data: any): void {
    var $sc: JQuery = $("<div>").addClass("deltaScore").html("+" + data.score);
    var $uc: JQuery = $("#game-user-" + id);

    if (data.noAnswer) {
        $stage.game.here.hide();
        stopBGM();
        return;
    }
    if (data.giveup) {
        $uc.removeClass("game-user-current").addClass("game-user-bomb");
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
        if (data.drawerId && data.drawerScore) {
            var $dsc: JQuery = $("<div>").addClass("deltaScore").html("+" + data.drawerScore);
            var $duc: JQuery = $("#game-user-" + data.drawerId);
            addScore(data.drawerId, data.drawerScore);
            drawObtainedScore($duc, $dsc);
            updateScore(data.drawerId, getScore(data.drawerId));
        }
        playSound('success');
    }
};
