<template>
	<div class="kk-session-tracker">
		<div class="kk-session-grid">
			<div class="kk-session-metric">
				<span class="kk-session-label">세션 승리</span>
				<strong class="kk-session-val" :class="{ 'is-positive': deltaWins > 0 }">
					{{ formatSigned(deltaWins, '승') }}
				</strong>
			</div>
			<div class="kk-session-metric">
				<span class="kk-session-label">획득 경험치</span>
				<strong class="kk-session-val" :class="{ 'is-positive': deltaScore > 0 }">
					{{ formatSigned(deltaScore, 'EXP') }}
				</strong>
			</div>
			<div class="kk-session-metric">
				<span class="kk-session-label">재화 변화</span>
				<strong
					class="kk-session-val"
					:class="{
						'is-positive': deltaMoney > 0,
						'is-negative': deltaMoney < 0,
					}"
				>
					{{ formatSigned(deltaMoney, 'P') }}
				</strong>
			</div>
		</div>

		<div class="kk-session-footer" data-no-drag>
			<span v-if="showElapsed" class="kk-session-elapsed">
				<i class="mgc_time_line"></i>
				{{ elapsedLabel }}
			</span>
			<button
				type="button"
				class="kk-session-reset-btn"
				title="현재 시점 기준으로 세션 집계 초기화"
				@click="resetBaseline"
			>
				<i class="mgc_refresh_2_line"></i>
				기준 리셋
			</button>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useMeProfileData } from '../../../composables/useMeProfileData';
import type { BlockEntity } from '../../../layout/layoutTypes';

const props = defineProps<{
	block: BlockEntity;
}>();

const { me } = useMeProfileData();

const baselineCaptured = ref<boolean>(false);
const baseWins = ref<number>(0);
const baseScore = ref<number>(0);
const baseMoney = ref<number>(0);
const startedAt = ref<number>(Date.now());
const nowTs = ref<number>(Date.now());

let elapsedTimerId: number | null = null;

const showElapsed = computed<boolean>(() => props.block.state.showElapsed !== false);

function captureBaselineIfReady(): void {
	if (baselineCaptured.value) return;
	if (!me.value.name && me.value.score === 0 && me.value.money === 0) return;
	baseWins.value = me.value.totalWins;
	baseScore.value = me.value.score;
	baseMoney.value = me.value.money;
	startedAt.value = Date.now();
	baselineCaptured.value = true;
}

function resetBaseline(): void {
	baseWins.value = me.value.totalWins;
	baseScore.value = me.value.score;
	baseMoney.value = me.value.money;
	startedAt.value = Date.now();
	nowTs.value = Date.now();
	baselineCaptured.value = true;
}

watch(
	() => [me.value.name, me.value.score, me.value.money, me.value.totalWins],
	() => {
		captureBaselineIfReady();
	},
	{ immediate: true }
);

const deltaWins = computed<number>(() =>
	baselineCaptured.value ? me.value.totalWins - baseWins.value : 0
);
const deltaScore = computed<number>(() =>
	baselineCaptured.value ? me.value.score - baseScore.value : 0
);
const deltaMoney = computed<number>(() =>
	baselineCaptured.value ? me.value.money - baseMoney.value : 0
);

const elapsedLabel = computed<string>(() => {
	const totalSec = Math.max(0, Math.floor((nowTs.value - startedAt.value) / 1000));
	const hrs = Math.floor(totalSec / 3600);
	const mins = Math.floor((totalSec % 3600) / 60);
	const secs = totalSec % 60;
	const pad = (n: number): string => String(n).padStart(2, '0');
	return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
});

function formatSigned(val: number, unit: string): string {
	const sign = val > 0 ? '+' : '';
	return `${sign}${val.toLocaleString()} ${unit}`;
}

onMounted(() => {
	captureBaselineIfReady();
	elapsedTimerId = window.setInterval(() => {
		nowTs.value = Date.now();
	}, 1000);
});

onUnmounted(() => {
	if (elapsedTimerId !== null) {
		window.clearInterval(elapsedTimerId);
		elapsedTimerId = null;
	}
});
</script>
