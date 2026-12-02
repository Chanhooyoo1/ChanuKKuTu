<template>
	<BaseDialog id="QuickDiag" :width="300" :height="315" :title="t('quickRoom')" @open="onOpen" @close="stopSearch">
		<div class="dialog-bar">
			<h4>{{ t('gameMode') }}</h4>
			<select id="quick-mode" v-model.number="selectedMode" :disabled="searching" @change="onModeChange">
				<option v-for="(m, idx) in modeList" :key="idx" :value="idx">
					{{ t('mode' + m) }}
				</option>
			</select>
		</div>
		<div class="dialog-bar" style="height: 150px;">
			<h4 style="height: 115px;">{{ t('misc') }}</h4>
			<div
				v-for="opt in optionEntries"
				v-show="opt.visible"
				:key="opt.key"
				:id="'quick-' + opt.sid + '-panel'"
				class="dialog-opt"
			>
				<input
					:id="'quick-' + opt.sid"
					v-model="checkedOpts[opt.sid]"
					class="game-option"
					type="checkbox"
					style="margin-top: 5px; width: auto;"
					:disabled="searching"
				/>
				<label :for="'quick-' + opt.sid">{{ t('opt' + opt.name) }}</label>
				<div class="expl" style="width: initial;">
					<div v-html="t('expl' + opt.name)"></div>
				</div>
			</div>
		</div>
		<div class="dialog-bar">
			<h4 id="quick-status" style="width: 100%; height: 20px;">
				{{ t('quickStatus') }} {{ matchedRoomCount }}
			</h4>
		</div>
		<div class="dialog-bar">
			<h4 id="quick-queue" style="width: 100%; height: 20px;">
				{{ queueText }}
			</h4>
		</div>
		<div class="dialog-bar tail-button">
			<button
				id="quick-ok"
				:class="{ searching }"
				@click="toggleSearch"
				v-html="searching ? `<i class='fa fa-spinner fa-spin'></i> ${t('NO')}` : t('OK')"
			></button>
		</div>
	</BaseDialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onUnmounted } from 'vue';
import BaseDialog from '../common/BaseDialog.vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';

const store = useDialogStore();
const { t } = useI18n();

const selectedMode = ref<number>(0);
const checkedOpts = reactive<Record<string, boolean>>({});
const searching = ref<boolean>(false);
const quickElapsedSec = ref<number>(0);
let quickTimer: number | null = null;

const modeList = computed<string[]>(() => {
	void store.dataVersion;
	return store.getLegacy().MODE || [];
});

const optionEntries = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const OPTIONS = leg.OPTIONS || {};
	const RULE = leg.RULE || {};
	const MODE = leg.MODE || [];
	const modeKey = MODE[selectedMode.value];
	const allowed: string[] = (RULE[modeKey] && RULE[modeKey].opts) || [];

	return Object.keys(OPTIONS).map((k) => {
		const name = OPTIONS[k].name;
		const sid = String(name).toLowerCase();
		return {
			key: k,
			name,
			sid,
			visible: allowed.includes(k),
		};
	});
});

function isRoomMatched(room: any, mode: number, opts: Record<string, boolean>, all?: boolean) {
	if (!room) return false;
	if (!all) {
		if (room.gaming) return false;
		if (room.password) return false;
		if ((room.players || []).length >= room.limit) return false;
	}
	if (Number(room.mode) !== Number(mode)) return false;
	for (const k of Object.keys(opts)) {
		if (opts[k] && !(room.opts && room.opts[k])) return false;
	}
	return true;
}

const activeOpts = computed(() => {
	const res: Record<string, boolean> = {};
	for (const entry of optionEntries.value) {
		if (entry.visible && checkedOpts[entry.sid]) {
			res[entry.sid] = true;
		}
	}
	return res;
});

const matchedRoomCount = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const rooms = leg.$data?.rooms || {};
	let ct = 0;
	for (const id of Object.keys(rooms)) {
		if (isRoomMatched(rooms[id], selectedMode.value, activeOpts.value, true)) {
			ct++;
		}
	}
	return ct;
});

const queueText = computed(() => {
	if (!searching.value) return '';
	const leg = store.getLegacy();
	const timeStr = leg.prettyTime
		? leg.prettyTime(quickElapsedSec.value * 1000)
		: `${quickElapsedSec.value}s`;
	return `${t('quickQueue')} ${timeStr}`;
});

function onModeChange() {
	for (const k of Object.keys(checkedOpts)) {
		checkedOpts[k] = false;
	}
}

function onOpen() {
	stopSearch();
	window.setTimeout(() => {
		if (typeof (globalThis as any).expl === 'function') {
			(globalThis as any).expl();
		}
	}, 50);
}

function stopSearch() {
	searching.value = false;
	quickElapsedSec.value = 0;
	if (quickTimer) {
		window.clearInterval(quickTimer);
		quickTimer = null;
	}
}

function quickTick() {
	if (!store.visible['QuickDiag']) {
		stopSearch();
		return;
	}
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const rooms = $data.rooms || {};
	const arr: string[] = [];

	for (const id of Object.keys(rooms)) {
		if (isRoomMatched(rooms[id], selectedMode.value, activeOpts.value, false)) {
			arr.push(id);
		}
	}
	quickElapsedSec.value++;
	if (arr.length) {
		const targetId = arr[Math.floor(Math.random() * arr.length)];
		$data._preQuick = true;
		if (leg.tryJoin) leg.tryJoin(targetId);
	}
}

function toggleSearch() {
	if (
		typeof (window as any).ChanuCentralConnection === 'function' &&
		location.pathname.indexOf('/connect/') === 0
	) {
		return;
	}
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	if ($data.place) return;

	if (searching.value) {
		stopSearch();
		return;
	}
	searching.value = true;
	quickElapsedSec.value = 0;
	quickTick();
	if (searching.value) {
		quickTimer = window.setInterval(quickTick, 1000);
	}
}

onUnmounted(stopSearch);
</script>
