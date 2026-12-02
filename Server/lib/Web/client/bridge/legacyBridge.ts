import { reactive } from 'vue';

export interface LegacyBridgeState {
	connected: boolean;
	serverId: string;
	users: Record<string, any>;
	rooms: Record<string, any>;
	room: any;
	myProfile: Record<string, any>;
	activeDialogs: Record<string, boolean>;
}

export const legacyState = reactive<LegacyBridgeState>({
	connected: false,
	serverId: '',
	users: {},
	rooms: {},
	room: null,
	myProfile: {},
	activeDialogs: {},
});

export function syncFromLegacyData() {
	const data = (globalThis as any).$data;
	if (!data) return;
	legacyState.serverId = data.server || '';
	legacyState.users = { ...(data.users || {}) };
	legacyState.rooms = { ...(data.rooms || {}) };
	legacyState.room = data.room ? { ...data.room } : null;
	legacyState.myProfile = (globalThis as any).profile || {};
}

export function sendLegacyPacket(type: string, data?: Record<string, any>, toMaster?: boolean) {
	const sendFn = (globalThis as any).send;
	if (typeof sendFn === 'function') {
		sendFn(type, data, toMaster);
	}
}

export function installLegacyBridge() {
	(globalThis as any).__KKUTU_VUE_BRIDGE__ = {
		state: legacyState,
		sync: syncFromLegacyData,
		send: sendLegacyPacket,
		openDialog(id: string) {
			legacyState.activeDialogs[id] = true;
		},
		closeDialog(id: string) {
			legacyState.activeDialogs[id] = false;
		},
	};
}
