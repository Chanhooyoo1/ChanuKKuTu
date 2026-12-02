import { defineStore } from 'pinia';
import { ref, reactive } from 'vue';

export const HANDLED_DIALOGS = new Set<string>([
	'AlertDiag',
	'HelpDiag',
	'PatchNoteDiag',
	'PracticeDiag',
	'KickVoteDiag',
	'ObtainDiag',
	'BlacklistDiag',
	'CommunityDiag',
	'InviteDiag',
	'LeaderboardDiag',
	'ReplayDiag',
	'DictionaryDiag',
	'WordbookDiag',
	'SettingDiag',
	'RoomInfoDiag',
	'ProfileDiag',
	'QuickDiag',
	'RoomDiag',
	'InjPickDiag',
	'SpeedquizPickDiag',
	'PurchaseDiag',
	'DressDiag',
	'WardrobeDiag',
	'CharFactoryDiag',
	'ResultDiag',
	'ChatLogDiag',
	'ShopBox',
	'UserListBox',
	'RoomListBox',
	'MeBox',
	'RoomBox',
]);

export const useDialogStore = defineStore('dialogs', () => {
	const visible = reactive<Record<string, boolean>>({});
	const closing = reactive<Record<string, boolean>>({});
	const closeTimers: Record<string, number> = {};
	const frontId = ref<string>('');
	const dataVersion = ref<number>(0);

	// Alert / Confirm state
	const alertMessage = ref<string>('');
	const alertIsConfirm = ref<boolean>(false);
	let confirmCallback: ((ok: boolean) => void) | null = null;
	let cancelCallback: ((ok: boolean) => void) | null = null;

	// Obtain queue state
	const currentObtain = ref<{ key: string; q?: number } | null>(null);
	const obtainQueue = ref<Array<{ key: string; q?: number }>>([]);

	// KickVote state
	const kickTargetId = ref<string>('');
	const kickTime = ref<number>(10);
	const kickMaxTime = ref<number>(10);
	let kickTimer: number | null = null;

	// Profile state
	const profiledUserId = ref<string>('');
	const profiledOfflineUser = ref<any>(null);

	// Room dialog mode ('enter' | 'setRoom')
	const roomDialogType = ref<'enter' | 'setRoom'>('enter');

	// ShopBox visibility
	const shopVisible = ref<boolean>(false);
	const shopLoadTrigger = ref<number>(0);

	function getLegacy(): any {
		return (globalThis as any).__KKUTU_LEGACY__ || {};
	}

	function notifyDataChanged() {
		dataVersion.value++;
	}

	function bringToFront(id: string) {
		frontId.value = id;
		document.querySelectorAll('.dialog-front').forEach((el) => {
			if (el.id !== id) el.classList.remove('dialog-front');
		});
	}

	function showDialog(id: string, noToggle?: boolean): boolean {
		const isVis = Boolean(visible[id]);
		const isCls = Boolean(closing[id]);

		if (!noToggle && isVis && !isCls) {
			hideDialog(id);
			return false;
		}
		if (closeTimers[id]) {
			window.clearTimeout(closeTimers[id]);
			delete closeTimers[id];
		}
		closing[id] = false;
		visible[id] = true;
		bringToFront(id);
		dataVersion.value++;
		return true;
	}

	function hideDialog(id: string) {
		if (!visible[id] || closing[id]) return;
		closing[id] = true;
		if (closeTimers[id]) window.clearTimeout(closeTimers[id]);
		closeTimers[id] = window.setTimeout(() => {
			closing[id] = false;
			visible[id] = false;
			delete closeTimers[id];
		}, 180);
	}

	function showAlert(message: string) {
		alertMessage.value = message;
		alertIsConfirm.value = false;
		confirmCallback = null;
		cancelCallback = null;
		showDialog('AlertDiag', true);
	}

	function showConfirm(
		message: string,
		onConfirm?: (ok: boolean) => void,
		onCancel?: (ok: boolean) => void
	) {
		alertMessage.value = message;
		alertIsConfirm.value = true;
		confirmCallback = onConfirm || null;
		cancelCallback = onCancel || null;
		showDialog('AlertDiag', true);
	}

	function resolveAlert(confirmed: boolean) {
		const onOk = confirmCallback;
		const onNo = cancelCallback;
		confirmCallback = null;
		cancelCallback = null;
		hideDialog('AlertDiag');
		if (confirmed) {
			if (onOk) onOk(true);
		} else {
			if (onNo) onNo(false);
		}
	}

	function queueObtain(data: { key: string; q?: number }) {
		const leg = getLegacy();
		if (visible['ObtainDiag'] && !closing['ObtainDiag']) {
			obtainQueue.value.push(data);
		} else {
			currentObtain.value = data;
			if (leg.playSound) leg.playSound('success');
			showDialog('ObtainDiag', true);
		}
	}

	function nextObtain() {
		const leg = getLegacy();
		const next = obtainQueue.value.shift();
		if (next) {
			currentObtain.value = next;
			if (leg.playSound) leg.playSound('success');
		} else {
			currentObtain.value = null;
			hideDialog('ObtainDiag');
		}
	}

	function startKickVote(targetId: string) {
		kickTargetId.value = targetId;
		kickTime.value = 10;
		kickMaxTime.value = 10;
		if (kickTimer) window.clearInterval(kickTimer);
		showDialog('KickVoteDiag', true);
		kickTimer = window.setInterval(() => {
			kickTime.value--;
			if (kickTime.value <= 0) {
				submitKickVote(true);
			}
		}, 1000);
	}

	function cancelKickVote() {
		if (kickTimer) {
			window.clearInterval(kickTimer);
			kickTimer = null;
		}
		hideDialog('KickVoteDiag');
	}

	function submitKickVote(agree: boolean) {
		const leg = getLegacy();
		if (kickTimer) {
			window.clearInterval(kickTimer);
			kickTimer = null;
		}
		if (leg.$data && leg.$data._kickTimer) {
			window.clearTimeout(leg.$data._kickTimer);
		}
		if (leg.send) leg.send('kickVote', { agree });
		hideDialog('KickVoteDiag');
	}

	async function openProfile(id: string) {
		const leg = getLegacy();
		const $data = leg.$data || {};
		const L = (globalThis as any).L || {};
		$data._profiled = id;
		profiledUserId.value = id;
		profiledOfflineUser.value = null;

		const onlineUser = ($data.users && $data.users[id]) || ($data.robots && $data.robots[id]);
		if (onlineUser) {
			dataVersion.value++;
			showDialog('ProfileDiag', true);
			return;
		}

		try {
			const res = await fetch(`/user/${encodeURIComponent(id)}`);
			const data = await res.json();
			if (data.error) {
				if (leg.notice) leg.notice(L['error_405']);
				return;
			}
			$data._profiled_obj = data;
			profiledOfflineUser.value = data;
			dataVersion.value++;
			showDialog('ProfileDiag', true);
		} catch (_e) {
			if (leg.notice) leg.notice(L['error_405']);
		}
	}

	function openRoomDialog(type: 'enter' | 'setRoom') {
		const leg = getLegacy();
		if (leg.$data) leg.$data.typeRoom = type;
		roomDialogType.value = type;
		hideDialog('QuickDiag');
		dataVersion.value++;
		showDialog('RoomDiag', true);
	}

	function setShopVisible(val: boolean) {
		shopVisible.value = val;
		dataVersion.value++;
	}

	function loadShop() {
		shopVisible.value = true;
		shopLoadTrigger.value++;
	}

	return {
		visible,
		closing,
		frontId,
		dataVersion,
		alertMessage,
		alertIsConfirm,
		currentObtain,
		obtainQueue,
		kickTargetId,
		kickTime,
		kickMaxTime,
		profiledUserId,
		profiledOfflineUser,
		roomDialogType,
		shopVisible,
		shopLoadTrigger,
		getLegacy,
		notifyDataChanged,
		bringToFront,
		showDialog,
		hideDialog,
		showAlert,
		showConfirm,
		resolveAlert,
		queueObtain,
		nextObtain,
		startKickVote,
		cancelKickVote,
		submitKickVote,
		openProfile,
		openRoomDialog,
		setShopVisible,
		loadShop,
	};
});
