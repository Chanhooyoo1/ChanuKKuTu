<template>
	<BaseDialog id="ReplayDiag" :width="300" :height="300" :title="t('replay')" @open="onOpen">
		<input
			ref="fileInput"
			id="replay-file"
			type="file"
			style="width: 288px;"
			accept=".lkt"
			@change="onFileChange"
		/>
		<div class="dialog-bar">
			<h4>{{ t('replayDate') }}</h4>
			<h4 id="replay-date" class="dialog-bar-value">{{ replayDate }}</h4>
			<h4>{{ t('VERSION') }}</h4>
			<h4 id="replay-version" class="dialog-bar-value">{{ replayVersion }}</h4>
		</div>
		<div class="dialog-bar">
			<h4>{{ t('replayPlayers') }}</h4>
			<h4 id="replay-players" class="dialog-bar-value">
				<template v-if="players.length">
					<div
						v-for="p in players"
						:key="p.id"
						class="replay-player-bar ellipse"
						:style="{ fontWeight: p.isMe ? 'bold' : 'normal' }"
					>
						<div class="users-level" :style="p.levelStyle"></div>
						{{ p.title }}
					</div>
				</template>
				<template v-else>-</template>
			</h4>
		</div>
		<div class="dialog-bar tail-button">
			<button id="replay-view" :disabled="!canView" @click="startView">
				{{ t('replayView') }}
			</button>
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

const fileInput = ref<HTMLInputElement | null>(null);
const replayDate = ref<string>('-');
const replayVersion = ref<string>('-');
const players = ref<any[]>([]);
const canView = ref<boolean>(false);

function onOpen() {
	if (fileInput.value && fileInput.value.files && fileInput.value.files[0]) {
		loadFile(fileInput.value.files[0]);
	} else {
		canView.value = false;
	}
}

function onFileChange(e: Event) {
	const target = e.target as HTMLInputElement;
	const file = target.files && target.files[0];
	if (!file) {
		replayDate.value = '-';
		replayVersion.value = '-';
		players.value = [];
		canView.value = false;
		return;
	}
	loadFile(file);
}

function loadFile(file: File) {
	const leg = store.getLegacy();
	const reader = new FileReader();
	replayDate.value = '-';
	replayVersion.value = '-';
	players.value = [];
	canView.value = false;
	leg.$rec = false;

	reader.onload = (ev) => {
		try {
			const data = JSON.parse(String((ev.target as FileReader).result));
			replayDate.value = new Date(data.time).toLocaleString();
			replayVersion.value = data.version || '-';
			players.value = (data.players || []).map((u: any) => {
				const score = u.data?.score || 0;
				const lv = (leg.getLevel ? leg.getLevel(score) : 1) - 1;
				const lX = (lv % 25) * -100;
				const lY = Math.floor(lv * 0.04) * -100;
				return {
					id: u.id,
					title: u.title,
					isMe: u.id === data.me,
					levelStyle: {
						float: 'left',
						backgroundImage: "url('/img/kkutu/newlv.png')",
						backgroundPosition: `${lX}% ${lY}%`,
						backgroundSize: '2560%',
					},
				};
			});
			leg.$rec = data;
			canView.value = true;
		} catch (ex) {
			console.warn(ex);
			store.showAlert(t('replayError'));
		}
	};
	reader.readAsText(file);
}

function startView() {
	const leg = store.getLegacy();
	if (leg.replayReady) {
		store.hideDialog('ReplayDiag');
		leg.replayReady();
	}
}
</script>
