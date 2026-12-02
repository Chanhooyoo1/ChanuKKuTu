<template>
	<div
		class="ChatBox Product"
		:class="{ 'is-gaming': isGamingOrResulting }"
	>
		<h5 class="product-title" style="display: flex; align-items: center; justify-content: space-between;">
			<span ref="titleRef" style="display: inline-flex; align-items: center;"></span>
			<span
				v-if="pingInfo"
				class="chat-title-ping"
				:style="{
					display: 'inline-block',
					fontSize: '12px',
					fontWeight: 600,
					letterSpacing: 'normal',
					color: pingInfo.color,
				}"
			>{{ pingInfo.text }}</span>
		</h5>
		<div class="product-body">
			<div
				id="Chat"
				ref="chatElRef"
			></div>
			<input id="Talk" maxlength="400" />
			<button id="ChatBtn">{{ t('send') }}</button>
			<a
				id="ChatReportBtn"
				href="https://docs.google.com/forms/d/e/1FAIpQLSe22pJp4S-GOfJNIvO9xrPg2r-5JZqEZFcNoBtJDbzJpjIpuQ/viewform?usp=sharing&ouid=111471438091325030178"
				target="_blank"
				rel="noopener"
				title="유저 신고"
			>
				신고
			</a>
		</div>
	</div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';

const store = useDialogStore();
const { t } = useI18n();
const titleRef = ref<HTMLElement | null>(null);
const chatElRef = ref<HTMLElement | null>(null);

let chatResizeObserver: ResizeObserver | null = null;
let stickToBottom = true;

function handleChatScroll(): void {
	const el = chatElRef.value;
	if (!el) return;
	stickToBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
}

onMounted(() => {
	if (titleRef.value) {
		titleRef.value.innerHTML = t('Chat');
	}
	const chatEl = chatElRef.value;
	if (chatEl) {
		chatEl.addEventListener('scroll', handleChatScroll, { passive: true });
		if (typeof ResizeObserver !== 'undefined') {
			chatResizeObserver = new ResizeObserver(() => {
				if (stickToBottom && chatEl.isConnected) {
					chatEl.scrollTop = chatEl.scrollHeight;
				}
			});
			chatResizeObserver.observe(chatEl);
		}
	}
});

onUnmounted(() => {
	if (chatElRef.value) {
		chatElRef.value.removeEventListener('scroll', handleChatScroll);
	}
	if (chatResizeObserver) {
		chatResizeObserver.disconnect();
		chatResizeObserver = null;
	}
});

const isGamingOrResulting = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	if ($data._replay || $data.practicing) return true;
	return Boolean($data.place && ($data.room?.gaming || $data.resulting));
});

const pingInfo = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	let hidePing = Boolean($data.opts?.hp);
	if ($data.opts?.hp === undefined) {
		try {
			const saved = JSON.parse(localStorage.getItem('kkutu_settings') || 'null');
			hidePing = Boolean(saved?.hp);
		} catch (_e) {}
	}
	if (hidePing) return null;
	const ms = $data._pingMs;
	if (typeof ms !== 'number' || !isFinite(ms)) {
		return { text: '지연시간: -ms', color: '#9ca3af' };
	}
	const color = ms < 80 ? '#4ade80' : ms < 180 ? '#fbbf24' : '#f87171';
	return { text: `지연시간: ${ms}ms`, color };
});
</script>
