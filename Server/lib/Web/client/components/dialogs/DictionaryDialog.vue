<template>
	<BaseDialog id="DictionaryDiag" :width="400" :height="350" :title="t('dict')">
		<div class="dialog-bar">
			<h4>{{ t('wpHere') }}</h4>
			<input
				id="dict-input"
				v-model="word"
				style="width: 220px;"
				:placeholder="t('wpInput')"
				maxlength="200"
				@keydown.enter.prevent="searchWord"
			/>
			<select id="dict-db" v-model="db" style="width: 63px;">
				<option value="u">복합</option>
				<option value="g">기초</option>
				<option value="p">표준</option>
			</select>
		</div>
		<div
			id="dict-output"
			class="dialog-bar"
			style="height: 195px; overflow-y: scroll; color: #BBBBBB; background-color: #111111;"
			v-html="outputHtml"
		></div>
		<div class="dialog-bar tail-button">
			<button id="dict-search" :disabled="searching" @click="searchWord">
				{{ t('SEARCH') }}
			</button>
			<a href="/wordsearch" target="_blank">
				<button type="button">{{ t('WORDSEARCH') }}</button>
			</a>
			<a
				href="https://docs.google.com/forms/d/e/1FAIpQLSfBRionO-MAF2X2xQVFsXS4TwRD2RedCAscfVNPmWRnbMyZTA/viewform?usp=sharing&ouid=111471438091325030178"
				target="_blank"
			>
				<button type="button">추가 요청</button>
			</a>
		</div>
	</BaseDialog>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import BaseDialog from '../common/BaseDialog.vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';

const store = useDialogStore();
const { t } = useI18n();

const word = ref<string>('');
const db = ref<string>('u');
const searching = ref<boolean>(false);
const outputHtml = ref<string>('');

async function searchWord() {
	if (searching.value) return;
	const leg = store.getLegacy();
	const cleaned = word.value.replace(/[^\sa-zA-Zㄱ-ㅎ0-9가-힣]/g, '');
	const lang = /[ㄱ-ㅎ가-힣]/.test(cleaned) ? 'ko' : 'en';

	searching.value = true;
	outputHtml.value = t('searching');

	window.setTimeout(() => {
		searching.value = false;
	}, 500);

	if (cleaned.length < 1) {
		outputHtml.value = `404: ${t('wpFail_404')}`;
		return;
	}

	try {
		const res = await fetch(`/dict/${encodeURIComponent(cleaned)}?lang=${lang}&db=${db.value}`);
		const data = await res.json();
		if (data.error) {
			outputHtml.value = `${data.error}: ${t('wpFail_' + data.error)}`;
			return;
		}
		if (leg.processWord) {
			const $el = leg.processWord(data.word, data.mean, data.theme, (data.type || '').split(','));
			outputHtml.value = $el && $el.prop ? $el.prop('outerHTML') : String($el);
		} else {
			outputHtml.value = data.mean || '';
		}
	} catch (_e) {
		outputHtml.value = `404: ${t('wpFail_404')}`;
	}
}
</script>
