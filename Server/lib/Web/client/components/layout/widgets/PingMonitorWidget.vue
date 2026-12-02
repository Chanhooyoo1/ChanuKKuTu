<template>
	<div class="kk-ping-monitor">
		<div class="kk-ping-metrics">
			<div class="kk-ping-primary">
				<span class="kk-ping-dot" :style="{ backgroundColor: statusColor }"></span>
				<span class="kk-ping-current">{{ currentPingLabel }}</span>
			</div>
			<div class="kk-ping-secondary">
				<span>FPS {{ currentFps }}</span>
				<span>·</span>
				<span>{{ frameTimeMs }}ms</span>
			</div>
		</div>

		<svg
			class="kk-ping-sparkline"
			viewBox="0 0 200 44"
			preserveAspectRatio="none"
			aria-label="서버 지연시간 추이 그래프"
		>
			<polyline
				v-if="sparklinePoints"
				:points="sparklinePoints"
				fill="none"
				:stroke="statusColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
		</svg>

		<div class="kk-ping-stats-row">
			<span>최소 {{ minPingLabel }}</span>
			<span>평균 {{ avgPingLabel }}</span>
			<span>최대 {{ maxPingLabel }}</span>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useDialogStore } from '../../../stores/dialogStore';
import type { BlockEntity } from '../../../layout/layoutTypes';

const props = defineProps<{
	block: BlockEntity;
}>();

const dialogStore = useDialogStore();

const samples = ref<number[]>([]);
const currentPing = ref<number | null>(null);
const currentFps = ref<number>(60);
const frameTimeMs = ref<string>('16.7');

let sampleIntervalId: number | null = null;
let fpsRafId: number | null = null;
let lastFrameTs = 0;
let frameCounter = 0;
let frameWindowStart = 0;

const historyLimit = computed<number>(() => {
	const raw = props.block.state.historyLength;
	if (typeof raw === 'number' && Number.isFinite(raw)) {
		return Math.max(10, Math.min(120, Math.round(raw)));
	}
	return 30;
});

const statusColor = computed<string>(() => {
	const ms = currentPing.value;
	if (ms === null) return '#9aa3af';
	if (ms < 80) return '#34d399';
	if (ms < 180) return '#ffb454';
	return '#f87171';
});

const currentPingLabel = computed<string>(() =>
	currentPing.value !== null ? `${Math.round(currentPing.value)}ms` : '-ms'
);

const minPingLabel = computed<string>(() => {
	if (samples.value.length === 0) return '-';
	return `${Math.round(Math.min(...samples.value))}ms`;
});

const maxPingLabel = computed<string>(() => {
	if (samples.value.length === 0) return '-';
	return `${Math.round(Math.max(...samples.value))}ms`;
});

const avgPingLabel = computed<string>(() => {
	if (samples.value.length === 0) return '-';
	const sum = samples.value.reduce((acc, v) => acc + v, 0);
	return `${Math.round(sum / samples.value.length)}ms`;
});

const sparklinePoints = computed<string>(() => {
	const list = samples.value;
	if (list.length < 2) return '';
	const maxVal = Math.max(100, ...list);
	const stepX = 200 / (list.length - 1);
	return list
		.map((val, idx) => {
			const x = (idx * stepX).toFixed(1);
			const norm = Math.max(0, Math.min(1, val / maxVal));
			const y = (40 - norm * 36).toFixed(1);
			return `${x},${y}`;
		})
		.join(' ');
});

function samplePing(): void {
	const leg = dialogStore.getLegacy();
	const rawMs = leg.$data?._pingMs;
	if (typeof rawMs === 'number' && Number.isFinite(rawMs) && rawMs >= 0) {
		currentPing.value = rawMs;
		const next = [...samples.value, rawMs];
		if (next.length > historyLimit.value) {
			next.splice(0, next.length - historyLimit.value);
		}
		samples.value = next;
	} else {
		currentPing.value = null;
	}
}

function tickFps(now: number): void {
	if (frameWindowStart === 0) {
		frameWindowStart = now;
		lastFrameTs = now;
	}
	frameCounter += 1;
	const dt = now - lastFrameTs;
	lastFrameTs = now;

	const elapsed = now - frameWindowStart;
	if (elapsed >= 1000) {
		const fps = Math.round((frameCounter * 1000) / elapsed);
		currentFps.value = Math.max(1, Math.min(240, fps));
		frameTimeMs.value = (dt > 0 && Number.isFinite(dt) ? dt : 1000 / Math.max(1, fps)).toFixed(1);
		frameCounter = 0;
		frameWindowStart = now;
	}

	fpsRafId = window.requestAnimationFrame(tickFps);
}

onMounted(() => {
	samplePing();
	sampleIntervalId = window.setInterval(samplePing, 1000);
	fpsRafId = window.requestAnimationFrame(tickFps);
});

onUnmounted(() => {
	if (sampleIntervalId !== null) {
		window.clearInterval(sampleIntervalId);
		sampleIntervalId = null;
	}
	if (fpsRafId !== null) {
		window.cancelAnimationFrame(fpsRafId);
		fpsRafId = null;
	}
});
</script>
