<template>
	<div class="UserListBox Product" :style="{ display: visible ? 'block' : 'none' }">
		<h5 class="product-title" v-html="titleHtml"></h5>
		<div class="product-body">
			<div
				v-for="u in userList"
				:key="u.id"
				:id="'users-item-' + u.id"
				class="users-item"
				:class="u.addonClasses"
				@click="openProfile(u.id)"
			>
				<div
					class="jt-image users-image"
					:style="{ backgroundImage: `url('${u.image}')` }"
				></div>
				<div class="users-level" :style="u.levelStyle"></div>
				<div class="users-name ellipse">{{ u.name }}</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';

const store = useDialogStore();
const { t } = useI18n();

const visible = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	if ($data._replay || $data.practicing) return false;
	return !$data.place;
});

function getAddonClasses(equip?: Record<string, any>) {
	if (!equip) return [];
	const cls: string[] = [];
	if (equip['NIK']) cls.push(`x-${equip['NIK']}`);
	if (equip['BDG'] === 'b1_gm') cls.push('x-gm');
	if (equip['BDG'] === 'b1_subgm') cls.push('x-subgm');
	return cls;
}

const userList = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const users = $data.users || {};
	const list = Object.values(users).filter((o: any) => o && !o.robot);

	if ($data.opts && $data.opts.su) {
		list.sort((a: any, b: any) => (b.data?.score || 0) - (a.data?.score || 0));
	}

	return list.map((o: any) => {
		const score = o.data?.score || 0;
		const lv = (leg.getLevel ? leg.getLevel(score) : 1) - 1;
		const lX = (lv % 25) * -100;
		const lY = Math.floor(lv * 0.04) * -100;

		return {
			id: o.id,
			image: o.profile?.image || '',
			name: leg.getDisplayName ? leg.getDisplayName(o) : o.nickname || o.profile?.title || '',
			addonClasses: getAddonClasses(o.equip),
			levelStyle: {
				float: 'left',
				backgroundImage: "url('/img/kkutu/newlv.png')",
				backgroundPosition: `${lX}% ${lY}%`,
				backgroundSize: '2560%',
			},
		};
	});
});

const titleHtml = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const L = (globalThis as any).L || {};
	const serverName = t('server_' + $data.server);
	const baseTitle = String(L['UserList'] || '').replace('FA{users}', '');
	return `<i class='fa fa-users'></i>&lt;<b>${serverName}</b>&gt; ${baseTitle} [${userList.value.length}${t('MN')}]`;
});

function openProfile(id: string) {
	store.openProfile(id);
}
</script>
