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

function secureEnvironment(): void {
	// Keep standard browser globals intact for third-party scripts and debugging tools.
}

(globalThis as any).__KKUTU_LEGACY__ = {
	get $data() { return $data; },
	get $stage() { return $stage; },
	get $sound() { return $sound; },
	get $_sound() { return $_sound; },
	get $rec() { return $rec; },
	set $rec(val) { $rec = val; },
	get ws() { return ws; },
	get rws() { return rws; },
	get RULE() { return RULE; },
	get OPTIONS() { return OPTIONS; },
	get MODE() { return MODE; },
	get MOREMI_PART() { return MOREMI_PART; },
	get AVAIL_EQUIP() { return AVAIL_EQUIP; },
	get EXP() { return EXP; },
	send,
	showDialog,
	showAlert,
	showConfirm,
	notice,
	fail,
	playSound,
	playBGM,
	stopBGM,
	tryDict,
	processWord,
	formMean,
	tryJoin,
	requestInvite,
	requestProfile,
	requestRoomInfo,
	renderMoremi,
	iGoods,
	iName,
	iDesc,
	iImage,
	commify,
	prettyTime,
	getLevel,
	getLevelImage,
	getDisplayName,
	badWords,
	saveLocalSettings,
	resetLocalSettings,
	loadLocalSettings,
	applyOptions,
	applyTheme,
	applyFont,
	applyEffectSet,
	updateLiveVolumes,
	updateUI,
	updateMe,
	updateUserList,
	updateRoomList,
	updateCommunity,
	showBlacklist,
	toggleShutBlock,
	replayReady,
	replayStop,
	drawMyDress,
	drawCharFactory,
	queueObtain,
	drawRanking,
	forkChat,
};

secureEnvironment();
