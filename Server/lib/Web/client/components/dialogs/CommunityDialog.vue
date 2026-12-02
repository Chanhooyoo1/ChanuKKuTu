<template>
	<BaseDialog id="CommunityDiag" :width="300" :height="300" :title="dialogTitle">
		<div class="dialog-bar" style="height: 270px; overflow-y: scroll;">
			<div id="comm-friends">
				<div
					v-for="fr in friendList"
					:key="fr.id"
					:id="'cfi-' + fr.id"
					class="cf-item"
				>
					<div class="cfi-status" :class="'cfi-stat-' + (fr.online ? 'on' : 'off')"></div>
					<div class="cfi-server" v-html="fr.serverText"></div>
					<div class="cfi-name ellipse" v-html="fr.name"></div>
					<div class="cfi-memo ellipse">{{ fr.memo }}</div>
					<div class="cfi-menu">
						<i class="fa fa-pencil" @click="editMemo(fr)"></i>
						<i class="fa fa-remove" @click="removeFriend(fr)"></i>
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

interface FriendEntry {
	id: string;
	memo: string;
	online: boolean;
	serverText: string;
	name: string;
}

const friendList = computed<FriendEntry[]>(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const friends = $data.friends || {};
	const _friends = $data._friends || {};
	const users = $data.users || {};

	return Object.keys(friends).map((id) => {
		const memo = friends[id];
		const o = _friends[id] || {};
		const p = (users[id] || {}).profile;
		return {
			id,
			memo,
			online: Boolean(o.server),
			serverText: o.server ? t('server_' + o.server) : '-',
			name: p ? p.title || p.name : t('hidden'),
		};
	});
});

const dialogTitle = computed(() => `${t('communityText')} (${friendList.value.length} / 100)`);

function editMemo(fr: FriendEntry) {
	const leg = store.getLegacy();
	const memo = prompt(t('friendEditMemo'), fr.memo);
	if (!memo) return;
	if (leg.send) leg.send('friendEdit', { id: fr.id, memo }, true);
}

function removeFriend(fr: FriendEntry) {
	const leg = store.getLegacy();
	if (fr.online) {
		if (leg.fail) leg.fail(455);
		return;
	}
	store.showConfirm(`${fr.memo}(#${fr.id.substr(0, 5)})\n${t('friendSureRemove')}`, () => {
		if (leg.send) leg.send('friendRemove', { id: fr.id }, true);
	});
}
</script>
