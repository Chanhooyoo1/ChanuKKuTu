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

$(document).ready(function () {
	var i;

	$data.PUBLIC = $("#PUBLIC").html() == "true";
	$data.URL = $("#URL").html();
	$data.NICKNAME_LIMIT = JSON.parse($("#NICKNAME_LIMIT").text());
	$data.NICKNAME_LIMIT.REGEX.unshift(null);
	$data.NICKNAME_LIMIT.REGEX = new (Function.prototype.bind.apply(RegExp, $data.NICKNAME_LIMIT.REGEX));
	$data.version = $("#version").html();
	$data.server = location.href.match(/\?.*server=(\d+)/)[1];
	$data.shop = {};
	$data._okg = 0;
	$data._playTime = 0;
	$data._kd = "";
	$data._timers = [];
	$data._obtain = [];
	$data._wblock = {};
	$data._shut = JSON.parse(localStorage.getItem('_shut') || '{}');
	$data.usersR = {};
	$data._sendQueue = [];
	EXP.push(getRequiredScore(1));
	for (i = 2; i < MAX_LEVEL; i++) {
		EXP.push(EXP[i - 2] + getRequiredScore(i));
	}
	EXP[MAX_LEVEL - 1] = Infinity;
	EXP.push(Infinity);
	$stage = {
		loading: $("#Loading"),
		lobby: {
			userListTitle: $(".UserListBox .product-title"),
			userList: $(".UserListBox .product-body"),
			roomListTitle: $(".RoomListBox .product-title"),
			roomList: $(".RoomListBox .product-body"),
			createBanner: $("<div>").addClass("rooms-item rooms-create").append($("<div>").html(L['newRoom']))
		},
		chat: $("#Chat"),
		chatLog: $("#chat-log-board"),
		talk: $("#Talk"),
		chatBtn: $("#ChatBtn"),
		menu: {
			help: $("#HelpBtn"),
			patchNote: $("#PatchNoteBtn"),
			setting: $("#SettingBtn"),
			community: $("#CommunityBtn"),
			blacklist: $("#BlacklistBtn"),
			newRoom: $("#NewRoomBtn"),
			setRoom: $("#SetRoomBtn"),
			quickRoom: $("#QuickRoomBtn"),
			spectate: $("#SpectateBtn"),
			shop: $("#ShopBtn"),
			dict: $("#DictionaryBtn"),
			wordPlus: $("#WordPlusBtn"),
			invite: $("#InviteBtn"),
			practice: $("#PracticeBtn"),
			ready: $("#ReadyBtn"),
			start: $("#StartBtn"),
			exit: $("#ExitBtn"),
			notice: $("#NoticeBtn"),
			replay: $("#ReplayBtn"),
			roomRefresh: $("#RoomRefreshBtn"),
			leaderboard: $("#LeaderboardBtn")
		},
		dialog: {
			setting: $("#SettingDiag"),
			settingServer: $("#setting-server"),
			settingOK: $("#setting-ok"),
			settingReset: $("#setting-reset"),
			community: $("#CommunityDiag"),
			commFriends: $("#comm-friends"),
			commFriendAdd: $("#comm-friend-add"),
			blacklist: $("#BlacklistDiag"),
			blacklistItems: $("#blacklist-items"),
			blacklistClear: $("#blacklist-clear"),
			room: $("#RoomDiag"),
			roomOK: $("#room-ok"),
			quick: $("#QuickDiag"),
			quickOK: $("#quick-ok"),
			result: $("#ResultDiag"),
			resultOK: $("#result-ok"),
			resultSave: $("#result-save"),
			practice: $("#PracticeDiag"),
			practiceOK: $("#practice-ok"),
			dict: $("#DictionaryDiag"),
			dictInjeong: $("#dict-injeong"),
			dictSearch: $("#dict-search"),
			wordPlus: $("#WordPlusDiag"),
			wordPlusOK: $("#wp-ok"),
			invite: $("#InviteDiag"),
			inviteList: $(".invite-board"),
			inviteRobot: $("#invite-robot"),
			roomInfo: $("#RoomInfoDiag"),
			roomInfoJoin: $("#room-info-join"),
			profile: $("#ProfileDiag"),
			profileShut: $("#profile-shut"),
			profileHandover: $("#profile-handover"),
			profileKick: $("#profile-kick"),
			profileLevel: $("#profile-level"),
			profileFriend: $("#profile-friend"),
			profileDress: $("#profile-dress"),
			profileWhisper: $("#profile-whisper"),
			profileReport: $("#profile-report"),
			kickVote: $("#KickVoteDiag"),
			kickVoteY: $("#kick-vote-yes"),
			kickVoteN: $("#kick-vote-no"),
			purchase: $("#PurchaseDiag"),
			purchaseOK: $("#purchase-ok"),
			purchaseNO: $("#purchase-no"),
			replay: $("#ReplayDiag"),
			replayView: $("#replay-view"),
			leaderboard: $("#LeaderboardDiag"),
			lbTable: $("#ranking tbody"),
			lbPage: $("#lb-page"),
			lbNext: $("#lb-next"),
			lbMe: $("#lb-me"),
			lbPrev: $("#lb-prev"),
			dress: $("#DressDiag"),
			dressOK: $("#dress-ok"),
			wardrobe: $("#WardrobeDiag"),
			wardrobeSave: $("#wardrobe-save"),
			charFactory: $("#CharFactoryDiag"),
			cfCompose: $("#cf-compose"),
			injPick: $("#InjPickDiag"),
			injPickAll: $("#injpick-all"),
			injPickNo: $("#injpick-no"),
			injPickOK: $("#injpick-ok"),
			speedquizPick: $("#SpeedquizPickDiag"),
			speedquizPickAll: $("#speedquizpick-all"),
			speedquizPickNo: $("#speedquizpick-no"),
			speedquizPickOK: $("#speedquizpick-ok"),
			chatLog: $("#ChatLogDiag"),
			obtain: $("#ObtainDiag"),
			obtainOK: $("#obtain-ok"),
			help: $("#HelpDiag"),
			patchNote: $("#PatchNoteDiag"),
			report: $("#ReportDiag"),
			reportOK: $("#report-ok"),
			alert: $("#AlertDiag"),
			alertText: $("#alert-text"),
			alertOK: $("#alert-ok"),
			alertCancel: $("#alert-cancel"),
		},
		box: {
			chat: $(".ChatBox"),
			userList: $(".UserListBox"),
			roomList: $(".RoomListBox"),
			shop: $(".ShopBox"),
			room: $(".RoomBox"),
			game: $(".GameBox"),
			me: $(".MeBox")
		},
		game: {
			display: $(".jjo-display"),
			hints: $(".GameBox .hints"),
			cwcmd: $(".GameBox .cwcmd"),
			pqcmd: $(".GameBox .pqcmd"),
			bb: $(".GameBox .bb"),
			items: $(".GameBox .items"),
			chain: $(".GameBox .chain"),
			round: $(".rounds"),
			here: $(".game-input").hide(),
			hereText: $("#game-input"),
			history: $(".history"),
			roundBar: $(".jjo-round-time .graph-bar"),
			turnBar: $(".jjo-turn-time .graph-bar")
		},
		yell: $("#Yell").hide(),
		balloons: $("#Balloons")
	};
	if (_WebSocket == undefined) {
		loading(L['websocketUnsupport']);
		showAlert(L['websocketUnsupport']);
		return;
	}
	$data._effectSet = getSavedEffectSet();
	$data._soundList = buildSoundList($data._effectSet);
	$data._soundUrls = {};
	$data._soundList.forEach(function (v) { $data._soundUrls[v.key] = v.value; });
	// 오디오 파일(~50개, 10MB+) 전체 다운로드/디코딩이 끝날 때까지 접속을 막지 않고
	// 상점 데이터 로드 및 웹소켓 연결을 즉시 진행하며, 효과음은 백그라운드에서 로드합니다.
	processShop(connect);
	loadSounds($data._soundList, null, true);
	delete $data._soundList;

	MOREMI_PART = $("#MOREMI_PART").html().split(',');
	AVAIL_EQUIP = $("#AVAIL_EQUIP").html().split(',');
	RULE = JSON.parse($("#RULE").html());
	OPTIONS = JSON.parse($("#OPTIONS").html());
	MODE = Object.keys(RULE);
	mobile = $("#mobile").html() == "true";
	if (mobile) TICK = 200;
	$data._timePercent = false ? function () {
		return $data._turnTime / $data.turnTime * 100 + "%";
	} : function () {
		if ($data._turnTime <= 0) return "0%";
		var pos = $data._turnSound.audio ? $data._turnSound.audio.currentTime : (audioContext.currentTime - $data._turnSound.startedAt);

		return Math.max(0, Math.min(100, 100 - pos / $data.turnTime * 100000)) + "%";
	};
	$data.setRoom = function (id, data) {
		var isLobby = getOnly() == "for-lobby";
		var bridge = (globalThis as any).__KKUTU_VUE_DIALOGS__;
		var vueRoomList = bridge && bridge.isHandled && bridge.isHandled('RoomListBox');

		if (data == null) {
			delete $data.rooms[id];
			if (isLobby && !vueRoomList) $("#room-" + id).remove();
		} else {
			$data.rooms[id] = data;
			if (isLobby && !vueRoomList) {
				var $bar = roomListBar(data);
				if ($("#room-" + id).length) $("#room-" + id).replaceWith($bar);
				else $stage.lobby.roomList.append($bar);
			}
		}
		if (isLobby) updateRoomList(false);
		if (bridge && bridge.notifyDataChanged) bridge.notifyDataChanged();
	};
	$data.setUser = function (id, data) {
		var only = getOnly();
		var needed = only == "for-lobby" || only == "for-master";
		var bridge = (globalThis as any).__KKUTU_VUE_DIALOGS__;
		var vueUserList = bridge && bridge.isHandled && bridge.isHandled('UserListBox');
		var $obj;

		if ($data._replay) {
			$rec.users[id] = data;
			return;
		}
		if (data == null) {
			delete $data.users[id];
			if (needed && !vueUserList) $("#users-item-" + id + ",#invite-item-" + id).remove();
		} else {
			if (needed && !vueUserList && !$data.users[id]) {
				$obj = userListBar(data, only == "for-master");

				if (only == "for-master") $stage.dialog.inviteList.append($obj);
				else $stage.lobby.userList.append($obj);
			}
			$data.users[id] = data;
			if (needed && !vueUserList) {
				if ($obj) $("#" + $obj.attr('id')).replaceWith($obj);
				else $("#" + ((only == "for-lobby") ? "users-item-" : "invite-item-") + id).replaceWith(userListBar(data, only == "for-master"));
			}
		}
		if (bridge && bridge.notifyDataChanged) bridge.notifyDataChanged();
	};

	// 객체 설정
	/*addTimeout(function(){
		$("#intro-start").hide();
		$("#intro").show();
	}, 1400);*/
	$(document).on('paste', function (e) {
		// 방 설정의 '복사붙여넣기 금지' 옵션이 켜진 방에서만 게임 중 붙여넣기를 차단
		if ($data.room) if ($data.room.gaming) if (!$data.admin) {
			if (!($data.room.opts && $data.room.opts.nopaste)) return;
			e.preventDefault();
			return false;
		}
	});
	$stage.talk.on('drop', function (e) {
		if ($data.room) if ($data.room.gaming) if (!$data.admin) if ($data.room.opts && $data.room.opts.nopaste) {
			e.preventDefault();
			return false;
		}
	});
	if (typeof loadLocalSettings === "function") {
		loadLocalSettings();
	}
	// Dialog dragging is handled by BaseDialog.vue
	// addInterval(checkInput, 1);
	$stage.chatBtn.on('click', function (e) {
		checkInput();

		var value = (mobile && $stage.game.here.is(':visible'))
			? $stage.game.hereText.val()
			: $stage.talk.val();
		if (!value) return;
		var o: any = { value: value.trim() };
		if (o.value[0] == "/") {
			o.cmd = o.value.split(" ");
			runCommand(o.cmd);
		} else {
			if ($stage.game.here.is(":visible") || $data._relay) {
				o.relay = true;
			}
			send('talk', o);
		}
		if ($data._whisper) {
			$stage.talk.val("/e " + $data._whisper + " ");
			delete $data._whisper;
		} else {
			$stage.talk.val("");
		}
		$stage.game.hereText.val("");
	}).hotkey($stage.talk, 13).hotkey($stage.game.hereText, 13);
	$("#cw-q-input").on('keydown', function (e) {
		if (e.keyCode == 13) {
			var $target = $(e.currentTarget);
			var value = $target.val();
			var o = { relay: true, data: $data._sel, value: value };

			if (!value) return;
			send('talk', o);
			$target.val("");
		}
	}).on('focusout', function (e) {
		$(".cw-q-body").empty();
		$stage.game.cwcmd.css('opacity', 0);
	});
	// #room-limit and #room-round validation is handled reactively in RoomDialog.vue
	$stage.game.here.on('click', function (e) {
		mobile || $stage.talk.focus();
	});
	$stage.talk.on('keyup', function (e) {
		$stage.game.hereText.val($stage.talk.val());
	});
	$(window).on('beforeunload', function (e) {
		if ($data.room) return L['sureExit'];
	});
	function startDrag($diag, sx, sy) {
		var pos = $diag.position();
		$(window).on('mousemove', function (e) {
			var dx = e.pageX - sx, dy = e.pageY - sy;

			$diag.css('left', pos.left + dx);
			$diag.css('top', pos.top + dy);
		});
	}
	function stopDrag($diag?) {
		$(window).off('mousemove');
	}
	// Result gauge bars are rendered directly inside Vue ResultDialog.vue
	// 메뉴 버튼
	// Close button is rendered and handled by BaseDialog.vue
	$stage.menu.help.on('click', function (e) {
		$("#help-board").attr('src', "/help");
		showDialog($stage.dialog.help);
	});
	$stage.menu.patchNote.on('click', function (e) {
		$("#patchnote-board").attr('src', "/kkutu_bulletin.html");
		showDialog($stage.dialog.patchNote);
	});
	$stage.menu.setting.on('click', function (e) {
		showDialog($stage.dialog.setting);
	});
	$stage.menu.community.on('click', function (e) {
		if ($data.guest) return fail(451);
		showDialog($stage.dialog.community);
	});
	$stage.menu.blacklist.on('click', function (e) {
		var bridge = (globalThis as any).__KKUTU_VUE_DIALOGS__;
		if (bridge && bridge.isHandled && bridge.isHandled('BlacklistDiag')) {
			bridge.showDialog('BlacklistDiag');
			return;
		}
		if ($stage.dialog.blacklist.is(':visible')) {
			$stage.dialog.blacklist.hide();
		} else {
			showBlacklist();
		}
	});
	$stage.dialog.commFriendAdd.on('click', function (e) {
		var id = prompt(L['friendAddNotice']);

		if (!id) return;
		if (!$data.users[id]) return fail(450);

		send('friendAdd', { target: id }, true);
	});
	$stage.dialog.blacklistClear.on('click', function (e) {
		showConfirm(L['blacklistClearConfirm'], function () {
			$data._shut = {};
			localStorage.setItem('_shut', JSON.stringify($data._shut));
			showBlacklist();
		});
	});
	$stage.menu.newRoom.on('click', function (e) {
		var $d;

		$stage.dialog.quick.hide();

		$data.typeRoom = 'enter';
		var bridge = (globalThis as any).__KKUTU_VUE_DIALOGS__;
		if (bridge && bridge.isHandled && bridge.isHandled('RoomDiag') && bridge.openRoomDialog) {
			return bridge.openRoomDialog('enter');
		}
		showDialog($d = $stage.dialog.room);
		$d.find(".dialog-title").html(L['newRoom']);
	});
	$stage.menu.setRoom.on('click', function (e) {
		var $d;
		var rule = RULE[MODE[$data.room.mode]];
		var i, k;

		$data.typeRoom = 'setRoom';
		var bridge = (globalThis as any).__KKUTU_VUE_DIALOGS__;
		if (bridge && bridge.isHandled && bridge.isHandled('RoomDiag') && bridge.openRoomDialog) {
			return bridge.openRoomDialog('setRoom');
		}
		$("#room-title").val($data.room.title);
		$("#room-limit").val($data.room.limit);
		$("#room-mode").val($data.room.mode).trigger('change');
		$("#room-round").val($data.room.round);
		$("#room-time").val($data.room.time / rule.time);
		$("#room-rule").val($data.room.rule || "samsam");
		if ($data.room.db) $("#choose-db").val($data.room.db);
		if ($data.room.pq) {
			if ($data.room.pq.order) $("#room-pq-order").val($data.room.pq.order);
			if ($data.room.pq.wordlength) $("#room-pq-wordlength").val($data.room.pq.wordlength);
		}
		for (i in OPTIONS) {
			k = OPTIONS[i].name.toLowerCase();
			$("#room-" + k).prop('checked', Boolean($data.room.opts[k]));
		}
		$data._injpick = $data.room.opts.injpick || [];
		$data._speedquizpick = $data.room.opts.speedquizpick || [];
		showDialog($d = $stage.dialog.room);
		$d.find(".dialog-title").html(L['setRoom']);
	});
	function updateGameOptions(opts, prefix) {
		var i, k;

		for (i in OPTIONS) {
			k = OPTIONS[i].name.toLowerCase();
			if (opts.indexOf(i) == -1) $("#" + prefix + "-" + k + "-panel").hide();
			else $("#" + prefix + "-" + k + "-panel").show();
		}
	}
	function getGameOptions(prefix) {
		var i, name, opts = {};

		for (i in OPTIONS) {
			name = OPTIONS[i].name.toLowerCase();

			if ($("#" + prefix + "-" + name).is(':checked')) opts[name] = true;
		}
		return opts;
	}
	function isRoomMatched(room, mode, opts, all?) {
		var i;

		if (!all) {
			if (room.gaming) return false;
			if (room.password) return false;
			if (room.players.length >= room.limit) return false;
		}
		if (room.mode != mode) return false;
		for (i in opts) if (!room.opts[i]) return false;
		return true;
	}
	$stage.menu.quickRoom.on('click', function (e) {
		$stage.dialog.room.hide();
		var bridge = (globalThis as any).__KKUTU_VUE_DIALOGS__;
		if (bridge && bridge.isHandled && bridge.isHandled('QuickDiag')) {
			return bridge.showDialog('QuickDiag');
		}
		showDialog($stage.dialog.quick);
	});
	$stage.menu.spectate.on('click', function (e) {
		if ($data.room && $data.room.gaming) return;
		var my = $data.users && $data.users[$data.id];
		var mode = (my && my.game && my.game.form === "S") || $stage.menu.spectate.hasClass("toggled");

		if (mode) {
			send('form', { mode: "J" });
			$stage.menu.spectate.removeClass("toggled");
		} else {
			send('form', { mode: "S" });
			$stage.menu.spectate.addClass("toggled");
		}
	});
	$stage.menu.shop.on('click', function (e) {
		if ($data._shop = !$data._shop) {
			loadShop();
			$stage.menu.shop.addClass("toggled");
		} else {
			$stage.menu.shop.removeClass("toggled");
		}
		updateUI();
	});
	$stage.menu.dict.on('click', function (e) {
		showDialog($stage.dialog.dict);
	});
	$stage.menu.wordPlus.on('click', function (e) {
		showDialog($stage.dialog.wordPlus);
	});
	$stage.menu.invite.on('click', function (e) {
		showDialog($stage.dialog.invite);
		updateUserList(true);
	});
	$stage.menu.practice.on('click', function (e) {
		if (MODE[$data.room.mode] === "KPQ") return fail(439);
		if (RULE[MODE[$data.room.mode]].ai) {
			$data._practiceMode = 'practice';
			showDialog($stage.dialog.practice);
		} else {
			send('practice', { level: -1 });
		}
	});
	$stage.menu.ready.on('click', function (e) {
		send('ready');
	});
	$stage.menu.start.on('click', function (e) {
		send('start');
	});
	$stage.menu.exit.on('click', function (e) {
		if ($data.room.gaming) {
			if ($data.room.opts.noleave && $data.room.players.indexOf($data.id) !== -1) {
				if (!$data.admin) {
					return showAlert(L['AlertNoleave']);
				}
			}

			showConfirm(L['sureExit'], function () {
				clearGame();
				send('leave');
			});
			return;
		}
		send('leave');
	});
	$stage.menu.replay.on('click', function (e) {
		if ($data._replay) {
			replayStop();
		}
		var bridge = (globalThis as any).__KKUTU_VUE_DIALOGS__;
		if (bridge && bridge.isHandled && bridge.isHandled('ReplayDiag')) {
			return bridge.showDialog('ReplayDiag');
		}
		showDialog($stage.dialog.replay);
	});
	$stage.menu.roomRefresh.on('click', function (e) {
		updateRoomList(true);
	});
	$stage.menu.leaderboard.on('click', function (e) {
		var bridge = (globalThis as any).__KKUTU_VUE_DIALOGS__;
		if (bridge && bridge.isHandled && bridge.isHandled('LeaderboardDiag')) {
			bridge.showDialog('LeaderboardDiag');
			return;
		}
	});

	// 스팸
	addInterval(function () {
		if (spamCount > 0) spamCount = 0;
		else if (spamWarning > 0) spamWarning -= 0.03;
	}, 1000);

	function showAlert(message) {
		var bridge = (globalThis as any).__KKUTU_VUE_DIALOGS__;
		if (bridge && bridge.showAlert) {
			return bridge.showAlert(message);
		}
		$stage.dialog.alertText.html(message);
		$stage.dialog.alertCancel.hide().off('click');
		$stage.dialog.alertOK.off('click').on('click', function (e) {
			$stage.dialog.alert.hide();
		});
		showDialog($stage.dialog.alert);
	}

	// 웹소켓 연결
	function connect() {
		ws = new _WebSocket($data.URL);
		ws.onopen = function (e) {
			loading();

			if ($data._sendQueue && $data._sendQueue.length > 0) {
				var queue = $data._sendQueue;
				$data._sendQueue = [];
				for (var i = 0; i < queue.length; i++) {
					if (queue[i].toMaster !== false) {
						send(queue[i].type, queue[i].data, queue[i].toMaster);
					}
				}
			}
			/*if($data.PUBLIC && mobile) $("#ad").append($("<ins>").addClass("daum_ddn_area")
				.css({ 'display': "none", 'margin-top': "10px", 'width': "100%" })
				.attr({
					'data-ad-unit': "DAN-1ib8r0w35a0qb",
					'data-ad-media': "4I8",
					'data-ad-pubuser': "3iI",
					'data-ad-type': "A",
					'data-ad-width': "320",
					'data-ad-height': "100"
				})
			).append($("<script>")
				.attr({
					'type': "text/javascript",
					'src': "//t1.daumcdn.net/adfit/static/ad.min.js"
				})
			);*/
		};
		ws.onmessage = _onMessage = function (e) {
			var data = JSON.parse(e.data);
			if (data.type === 'error' && data.code === 459) {
				return showAlert(L['error_459'].replace("{V1}", data.time));
			}

			onMessage(data);
		};
		ws.onclose = function (e) {
			var ct = L['closed'] + " (#" + e.code + ")";

			if (rws) rws.close();
			stopAllSounds();
			alert(ct);
			$.get("/kkutu_notice.html", function (res) {
				loading(res);
			});
		};
		ws.onerror = function (e) {
			console.warn(L['error'], e);
		};
	}
});