<template>
	<div
		class="MeBox Product"
		:style="{ display: visible ? 'grid' : 'none' }"
		@click="handleBoxClick"
	>
		<h5 class="product-title" v-html="t('Me')"></h5>
		<div class="product-body kk-me-modular-body">
			<InnerBoardHost panel-id="me" />
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useLayoutStore } from '../../stores/layoutStore';
import { useI18n } from '../../composables/useI18n';
import InnerBoardHost from '../layout/inner/InnerBoardHost.vue';

const store = useDialogStore();
const layoutStore = useLayoutStore();
const { t } = useI18n();

const visible = computed<boolean>(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	if ($data._replay || $data.practicing) return false;
	if ($data.place && ($data.room?.gaming || $data.resulting)) return false;
	return true;
});

function handleBoxClick(e: MouseEvent): void {
	if (layoutStore.editMode) return;
	const target = e.target;
	if (
		target instanceof Element &&
		target.closest('button, input, textarea, select, a, .kk-inner-toolbar, .kk-block-actions')
	) {
		return;
	}
	const leg = store.getLegacy();
	if (leg.$data?.id) {
		store.openProfile(leg.$data.id);
	}
}
</script>
