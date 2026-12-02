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

/**
 * 볕뉘 수정사항:
 * getCookie 코드오류로 인한 코드 수정
 */

(function () {
	if (typeof (globalThis as any).global === 'undefined') (globalThis as any).global = globalThis;
	var size;
	var _setTimeout = setTimeout;

	function setCookie(cName, cValue, cDay?) {
		var expire = new Date();
		var cookies;

		expire.setDate(expire.getDate() + cDay);
		cookies = cName + '=' + escape(cValue) + '; path=/ ';
		if (typeof cDay != 'undefined') cookies += ';expires=' + expire.toGMTString() + ';';

		document.cookie = cookies;
	}
	function getCookie(cName) {
		//볕뉘 수정
		cName = cName + "=";
		var allCookie = decodeURIComponent(document.cookie).split(';');
		var cval = [];
		for (var i = 0; i < allCookie.length; i++) {
			if (allCookie[i].trim().indexOf(cName) == 0) {
				cval = allCookie[i].trim().split("=");
			}
		}
		return unescape((cval.length > 0) ? cval[1] : "");
		//볕뉘 수정 끝
	}

	$.prototype.hotkey = function ($f, code) {
		var $this = $(this);
		($f || $(window)).on("keydown", function (e) {
			if (!e.shiftKey) {
				if (e.keyCode == code) {
					// $("#JJoSearchTF").expl();
					$this.trigger("click");
					e.preventDefault();
				}
			}
		});
		return $this;
	};
	$.prototype.color = function (hex) {
		return $(this).css({ 'color': hex });
	};
	$.prototype.bgColor = function (hex) {
		return $(this).css({ 'background-color': hex });
	};
	$.cookie = function (key, value) {
		if (value === undefined) {
			return getCookie(key);
		} else {
			setCookie(key, value);
		}
	};
	$(document).ready(function (e) {
		const LANG = {
			'ko_KR': "한국어"
		};
		var $gn = $("#global-notice").hide();
		var $c;
		var explSize;
		var gn = $("#gn-content").html() || "";

		globalThis.profile = $("#profile").html();
		if (globalThis.profile) globalThis.profile = JSON.parse(globalThis.profile);
		else globalThis.profile = {};

		$.cookie('test', "good");
		if ($.cookie('test') != "good") {
			$gn.html(gn = "쿠키 사용이 차단되어 있습니다. 로그인 관련 기능이 제한됩니다.<br>제한을 풀기 위해서는 브라우저 설정에서 쿠키 사용을 허용하도록 설정해야 합니다.<br>" + gn);
		} else {
			$.cookie('test', "");
		}
		if (gn.length > 1) $gn.show();
		$gn.on('click', function (e) { $gn.hide(); });

		$(window).on('resize', function (e) {
			size = [$(window).width(), $(window).height()];

			$("#Middle").css('margin-left', Math.max(0, size[0] * 0.5 - 500));
			$("#Bottom").width(size[0]);
		}).trigger('resize');
		// (버그 수정) 예전에는 여기 'mousemove' 핸들러가 도움말 위치를 마우스 커서를
		// 따라가도록 계속 갱신했습니다. 이제는 도움말 항목(마우스가 올라간 요소) 바로
		// 아래에 고정해서 보여주므로(위 globalThis.expl 함수 참고) 더 이상 필요 없습니다.

		$("#quick-search-btn").on('click', function (e) {
			var v;

			if ($("#quick-search-btn").hasClass("searching")) return;
			if (v = $(".autocomp-select").html()) $("#quick-search-tf").val(v);
			$("#quick-search-btn").addClass("searching").html($("<i>").addClass("fa fa-spin fa-spinner") as any);
			location.href = "http://jjo.kr?q=" + encodeURI($("#quick-search-tf").val());
		}).hotkey($("#quick-search-tf"), 13);

		// 계정
		if ($.cookie('lc') == "") $.cookie('lc', "ko_KR");

		if (globalThis.profile && (globalThis.profile.token || (globalThis.profile.id && !globalThis.profile.guest))) {
			$("#account-info").html(globalThis.profile.title || globalThis.profile.name || globalThis.profile.id).on('click', function (e) {
				if (confirm(L['ASK_LOGOUT'])) requestLogout(e);
			});
		} else {
			if (window['FB']) {
				try {
					FB.logout();
				} catch (e) {
					_setTimeout(function () { FB.logout(); }, 1000);
				}
			}
			$("#account-info").html(L['LOGIN']).on('click', requestLogin);
		}
		/*if($.cookie('forlogout')){
			requestLogout();
		}*/
		globalThis.watchInput($("#quick-search-tf"));
		var $explPortal = null;
		var activeExplTarget: HTMLElement | null = null;
		function getExplPortal() {
			if (!$explPortal || !$explPortal.length || !document.body.contains($explPortal[0])) {
				$("#kkutu-expl-portal").remove();
				$explPortal = $("<div>").attr("id", "kkutu-expl-portal").addClass("expl").appendTo(document.body);
			}
			return $explPortal;
		}
		function hideExpl() {
			activeExplTarget = null;
			$(".expl-active").removeClass("expl-active");
		}
		function showExplFor(target) {
			if (!target || target === document.body || target === document.documentElement) return;
			var $e = $(target).children(".expl").not("#kkutu-expl-portal");
			if (!$e.length) return;
			var rect = target.getBoundingClientRect();
			var winW = $(window).width();
			var winH = $(window).height();
			var $p = getExplPortal();

			activeExplTarget = target;
			$p.attr("style", $e.attr("style") || "");
			$p.html($e.html());
			$(".expl-active").removeClass("expl-active");
			$p.addClass("expl-active");

			var explW = $p.outerWidth() || 100;
			var explH = $p.outerHeight() || 30;

			// 개체 바로 밑에 소환
			var posX = Math.max(6, Math.min(rect.left, winW - explW - 12));
			var posY = rect.bottom + 4;

			// 화면 하단 공간이 부족하면 개체 바로 위에 표시
			if (posY + explH > winH - 6) {
				posY = Math.max(6, rect.top - explH - 4);
			}

			$p.css({
				'left': posX + 'px',
				'top': posY + 'px'
			});
		}
		$(document).off('mouseenter.expl mouseleave.expl mouseover.expl')
			.on('mouseenter.expl', '.expl-mother', function (e) {
				showExplFor(e.currentTarget);
			})
			.on('mouseleave.expl', '.expl-mother', function () {
				hideExpl();
			})
			.on('mouseover.expl', function (e) {
				if (activeExplTarget && (!document.body.contains(activeExplTarget) || !activeExplTarget.contains(e.target as Node))) {
					hideExpl();
				}
			});
		$(window).off('blur.expl scroll.expl').on('blur.expl scroll.expl', hideExpl);
		(globalThis.expl = function ($mother?) {
			var $q = ($mother ? $mother.find(".expl") : $(".expl")).not("#kkutu-expl-portal");

			$q.parent().not("body, html").addClass("expl-mother");
		})();
	});
	function requestLogin(e) {
		var tl = [(size[0] - 200) * 0.5, (size[1] - 300) * 0.5];

		// $.cookie('preprev', location.href);
		location.href = "/login";
	}
	function requestLogout(e) {
		/*if(location.host == "kkutu.kr"){
			// $.cookie('forlogout', "true");
			location.href = "/logout";
			return;
		}*/
		//볕뉘 수정 구문 삭제(161~167, facebook js SDK 대응코드 삭제)
		location.href = "/logout";
	}
	function onWatchInput(_$o: any, _prev: any) {
		// Dead legacy jjo.kr polling disabled.
	}
	globalThis.watchInput = function (_$tf: any) {
		return 0;
	};
	globalThis.zeroPadding = function (num, len) { var s = num.toString(); return "000000000000000".slice(0, Math.max(0, len - s.length)) + s; };
	globalThis.onPopup = function (url) {
		location.href = url;
	};
	globalThis.escapeHtml = function (text) {
		var map = {
			'&': '&amp;',
			'<': '&lt;',
			'>': '&gt;',
			'"': '&quot;',
			"'": '&#039;'
		};
		return text.replace(/[&<>"']/g, function (m) { return map[m]; });
	};
	globalThis.parseMarkdown = function (text) {
		text = escapeHtml(text);

		text = text.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
		text = text.replace(/\*(.+?)\*/g, '<i>$1</i>');
		text = text.replace(/__(.+?)__/g, '<u>$1</u>');
		text = text.replace(/~~(.+?)~~/g, '<s>$1</s>');

		return text;
	};

	$(document).on('click', 'a.chat-link[data-url]', function (e) {
		e.preventDefault();
		var url = $(this).attr('data-url');
		if (url && typeof handleLinkWarning === 'function') {
			handleLinkWarning(url);
		}
	});
})();