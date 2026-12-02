<template>
	<div class="kk-system-log" data-no-drag>
		<div class="kk-syslog-head">
			<span class="kk-syslog-count">로그 {{ entries.length }}건</span>
			<button
				type="button"
				class="kk-syslog-clear-btn"
				:disabled="entries.length === 0"
				@click="clearEntries"
			>
				비우기
			</button>
		</div>

		<div ref="listRef" class="kk-syslog-list">
			<div v-if="entries.length === 0" class="kk-syslog-empty">
				수신된 방 입퇴장·시스템 알림이 여기에 기록됩니다.
			</div>
			<div
				v-for="entry in entries"
				:key="entry.id"
				class="kk-syslog-row"
				:class="'is-' + entry.level"
			>
				<span class="kk-syslog-time">{{ entry.time }}</span>
				<span class="kk-syslog-msg">{{ entry.message }}</span>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { useDialogStore } from '../../../stores/dialogStore';
import type { BlockEntity } from '../../../layout/layoutTypes';

interface SysLogEntry {
	id: number;
	time: string;
	level: 'info' | 'room' | 'notice';
	message: string;
}

const props = defineProps<{
	block: BlockEntity;
}>();

const dialogStore = useDialogStore();
const listRef = ref<HTMLElement | null>(null);
const entries = ref<SysLogEntry[]>([]);

let nextEntryId = 1;
let chatObserver: MutationObserver | null = null;
let prevPlace: string | number | null = null;
let prevGaming = false;

const maxEntries = computed<number>(() => {
	const raw = props.block.state.maxEntries;
	if (typeof raw === 'number' && Number.isFinite(raw)) {
		return Math.max(10, Math.min(200, Math.round(raw)));
	}
	return 50;
});

function formatNow(): string {
	const d = new Date();
	const pad = (n: number): string => String(n).padStart(2, '0');
	return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function pushEntry(level: SysLogEntry['level'], message: string): void {
	const cleaned = message.trim();
	if (!cleaned) return;
	const next: SysLogEntry[] = [
		...entries.value,
		{
			id: nextEntryId++,
			time: formatNow(),
			level,
			message: cleaned,
		},
	];
	if (next.length > maxEntries.value) {
		next.splice(0, next.length - maxEntries.value);
	}
	entries.value = next;
	void nextTick(() => {
		if (listRef.value && listRef.value.isConnected) {
			listRef.value.scrollTop = listRef.value.scrollHeight;
		}
	});
}

function clearEntries(): void {
	entries.value = [];
}

watch(
	() => dialogStore.dataVersion,
	() => {
		const leg = dialogStore.getLegacy();
		const $data = leg.$data || {};
		const curPlace = $data.place ?? null;
		const curGaming = Boolean($data.room?.gaming);

		if (curPlace !== prevPlace) {
			if (curPlace) {
				const roomTitle = $data.room?.title ? ` (${String($data.room.title)})` : '';
				pushEntry('room', `${String(curPlace)}번 방에 입장했습니다${roomTitle}`);
			} else if (prevPlace !== null) {
				pushEntry('room', '로비로 이동했습니다.');
			}
			prevPlace = curPlace;
		}
		if (curGaming !== prevGaming) {
			if (curGaming) {
				pushEntry('info', '게임이 시작되었습니다.');
			} else if (prevGaming) {
				pushEntry('info', '게임이 종료되었습니다.');
			}
			prevGaming = curGaming;
		}
	}
);

onMounted(() => {
	const leg = dialogStore.getLegacy();
	const $data = leg.$data || {};
	prevPlace = $data.place ?? null;
	prevGaming = Boolean($data.room?.gaming);

	const chatEl = document.getElementById('Chat');
	if (chatEl && typeof MutationObserver !== 'undefined') {
		chatObserver = new MutationObserver((mutations) => {
			for (const m of mutations) {
				for (let i = 0; i < m.addedNodes.length; i++) {
					const node = m.addedNodes[i];
					if (!(node instanceof HTMLElement)) continue;
					const isNotice =
						node.classList.contains('chat-notice') ||
						node.querySelector('.chat-notice-head') !== null ||
						node.classList.contains('chat-system');
					if (!isNotice) continue;
					const body =
						node.querySelector('.chat-body')?.textContent ||
						node.textContent ||
						'';
					if (body.trim()) {
						pushEntry('notice', body);
					}
				}
			}
		});
		chatObserver.observe(chatEl, { childList: true });
	}
});

onUnmounted(() => {
	if (chatObserver) {
		chatObserver.disconnect();
		chatObserver = null;
	}
});
</script>
