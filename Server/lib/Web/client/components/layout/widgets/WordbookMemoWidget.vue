<template>
	<div class="kk-wordbook-memo" data-no-drag>
		<div class="kk-memo-head">
			<input
				v-model="title"
				type="text"
				class="kk-memo-title-input"
				maxlength="60"
				placeholder="메모 제목"
				@input="handlePersistMemo"
			/>
			<button
				v-if="content.length > 0"
				type="button"
				class="kk-memo-clear-btn"
				title="내용 비우기"
				@click="handleClearContent"
			>
				<i class="mgc_delete_2_line"></i>
			</button>
		</div>

		<textarea
			v-model="content"
			class="kk-memo-textarea"
			maxlength="4000"
			rows="4"
			placeholder="한방 단어, 공격 패턴, 암기할 어휘를 적어두세요 (자동 저장됨)"
			@input="handlePersistMemo"
		></textarea>

		<div class="kk-memo-footer">
			<span>{{ lineCount }}줄</span>
			<span>{{ content.length }} / 4000</span>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useLayoutStore } from '../../../stores/layoutStore';
import type { BlockEntity } from '../../../layout/layoutTypes';

const props = defineProps<{
	block: BlockEntity;
}>();

const layoutStore = useLayoutStore();

const title = ref<string>(
	typeof props.block.state.title === 'string' ? props.block.state.title : '메모'
);
const content = ref<string>(
	typeof props.block.state.content === 'string' ? props.block.state.content : ''
);

watch(
	() => props.block.state.title,
	(next) => {
		if (typeof next === 'string' && next !== title.value) {
			title.value = next;
		}
	}
);

watch(
	() => props.block.state.content,
	(next) => {
		if (typeof next === 'string' && next !== content.value) {
			content.value = next;
		}
	}
);

const lineCount = computed<number>(() => {
	if (!content.value) return 0;
	return content.value.split('\n').length;
});

function handlePersistMemo(): void {
	layoutStore.updateBlockState(props.block.id, {
		title: title.value.slice(0, 60),
		content: content.value.slice(0, 4000),
	});
}

function handleClearContent(): void {
	content.value = '';
	handlePersistMemo();
}
</script>
