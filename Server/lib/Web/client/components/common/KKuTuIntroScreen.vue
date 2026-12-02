<template>
	<div id="Intro" ref="introRef">
		<img id="intro" src="/img/kkutu/intro.png" />
		<div v-if="!teardownDone" class="zz-blocks" aria-hidden="true" :style="`--cols:${ZZ_COLS}`">
			<i
				v-for="c in ZZ_COLS"
				:key="c"
				class="zz-block"
				:class="{ 'is-last': c === ZZ_COLS }"
				:style="`--o:${c - 1};--dir:${(c - 1) % 2 ? '100%' : '-100%'}`"
			></i>
		</div>
		<div v-if="!teardownDone" class="ld-stage">
			<div class="ld-logo">
				<img src="/img/kkutu/logo.png" alt="" />
			</div>
			<h1 class="ld-title">차누끄투</h1>
			<div class="ld-eyebrow">Rule the Words!</div>
			<div class="ld-spin"></div>
			<div id="intro-text">{{ t('LOADING') }}</div>
		</div>
		<div id="version">{{ versionText }}</div>
	</div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { useI18n } from '../../composables/useI18n';

const { t } = useI18n();
const ZZ_COLS = 10;

const introRef = ref<HTMLElement | null>(null);
const teardownDone = ref<boolean>(false);
const versionText = ref<string>('');
let mo: MutationObserver | null = null;

function teardown() {
	if (teardownDone.value) return;
	teardownDone.value = true;
	if (mo) {
		mo.disconnect();
		mo = null;
	}
	if (introRef.value) {
		introRef.value.removeEventListener('animationend', onAnimEnd);
		introRef.value.classList.add('zz-done');
	}
}

function onAnimEnd(e: AnimationEvent) {
	const target = e.target as HTMLElement | null;
	if (e.animationName === 'zz-exit' && target && target.classList.contains('is-last')) {
		teardown();
	}
}

onMounted(() => {
	const verEl = document.getElementById('INIT_VERSION');
	if (verEl && verEl.textContent) {
		versionText.value = verEl.textContent;
	}
	if (!introRef.value) return;
	introRef.value.addEventListener('animationend', onAnimEnd);
	if (window.MutationObserver) {
		mo = new MutationObserver(() => {
			if (introRef.value && introRef.value.style.display === 'none') {
				teardown();
			}
		});
		mo.observe(introRef.value, { attributes: true, attributeFilter: ['style'] });
	}
});

onUnmounted(() => {
	if (mo) mo.disconnect();
	if (introRef.value) {
		introRef.value.removeEventListener('animationend', onAnimEnd);
	}
});
</script>
