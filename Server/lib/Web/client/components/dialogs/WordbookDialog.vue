<template>
	<BaseDialog id="WordbookDiag" :width="400" :height="350" :title="t('wordbook_title')" @open="onOpen">
		<textarea
			ref="areaRef"
			id="wordbook-input"
			v-model="content"
			:placeholder="t('wordbook_placeholder')"
			:maxlength="MAX_LENGTH"
			spellcheck="false"
			@input="onInput"
			@blur="flush"
			@keydown.stop
			@keyup.stop
			@keypress.stop
		></textarea>
		<div class="dialog-bar wordbook-bar">
			<span id="wordbook-status">{{ statusText }}</span>
			<button id="wordbook-clear" type="button" style="width: 80px;" @click="clearAll">
				{{ t('wordbook_clear') }}
			</button>
		</div>
	</BaseDialog>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue';
import BaseDialog from '../common/BaseDialog.vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';

const STORAGE_KEY = 'kkutu_wordbook';
const MAX_LENGTH = 20000;
const SAVE_DELAY = 400;

const store = useDialogStore();
const { t } = useI18n();

const areaRef = ref<HTMLTextAreaElement | null>(null);
const content = ref<string>('');
const statusText = ref<string>('');
let saveTimer: number | null = null;

function load() {
	try {
		return localStorage.getItem(STORAGE_KEY) || '';
	} catch (_e) {
		return '';
	}
}

function save(text: string) {
	try {
		localStorage.setItem(STORAGE_KEY, text);
		return true;
	} catch (_e) {
		return false;
	}
}

function updateCount() {
	statusText.value = `${content.value.length} / ${MAX_LENGTH}자`;
}

function flush() {
	if (saveTimer) {
		window.clearTimeout(saveTimer);
		saveTimer = null;
	}
	if (save(content.value)) {
		updateCount();
	} else {
		statusText.value = '저장 실패: 브라우저 저장소를 사용할 수 없습니다.';
	}
}

function onInput() {
	statusText.value = '저장 중...';
	if (saveTimer) window.clearTimeout(saveTimer);
	saveTimer = window.setTimeout(flush, SAVE_DELAY);
}

function clearAll() {
	if (!content.value) return;
	if (!window.confirm('단어장 내용을 모두 지울까요?')) return;
	content.value = '';
	flush();
	areaRef.value?.focus();
}

function onOpen() {
	nextTick(() => {
		areaRef.value?.focus();
	});
}

function onStorage(e: StorageEvent) {
	if (e.key === STORAGE_KEY && document.activeElement !== areaRef.value) {
		content.value = e.newValue || '';
		updateCount();
	}
}

onMounted(() => {
	content.value = load();
	updateCount();
	const btn = document.getElementById('WordbookBtn');
	if (btn) {
		btn.addEventListener('click', (e) => {
			e.stopImmediatePropagation();
			store.showDialog('WordbookDiag');
		});
	}
	window.addEventListener('beforeunload', flush);
	window.addEventListener('pagehide', flush);
	window.addEventListener('storage', onStorage);
});

onUnmounted(() => {
	window.removeEventListener('beforeunload', flush);
	window.removeEventListener('pagehide', flush);
	window.removeEventListener('storage', onStorage);
});
</script>
