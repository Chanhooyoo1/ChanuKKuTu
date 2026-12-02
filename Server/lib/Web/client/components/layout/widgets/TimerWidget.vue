<template>
	<div class="kk-timer-widget" :class="{ 'is-finished': isFinished }" data-no-drag>
		<div class="kk-timer-mode-row">
			<button
				type="button"
				class="kk-timer-mode-btn"
				:class="{ 'is-active': mode === 'countdown' }"
				@click="setMode('countdown')"
			>
				타이머
			</button>
			<button
				type="button"
				class="kk-timer-mode-btn"
				:class="{ 'is-active': mode === 'stopwatch' }"
				@click="setMode('stopwatch')"
			>
				스톱워치
			</button>
		</div>

		<div class="kk-timer-display">{{ formattedTime }}</div>

		<div v-if="mode === 'countdown' && !running" class="kk-timer-presets">
			<button
				v-for="sec in [30, 60, 180, 300]"
				:key="sec"
				type="button"
				class="kk-timer-preset-btn"
				:class="{ 'is-active': presetSeconds === sec }"
				@click="selectPreset(sec)"
			>
				{{ sec >= 60 ? `${sec / 60}분` : `${sec}초` }}
			</button>
		</div>

		<div class="kk-timer-controls">
			<button
				type="button"
				class="kk-timer-ctrl-btn is-main"
				@click="toggleRun"
			>
				{{ running ? '일시정지' : '시작' }}
			</button>
			<button
				type="button"
				class="kk-timer-ctrl-btn"
				@click="resetTimer"
			>
				초기화
			</button>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue';
import { useLayoutStore } from '../../../stores/layoutStore';
import type { BlockEntity } from '../../../layout/layoutTypes';

const props = defineProps<{
	block: BlockEntity;
}>();

const layoutStore = useLayoutStore();

const mode = ref<'countdown' | 'stopwatch'>(
	props.block.state.mode === 'stopwatch' ? 'stopwatch' : 'countdown'
);
const presetSeconds = ref<number>(
	typeof props.block.state.presetSeconds === 'number' &&
		Number.isFinite(props.block.state.presetSeconds)
		? Math.max(5, Math.min(3600, Math.round(props.block.state.presetSeconds)))
		: 60
);

const elapsedMs = ref<number>(0);
const running = ref<boolean>(false);
const isFinished = ref<boolean>(false);

let tickTimerId: number | null = null;
let lastTickTs = 0;

const displayMs = computed<number>(() => {
	if (mode.value === 'stopwatch') return elapsedMs.value;
	return Math.max(0, presetSeconds.value * 1000 - elapsedMs.value);
});

const formattedTime = computed<string>(() => {
	const totalTenths = Math.floor(displayMs.value / 100);
	const tenths = totalTenths % 10;
	const totalSec = Math.floor(totalTenths / 10);
	const mins = Math.floor(totalSec / 60);
	const secs = totalSec % 60;
	const pad = (n: number): string => String(n).padStart(2, '0');
	return `${pad(mins)}:${pad(secs)}.${tenths}`;
});

function stopInterval(): void {
	if (tickTimerId !== null) {
		window.clearInterval(tickTimerId);
		tickTimerId = null;
	}
	running.value = false;
}

function toggleRun(): void {
	if (running.value) {
		stopInterval();
		return;
	}
	if (mode.value === 'countdown' && displayMs.value <= 0) {
		elapsedMs.value = 0;
	}
	isFinished.value = false;
	running.value = true;
	lastTickTs = performance.now();
	tickTimerId = window.setInterval(() => {
		const now = performance.now();
		const delta = Math.max(0, now - lastTickTs);
		lastTickTs = now;
		elapsedMs.value += delta;
		if (mode.value === 'countdown' && elapsedMs.value >= presetSeconds.value * 1000) {
			elapsedMs.value = presetSeconds.value * 1000;
			isFinished.value = true;
			stopInterval();
		}
	}, 100);
}

function resetTimer(): void {
	stopInterval();
	elapsedMs.value = 0;
	isFinished.value = false;
}

function setMode(nextMode: 'countdown' | 'stopwatch'): void {
	if (mode.value === nextMode) return;
	resetTimer();
	mode.value = nextMode;
	layoutStore.updateBlockState(props.block.id, {
		mode: nextMode,
		presetSeconds: presetSeconds.value,
	});
}

function selectPreset(sec: number): void {
	presetSeconds.value = sec;
	elapsedMs.value = 0;
	isFinished.value = false;
	layoutStore.updateBlockState(props.block.id, {
		mode: mode.value,
		presetSeconds: sec,
	});
}

onUnmounted(() => {
	stopInterval();
});
</script>
