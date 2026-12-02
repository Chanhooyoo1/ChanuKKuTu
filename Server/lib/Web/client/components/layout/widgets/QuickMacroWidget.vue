<template>
	<div class="kk-quick-macro" data-no-drag>
		<div class="kk-macro-grid">
			<div
				v-for="item in macros"
				:key="item.id"
				class="kk-macro-chip"
			>
				<button
					type="button"
					class="kk-macro-trigger-btn"
					:title="item.text"
					@click="triggerMacro(item.text)"
				>
					{{ item.label }}
				</button>
				<button
					v-if="editingMacros"
					type="button"
					class="kk-macro-del-btn"
					title="매크로 삭제"
					@click="removeMacro(item.id)"
				>
					<i class="mgc_close_line"></i>
				</button>
			</div>
		</div>

		<form
			v-if="editingMacros"
			class="kk-macro-add-form"
			@submit.prevent="addMacro"
		>
			<input
				v-model="draftLabel"
				type="text"
				class="kk-macro-input is-label"
				maxlength="20"
				placeholder="버튼 이름"
			/>
			<input
				v-model="draftText"
				type="text"
				class="kk-macro-input is-text"
				maxlength="200"
				placeholder="입력할 채팅 문구"
			/>
			<button type="submit" class="kk-macro-save-btn">추가</button>
		</form>

		<div class="kk-macro-footer">
			<label class="kk-macro-autosend">
				<input
					type="checkbox"
					:checked="autoSend"
					@change="toggleAutoSend"
				/>
				<span>클릭 시 바로 전송</span>
			</label>
			<button
				type="button"
				class="kk-macro-edit-toggle"
				@click="editingMacros = !editingMacros"
			>
				{{ editingMacros ? '완료' : '편집' }}
			</button>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useLayoutStore } from '../../../stores/layoutStore';
import type { BlockEntity, JsonObject } from '../../../layout/layoutTypes';

interface MacroEntry {
	id: string;
	label: string;
	text: string;
}

const props = defineProps<{
	block: BlockEntity;
}>();

const layoutStore = useLayoutStore();

const editingMacros = ref<boolean>(false);
const draftLabel = ref<string>('');
const draftText = ref<string>('');

const autoSend = computed<boolean>(() => Boolean(props.block.state.autoSend));

const macros = computed<MacroEntry[]>(() => {
	const raw = props.block.state.macros;
	if (!Array.isArray(raw)) return [];
	const out: MacroEntry[] = [];
	for (const entry of raw) {
		if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) continue;
		const rec = entry as Record<string, unknown>;
		if (typeof rec.id === 'string' && typeof rec.label === 'string' && typeof rec.text === 'string') {
			out.push({ id: rec.id, label: rec.label, text: rec.text });
		}
	}
	return out;
});

function persistMacros(nextList: MacroEntry[], nextAutoSend: boolean): void {
	const serialized: JsonObject[] = nextList.map((m) => ({
		id: m.id,
		label: m.label,
		text: m.text,
	}));
	layoutStore.updateBlockState(props.block.id, {
		autoSend: nextAutoSend,
		macros: serialized,
	});
}

function toggleAutoSend(e: Event): void {
	const checked = (e.target as HTMLInputElement).checked;
	persistMacros(macros.value, checked);
}

function addMacro(): void {
	const text = draftText.value.trim();
	if (!text) return;
	const label = draftLabel.value.trim() || text.slice(0, 8);
	const next: MacroEntry[] = [
		...macros.value,
		{
			id: `m_${Date.now().toString(36)}`,
			label: label.slice(0, 20),
			text: text.slice(0, 200),
		},
	].slice(0, 16);
	persistMacros(next, autoSend.value);
	draftLabel.value = '';
	draftText.value = '';
}

function removeMacro(id: string): void {
	const next = macros.value.filter((m) => m.id !== id);
	persistMacros(next, autoSend.value);
}

function triggerMacro(text: string): void {
	const talkInput = document.getElementById('Talk') as HTMLInputElement | null;
	if (!talkInput) return;
	talkInput.value = text;
	talkInput.dispatchEvent(new Event('input', { bubbles: true }));
	if (autoSend.value) {
		const sendBtn = document.getElementById('ChatBtn') as HTMLButtonElement | null;
		if (sendBtn) {
			sendBtn.click();
			return;
		}
	}
	talkInput.focus();
}
</script>
