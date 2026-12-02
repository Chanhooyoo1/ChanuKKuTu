<template>
	<BaseDialog id="BlacklistDiag" :width="300" :height="300" :title="dialogTitle">
		<div class="dialog-bar" style="height: 270px; overflow-y: scroll;">
			<div id="blacklist-items">
				<div v-for="item in items" :key="item.name" class="blacklist-item">
					<div class="blacklist-name ellipse">{{ item.displayName }}</div>
					<div class="blacklist-menu">
						<i class="fa fa-remove" @click="removeItem(item)"></i>
					</div>
				</div>
			</div>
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

interface BlacklistEntry {
	name: string;
	displayName: string;
}

const items = computed<BlacklistEntry[]>(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const shut = $data._shut || {};
	const users = $data.users || {};
	const list: BlacklistEntry[] = [];

	for (const name of Object.keys(shut)) {
		const userInfo = users[name];
		const displayId = userInfo && userInfo.id ? userInfo.id : '';
		let displayName =
			userInfo && userInfo.profile ? userInfo.profile.title || userInfo.profile.name : name;
		if (displayId) {
			displayName += ` (${displayId})`;
		}
		list.push({ name, displayName });
	}
	return list;
});

const dialogTitle = computed(() => `${t('blacklistText')} (${items.value.length} / 100)`);

function removeItem(item: BlacklistEntry) {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	store.showConfirm(`${item.displayName}${t('blacklistRemoveConfirm')}`, () => {
		if ($data._shut) {
			delete $data._shut[item.name];
			localStorage.setItem('_shut', JSON.stringify($data._shut));
		}
		if (leg.notice) leg.notice(item.name + t('userNShut'));
		store.notifyDataChanged();
	});
}
</script>
