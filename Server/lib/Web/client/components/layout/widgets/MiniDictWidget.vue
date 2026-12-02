<template>
	<div class="kk-mini-dict" data-no-drag>
		<form class="kk-mini-dict-form" @submit.prevent="searchWord">
			<input
				v-model="query"
				type="text"
				class="kk-mini-dict-input"
				maxlength="100"
				:placeholder="t('wpInput') || '단어 또는 초성 검색'"
			/>
			<select v-model="db" class="kk-mini-dict-select" aria-label="사전 종류">
				<option value="u">복합</option>
				<option value="g">기초</option>
				<option value="p">표준</option>
			</select>
			<button
				type="submit"
				class="kk-mini-dict-btn"
				:disabled="searching"
			>
				{{ searching ? '...' : '검색' }}
			</button>
		</form>

		<div class="kk-mini-dict-output" v-html="outputHtml"></div>
	</div>
</template>

<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue';
import { useDialogStore } from '../../../stores/dialogStore';
import { useLayoutStore } from '../../../stores/layoutStore';
import { useI18n } from '../../../composables/useI18n';
import type { BlockEntity } from '../../../layout/layoutTypes';

const props = defineProps<{
	block: BlockEntity;
}>();

const dialogStore = useDialogStore();
const layoutStore = useLayoutStore();
const { t } = useI18n();

const query = ref<string>(
	typeof props.block.state.lastQuery === 'string' ? props.block.state.lastQuery : ''
);
const db = ref<'u' | 'g' | 'p'>('u');
const searching = ref<boolean>(false);
const outputHtml = ref<string>(
	'<span class="kk-mini-dict-placeholder">단어를 입력하고 Enter를 누르세요.</span>'
);

let activeAbort: AbortController | null = null;
let cooldownTimerId: number | null = null;

watch(
	() => props.block.state.lastQuery,
	(next) => {
		if (typeof next === 'string' && next !== query.value) {
			query.value = next;
		}
	}
);

async function searchWord(): Promise<void> {
	if (searching.value) return;

	const cleaned = query.value.replace(/[^\sa-zA-Zㄱ-ㅎ0-9가-힣]/g, '').trim();
	const lang: 'ko' | 'en' = /[ㄱ-ㅎ가-힣]/.test(cleaned) ? 'ko' : 'en';

	layoutStore.updateBlockState(props.block.id, {
		lastQuery: cleaned.slice(0, 100),
		lang,
	});

	if (cleaned.length < 1) {
		outputHtml.value = `404: ${t('wpFail_404') || '단어를 입력해 주세요.'}`;
		return;
	}

	if (activeAbort) {
		activeAbort.abort();
	}
	const controller = new AbortController();
	activeAbort = controller;

	searching.value = true;
	outputHtml.value = t('searching') || '검색 중...';

	if (cooldownTimerId !== null) {
		window.clearTimeout(cooldownTimerId);
	}
	cooldownTimerId = window.setTimeout(() => {
		cooldownTimerId = null;
		searching.value = false;
	}, 450);

	try {
		const res = await fetch(
			`/dict/${encodeURIComponent(cleaned)}?lang=${lang}&db=${db.value}`,
			{ signal: controller.signal }
		);
		if (!res.ok) {
			outputHtml.value = `${res.status}: ${t('wpFail_404') || '검색 실패'}`;
			return;
		}
		const data: Record<string, unknown> = await res.json();
		if (controller.signal.aborted) return;

		if (data.error) {
			const errKey = `wpFail_${String(data.error)}`;
			outputHtml.value = `${String(data.error)}: ${t(errKey) || '결과 없음'}`;
			return;
		}

		const leg = dialogStore.getLegacy();
		if (typeof leg.processWord === 'function') {
			const typeStr = typeof data.type === 'string' ? data.type : '';
			const $el = leg.processWord(data.word, data.mean, data.theme, typeStr.split(','));
			outputHtml.value =
				$el && typeof $el.prop === 'function' ? String($el.prop('outerHTML')) : String($el);
		} else {
			outputHtml.value = typeof data.mean === 'string' ? data.mean : '';
		}
	} catch (err: unknown) {
		if (err instanceof DOMException && err.name === 'AbortError') return;
		outputHtml.value = `404: ${t('wpFail_404') || '검색 결과를 찾을 수 없습니다.'}`;
	} finally {
		if (activeAbort === controller) {
			activeAbort = null;
		}
	}
}

onUnmounted(() => {
	if (activeAbort) {
		activeAbort.abort();
		activeAbort = null;
	}
	if (cooldownTimerId !== null) {
		window.clearTimeout(cooldownTimerId);
		cooldownTimerId = null;
	}
});
</script>
