<template>
	<KKuTuIntroScreen />
	<KKuTuMenuToolbar />
	<SettingDialog />
	<CommunityDialog />
	<BlacklistDialog />
	<LeaderboardDialog />
	<QuickDialog />
	<RoomDialog />
	<InjPickDialog />
	<SpeedquizPickDialog />
	<PracticeDialog />
	<DictionaryDialog />
	<WordbookDialog />
	<InviteDialog />
	<RoomInfoDialog />
	<ProfileDialog />
	<KickVoteDialog />
	<PurchaseDialog />
	<ReplayDialog />
	<DressDialog />
	<WardrobeDialog />
	<CharFactoryDialog />
	<ObtainDialog />
	<ResultDialog />
	<ChatLogDialog />
	<PatchNoteDialog />
	<HelpDialog />
	<AlertDialog />

	<LayoutWorkbench>
		<template #panel-userList>
			<LobbyUserList />
		</template>

		<template #panel-roomList>
			<LobbyRoomList />
		</template>

		<template #panel-shop>
			<div class="ShopBox Product" :style="{ display: shopBoxVisible ? 'grid' : 'none' }">
				<h5 class="product-title" v-html="t('Shop')"></h5>
				<ShopShelf />
			</div>
		</template>

		<template #panel-roomWaiting>
			<RoomWaitingBox />
		</template>

		<template #panel-gameStage>
			<GameStageBox />
		</template>

		<template #panel-me>
			<MeBox />
		</template>

		<template #panel-chat>
			<ChatBox />
		</template>

		<template #custom-board="{ panelId }">
			<div class="CustomBoardBox Product">
				<InnerBoardHost :panel-id="panelId" />
			</div>
		</template>
	</LayoutWorkbench>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';
import KKuTuIntroScreen from '../common/KKuTuIntroScreen.vue';
import KKuTuMenuToolbar from '../common/KKuTuMenuToolbar.vue';
import SettingDialog from './SettingDialog.vue';
import CommunityDialog from './CommunityDialog.vue';
import BlacklistDialog from './BlacklistDialog.vue';
import LeaderboardDialog from './LeaderboardDialog.vue';
import QuickDialog from './QuickDialog.vue';
import RoomDialog from './RoomDialog.vue';
import InjPickDialog from './InjPickDialog.vue';
import SpeedquizPickDialog from './SpeedquizPickDialog.vue';
import PracticeDialog from './PracticeDialog.vue';
import DictionaryDialog from './DictionaryDialog.vue';
import WordbookDialog from './WordbookDialog.vue';
import InviteDialog from './InviteDialog.vue';
import RoomInfoDialog from './RoomInfoDialog.vue';
import ProfileDialog from './ProfileDialog.vue';
import KickVoteDialog from './KickVoteDialog.vue';
import PurchaseDialog from './PurchaseDialog.vue';
import ReplayDialog from './ReplayDialog.vue';
import DressDialog from './DressDialog.vue';
import WardrobeDialog from './WardrobeDialog.vue';
import CharFactoryDialog from './CharFactoryDialog.vue';
import ObtainDialog from './ObtainDialog.vue';
import ResultDialog from './ResultDialog.vue';
import ChatLogDialog from './ChatLogDialog.vue';
import PatchNoteDialog from './PatchNoteDialog.vue';
import HelpDialog from './HelpDialog.vue';
import AlertDialog from './AlertDialog.vue';
import ShopShelf from './ShopShelf.vue';
import LobbyUserList from '../lobby/LobbyUserList.vue';
import LobbyRoomList from '../lobby/LobbyRoomList.vue';
import MeBox from '../lobby/MeBox.vue';
import ChatBox from '../lobby/ChatBox.vue';
import RoomWaitingBox from '../room/RoomWaitingBox.vue';
import GameStageBox from '../game/GameStageBox.vue';
import LayoutWorkbench from '../layout/LayoutWorkbench.vue';
import InnerBoardHost from '../layout/inner/InnerBoardHost.vue';

const store = useDialogStore();
const { t } = useI18n();

const shopBoxVisible = computed<boolean>(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	if ($data._replay || $data.practicing || $data.place) return false;
	return Boolean(store.shopVisible || $data._shop);
});
</script>
