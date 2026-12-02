<template>
	<BaseDialog id="RoomDiag" :width="300" :height="dialogHeight" :title="dialogTitle" @open="onOpen">
		<div class="dialog-bar">
			<h4>{{ t('roomTitle') }}</h4>
			<input
				id="room-title"
				v-model="title"
				:placeholder="defaultTitlePlaceholder"
				maxlength="20"
			/>
		</div>
		<div class="dialog-bar">
			<h4>{{ t('password') }}</h4>
			<input
				id="room-pw"
				v-model="password"
				type="password"
				:placeholder="t('password')"
				maxlength="20"
			/>
		</div>
		<div class="dialog-bar">
			<h4>{{ t('userLimit') }}</h4>
			<input
				id="room-limit"
				v-model.number="limit"
				type="number"
				min="1"
				max="8"
				step="1"
				:style="{ color: limit < 2 || limit > 8 ? '#FF4444' : '' }"
			/>
		</div>
		<div class="dialog-bar">
			<h4>{{ t('gameMode') }}</h4>
			<select id="room-mode" v-model.number="mode" @change="onModeChange">
				<optgroup label="게임 유형을 선택하세요.">
					<option v-for="m in modeOrder" :key="m.val" :value="m.val">
						{{ t(m.labelKey) }}
					</option>
				</optgroup>
			</select>
		</div>
		<div class="dialog-bar" style="margin-top: -5px; height: 50px;">
			<h4></h4>
			<h4
				id="game-mode-expl"
				class="dialog-bar-value"
				style="width: 100%; font-size: 11px;"
				v-html="t('modex' + mode)"
			></h4>
		</div>
		<div v-show="isKktOrKkat" class="dialog-bar">
			<h4>잇기 규칙</h4>
			<select id="room-rule" v-model="rule">
				<optgroup label="잇기 규칙을 선택하세요.">
					<option value="sasa">4-4</option>
					<option value="samsam">3-3</option>
					<option value="sami">3-2</option>
					<option value="ii">2-2</option>
				</optgroup>
			</select>
		</div>
		<div class="dialog-bar">
			<h4>낱말집</h4>
			<select id="choose-db" v-model="db">
				<option value="u">복합 사전</option>
				<option value="g">기초 사전</option>
				<option value="p">표준 사전</option>
			</select>
		</div>
		<div class="dialog-bar">
			<h4>{{ t('numRound') }}</h4>
			<input
				id="room-round"
				v-model.number="round"
				type="number"
				min="1"
				max="20"
				step="1"
				:style="{ color: round < 1 || round > 20 ? '#FF4444' : '' }"
			/>
		</div>
		<div class="dialog-bar">
			<h4>{{ t('roundTime') }}</h4>
			<select id="room-time" v-model.number="timeMultiplier">
				<option
					v-for="mult in timeMultipliers"
					:key="mult"
					:value="mult"
					:style="{ color: mult <= 10 ? '#FF4444' : '' }"
				>
					{{ mult * currentRuleTime }}{{ t('SECOND') }}
				</option>
			</select>
		</div>
		<div v-show="isPictureQuiz" class="dialog-bar pqoption">
			<h4>제시 단어 길이</h4>
			<select id="room-pq-wordlength" v-model="pqWordLength">
				<option value="short">짧음 (1~3)</option>
				<option value="normal">보통 (3~6)</option>
				<option value="long">긺 (6~10)</option>
				<option value="random">랜덤 (1~10)</option>
			</select>
		</div>
		<div v-show="isPictureQuiz" class="dialog-bar pqoption">
			<h4>술래 순서</h4>
			<select id="room-pq-order" v-model="pqOrder">
				<option value="correct">맞힌사람</option>
				<option value="order">순서대로</option>
				<option value="random">무작위로</option>
			</select>
		</div>
		<div class="dialog-bar" style="height: 130px;">
			<h4 style="height: 105px;">{{ t('misc') }}</h4>
			<div
				v-for="opt in optionEntries"
				v-show="opt.visible"
				:key="opt.key"
				:id="'room-' + opt.sid + '-panel'"
				class="dialog-opt"
			>
				<input
					:id="'room-' + opt.sid"
					v-model="opts[opt.sid]"
					class="game-option"
					type="checkbox"
					style="margin-top: 5px; width: auto;"
					:disabled="isOptDisabled(opt.sid)"
					@change="onOptChange(opt.sid)"
				/>
				<label :for="'room-' + opt.sid">{{ t('opt' + opt.name) }}</label>
				<div class="expl" style="width: initial;">
					<div v-html="t('expl' + opt.name)"></div>
				</div>
			</div>
			<div v-show="hasIjp" id="room-injpick-panel" class="dialog-opt">
				<button id="room-injeong-pick" type="button" style="font-size: 11px;" @click="openInjPick">
					{{ t('pickInjeong') }}
				</button>
			</div>
			<div v-show="hasSqj" id="room-speedquizpick-panel" class="dialog-opt">
				<button
					id="room-speedquiz-pick"
					type="button"
					style="font-size: 11px;"
					@click="openSpeedquizPick"
				>
					{{ t('pickSpeedquizTopic') }}
				</button>
			</div>
		</div>
		<div class="dialog-bar tail-button">
			<button id="room-ok" @click="submitRoom">{{ t('OK') }}</button>
		</div>
	</BaseDialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, nextTick } from 'vue';
import BaseDialog from '../common/BaseDialog.vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';
import { getInitMeta } from '../../composables/useInitMeta';

const store = useDialogStore();
const { t } = useI18n();

const modeOrder = [
	{ val: 1, labelKey: 'modeKSH' },
	{ val: 0, labelKey: 'modeKKT' },
	{ val: 5, labelKey: 'modeKAP' },
	{ val: 4, labelKey: 'modeKTY' },
	{ val: 13, labelKey: 'modeKTT' },
	{ val: 7, labelKey: 'modeKDA' },
	{ val: 3, labelKey: 'modeKCW' },
	{ val: 8, labelKey: 'modeKSS' },
	{ val: 9, labelKey: 'modeKMH' },
	{ val: 10, labelKey: 'modeKKK' },
	{ val: 14, labelKey: 'modeKRH' },
	{ val: 15, labelKey: 'modeKAT' },
	{ val: 18, labelKey: 'modeSCR' },
	{ val: 19, labelKey: 'modeKSW' },
	{ val: 2, labelKey: 'modeCSQ' },
	{ val: 11, labelKey: 'modeMOQ' },
	{ val: 17, labelKey: 'modeKPQ' },
	{ val: 16, labelKey: 'modeKSQ' },
	{ val: 6, labelKey: 'modeHUN' },
	{ val: 12, labelKey: 'modeALL' },
];

const timeMultipliers = [5, 10, 30, 60, 90, 120, 150];

const title = ref<string>('');
const password = ref<string>('');
const limit = ref<number>(8);
const mode = ref<number>(1);
const rule = ref<string>('samsam');
const db = ref<string>('u');
const round = ref<number>(5);
const timeMultiplier = ref<number>(60);
const pqWordLength = ref<string>('short');
const pqOrder = ref<string>('correct');
const opts = reactive<Record<string, boolean>>({});

const dialogTitle = computed(() =>
	store.roomDialogType === 'setRoom' ? t('setRoom') : t('newRoom')
);

const defaultTitlePlaceholder = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const nick = leg.$data?.nickname || (globalThis as any).profile?.nickname || t('guest');
	return `${nick}${t('roomDefault')}`;
});

const currentRule = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const RULE = leg.RULE || {};
	const MODE = leg.MODE || [];
	return RULE[MODE[mode.value]] || { rule: 'Classic', time: 1, opts: [] };
});

const currentRuleTime = computed(() => Number(currentRule.value.time) || 1);
const isKktOrKkat = computed(() => mode.value === 0 || mode.value === 15);
const isPictureQuiz = computed(() => mode.value === 17 || currentRule.value.rule === 'PictureQuiz');

const dialogHeight = computed(() => {
	if (isPictureQuiz.value) return 600;
	if (isKktOrKkat.value) return 540;
	return 500;
});

const hasIjp = computed(() => (currentRule.value.opts || []).includes('ijp'));
const hasSqj = computed(() => (currentRule.value.opts || []).includes('sqj'));

const optionEntries = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const OPTIONS = leg.OPTIONS || {};
	const allowed: string[] = currentRule.value.opts || [];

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

const visibleOptSet = computed(() => {
	const s = new Set<string>();
	for (const entry of optionEntries.value) {
		if (entry.visible) s.add(entry.sid);
	}
	return s;
});

const unknownDisableTargets = [
	'manner',
	'gentle',
	'injeong',
	'loanword',
	'strict',
	'dueum',
	'dodoli',
	'moreword',
	'symbol',
];

const symbolDisableTargets = [
	'manner',
	'gentle',
	'injeong',
	'loanword',
	'strict',
	'dueum',
	'dodoli',
	'moreword',
];

function isOptDisabled(sid: string): boolean {
	if (sid === 'randommission') {
		return !opts['mission'];
	}
	if (sid === 'boom') {
		const isUnknownActive = Boolean(opts['unknownword'] && visibleOptSet.value.has('unknownword'));
		const isFreeActive = Boolean(opts['free'] && visibleOptSet.value.has('free'));
		return !(isUnknownActive || isFreeActive);
	}
	if (opts['symbol']) {
		if (sid === 'unknownword') return true;
		if (symbolDisableTargets.includes(sid)) return true;
	}
	if (opts['unknownword']) {
		if (unknownDisableTargets.includes(sid)) return true;
	}
	if (sid === 'gentle' && opts['manner']) return true;
	if (sid === 'manner' && opts['gentle']) return true;
	if (sid === 'reverse' && opts['randomturn']) return true;
	if (sid === 'randomturn' && opts['reverse']) return true;
	return false;
}

function enforceOptionConstraints() {
	if (opts['symbol']) {
		opts['unknownword'] = true;
		for (const tSid of symbolDisableTargets) opts[tSid] = false;
	} else if (opts['unknownword']) {
		for (const tSid of unknownDisableTargets) opts[tSid] = false;
	}
	if (!opts['mission']) {
		opts['randommission'] = false;
	}
	if (opts['manner']) opts['gentle'] = false;
	if (opts['gentle']) opts['manner'] = false;
	if (opts['randomturn']) opts['reverse'] = false;
	if (opts['reverse']) opts['randomturn'] = false;

	const isUnknownActive = Boolean(opts['unknownword'] && visibleOptSet.value.has('unknownword'));
	const isFreeActive = Boolean(opts['free'] && visibleOptSet.value.has('free'));
	if (!(isUnknownActive || isFreeActive)) {
		opts['boom'] = false;
	}

	const leg = store.getLegacy();
	const $data = leg.$data || {};
	$data._roomInjeongChecked = Boolean(opts['injeong']);
	if (!opts['injeong'] && Array.isArray($data._injpick)) {
		const koInjeong = getInitMeta().KO_INJEONG || [];
		$data._injpick = $data._injpick.filter((id: string) => !koInjeong.includes(id));
	}
}

function onOptChange(_sid: string) {
	enforceOptionConstraints();
}

function onModeChange() {
	if (currentRule.value.rule === 'Typing') {
		round.value = 3;
	}
	enforceOptionConstraints();
}

function onOpen() {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	if (!$data._injpick) $data._injpick = [];
	if (!$data._speedquizpick) $data._speedquizpick = [];

	if (store.roomDialogType === 'setRoom' && $data.room) {
		const rm = $data.room;
		title.value = rm.title || '';
		limit.value = Number(rm.limit) || 8;
		mode.value = Number(rm.mode) || 0;
		round.value = Number(rm.round) || 5;
		const rTime = currentRuleTime.value;
		timeMultiplier.value = Number(rm.time) / rTime || 60;
		rule.value = rm.rule || 'samsam';
		if (rm.db) db.value = rm.db;
		if (rm.pq) {
			if (rm.pq.order) pqOrder.value = rm.pq.order;
			if (rm.pq.wordlength) pqWordLength.value = rm.pq.wordlength;
		}
		for (const entry of optionEntries.value) {
			opts[entry.sid] = Boolean(rm.opts && rm.opts[entry.sid]);
		}
		$data._injpick = (rm.opts && rm.opts.injpick) || [];
		$data._speedquizpick = (rm.opts && rm.opts.speedquizpick) || [];
	}

	enforceOptionConstraints();
	nextTick(() => {
		const middle = document.getElementById('Middle');
		if (middle && typeof (globalThis as any).expl === 'function') {
			const $ = (globalThis as any).jQuery || (globalThis as any).$;
			(globalThis as any).expl($ ? $(middle) : undefined);
		}
	});
}

function openInjPick() {
	const leg = store.getLegacy();
	if (leg.$data) leg.$data._roomInjeongChecked = Boolean(opts['injeong']);
	store.notifyDataChanged();
	store.showDialog('InjPickDiag', true);
}

function openSpeedquizPick() {
	store.notifyDataChanged();
	store.showDialog('SpeedquizPickDiag', true);
}

function submitRoom() {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const payloadOpts: Record<string, any> = {
		injpick: $data._injpick || [],
		speedquizpick: $data._speedquizpick || [],
	};
	for (const entry of optionEntries.value) {
		payloadOpts[entry.sid] = Boolean(opts[entry.sid]);
	}

	const packetType = $data.typeRoom || store.roomDialogType || 'enter';
	if (leg.send) {
		leg.send(packetType, {
			title: title.value.trim() || defaultTitlePlaceholder.value.trim(),
			password: password.value,
			limit: limit.value,
			mode: mode.value,
			round: round.value,
			time: timeMultiplier.value,
			db: db.value,
			rule: rule.value,
			opts: payloadOpts,
			pq: {
				order: pqOrder.value,
				wordlength: pqWordLength.value,
			},
		});
	}
	store.hideDialog('RoomDiag');
}
</script>
