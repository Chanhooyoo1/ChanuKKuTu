<template>
	<BaseDialog id="InviteDiag" :width="300" :height="420" :title="t('invite')">
		<div class="invite-board" style="height: 355px; overflow-y: scroll;">
			<div
				v-for="u in lobbyUsers"
				:key="u.id"
				:id="'invite-item-' + u.id"
				class="invite-item users-item"
				:class="u.addonClasses"
				@click="inviteUser(u.id)"
			>
				<div
					class="jt-image users-image"
					:style="{ backgroundImage: `url('${u.image}')` }"
				></div>
				<div class="users-level" :style="u.levelStyle"></div>
				<div class="users-name">{{ u.name }}</div>
			</div>
		</div>
		<div class="dialog-bar tail-button">
			<button id="invite-robot" @click="inviteUser('AI')">{{ t('inviteRobot') }}</button>
		</div>
	</BaseDialog>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import BaseDialog from '../common/BaseDialog.vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';

const store = useDialogStore();
const { t } = useI18n();

function getLevelStyle(score: number) {
	const leg = store.getLegacy();
	const lv = (leg.getLevel ? leg.getLevel(score) : 1) - 1;
	const lX = (lv % 25) * -100;
	const lY = Math.floor(lv * 0.04) * -100;
	return {
		float: 'left',
		backgroundImage: "url('/img/kkutu/newlv.png')",
		backgroundPosition: `${lX}% ${lY}%`,
		backgroundSize: '2560%',
	};
}

function getAddonClasses(equip?: Record<string, any>) {
	if (!equip) return [];
	const cls: string[] = [];
	if (equip['NIK']) cls.push(`x-${equip['NIK']}`);
	if (equip['BDG'] === 'b1_gm') cls.push('x-gm');
	if (equip['BDG'] === 'b1_subgm') cls.push('x-subgm');
	return cls;
}

const lobbyUsers = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const users = $data.users || {};
	const list = Object.values(users).filter((o: any) => o && !o.robot && o.place === 0);

	if ($data.opts && $data.opts.su) {
		list.sort((a: any, b: any) => (b.data?.score || 0) - (a.data?.score || 0));
	}

	return list.map((o: any) => ({
		id: o.id,
		image: o.profile?.image || '',
		name: leg.getDisplayName ? leg.getDisplayName(o) : o.nickname || o.profile?.title || '',
		levelStyle: getLevelStyle(o.data?.score || 0),
		addonClasses: getAddonClasses(o.equip),
	}));
});

function inviteUser(id: string) {
	const leg = store.getLegacy();
	if (leg.requestInvite) {
		leg.requestInvite(id);
	}
}
</script>
