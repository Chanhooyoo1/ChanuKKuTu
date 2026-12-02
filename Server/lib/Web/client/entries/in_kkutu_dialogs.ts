import { createApp } from 'vue';
import { createPinia } from 'pinia';
import KKuTuDialogsRoot from '../components/dialogs/KKuTuDialogsRoot.vue';
import { useDialogStore, HANDLED_DIALOGS } from '../stores/dialogStore';

function mountKKuTuVueApp() {
	const middle = document.getElementById('Middle') || document.body;
	middle.innerHTML = '';

	const pinia = createPinia();
	const app = createApp(KKuTuDialogsRoot);
	app.use(pinia);
	app.mount(middle);

	const store = useDialogStore(pinia);

	(globalThis as any).__KKUTU_VUE_DIALOGS__ = {
		isHandled(id: string) {
			return HANDLED_DIALOGS.has(id);
		},
		isDialogVisible(id: string) {
			return Boolean(store.visible[id] && !store.closing[id]);
		},
		showDialog(id: string, noToggle?: boolean) {
			return store.showDialog(id, noToggle);
		},
		hideDialog(id: string) {
			store.hideDialog(id);
		},
		showAlert(message: string) {
			store.showAlert(message);
		},
		showConfirm(
			message: string,
			onConfirm?: (ok: boolean) => void,
			onCancel?: (ok: boolean) => void
		) {
			store.showConfirm(message, onConfirm, onCancel);
		},
		notifyDataChanged() {
			store.notifyDataChanged();
		},
		queueObtain(data: { key: string; q?: number }) {
			store.queueObtain(data);
		},
		startKickVote(targetId: string) {
			store.startKickVote(targetId);
		},
		cancelKickVote() {
			store.cancelKickVote();
		},
		openProfile(id: string) {
			store.openProfile(id);
		},
		openRoomDialog(type: 'enter' | 'setRoom') {
			store.openRoomDialog(type);
		},
		setShopVisible(val: boolean) {
			store.setShopVisible(val);
		},
		loadShop() {
			store.loadShop();
		},
	};
}

const jq = (globalThis as any).jQuery;
let heldReady = false;
if (jq && typeof jq.holdReady === 'function') {
	jq.holdReady(true);
	heldReady = true;
}

function bootKKuTuVueApp() {
	try {
		mountKKuTuVueApp();
	} finally {
		document.documentElement.classList.remove('intro-pending');
		if (heldReady && jq && typeof jq.holdReady === 'function') {
			heldReady = false;
			jq.holdReady(false);
		}
	}
}

if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', bootKKuTuVueApp);
} else {
	bootKKuTuVueApp();
}
