<template>
	<div class="kkutu-menu">
		<button
			v-for="btn in menuButtons"
			v-show="isButtonVisible(btn)"
			:key="btn.id"
			:id="btn.id"
			:class="[
				btn.tiny ? 'tiny-menu' : '',
				...btn.scopes,
				{ toggled: isButtonToggled(btn.id) },
			]"
			:style="{ backgroundColor: btn.color }"
			:title="btn.title || undefined"
			:aria-label="btn.title || undefined"
			@click="onButtonClick(btn)"
			v-html="btn.label"
		></button>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useLayoutStore } from '../../stores/layoutStore';
import { useI18n } from '../../composables/useI18n';

const store = useDialogStore();
const layoutStore = useLayoutStore();
const { t } = useI18n();

interface MenuBtnDef {
	id: string;
	tiny?: boolean;
	scopes: string[];
	color: string;
	label: string;
	title?: string;
	href?: string;
}

const BUG_REPORT_FORM_URL =
	'https://docs.google.com/forms/d/e/1FAIpQLSe22pJp4S-GOfJNIvO9xrPg2r-5JZqEZFcNoBtJDbzJpjIpuQ/viewform?usp=sharing&ouid=111471438091325030178';

const currentScope = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	if (!$data.id && !$data._only) return '';
	if ($data._replay || $data.practicing) return 'for-gaming';
	if ($data.place) {
		if ($data.room?.gaming || $data.resulting) return 'for-gaming';
		return $data.master ? 'for-master' : 'for-normal';
	}
	return 'for-lobby';
});

const isKpqRoom = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const MODE = leg.MODE || [];
	return Boolean($data.room && MODE[$data.room.mode] === 'KPQ');
});

const menuButtons = computed<MenuBtnDef[]>(() => [
	{
		id: 'HelpBtn',
		tiny: true,
		scopes: ['for-lobby', 'for-master', 'for-normal', 'for-gaming'],
		color: '#BBBBBB',
		label: t('help'),
	},
	{
		id: 'SettingBtn',
		tiny: true,
		scopes: ['for-lobby', 'for-master', 'for-normal', 'for-gaming'],
		color: '#CCCCCC',
		label: t('settings'),
	},
	{
		id: 'LayoutEditBtn',
		tiny: true,
		scopes: ['for-lobby', 'for-master', 'for-normal', 'for-gaming'],
		color: '#C4B5FD',
		label: '<i class="mgc_layout_grid_line"></i>',
		title: '레이아웃 편집 모드 (Alt+L)',
	},
	{
		id: 'CommunityBtn',
		tiny: true,
		scopes: ['for-lobby', 'for-master', 'for-normal', 'for-gaming'],
		color: '#DAA9FF',
		label: t('community'),
	},
	{
		id: 'BlacklistBtn',
		tiny: true,
		scopes: ['for-lobby', 'for-master', 'for-normal', 'for-gaming'],
		color: '#FFB6C1',
		label: t('blacklist'),
	},
	{
		id: 'RoomRefreshBtn',
		tiny: true,
		scopes: ['for-lobby'],
		color: '#FFD4E5',
		label: t('room_refresh'),
	},
	{
		id: 'BugReportBtn',
		tiny: true,
		scopes: ['for-lobby', 'for-master', 'for-normal', 'for-gaming'],
		color: '#FFB3B3',
		label: (globalThis as any).L?.bug_report ? t('bug_report') : '<i class="fa fa-bug"></i>',
		title: '버그 제보',
		href: BUG_REPORT_FORM_URL,
	},
	{
		id: 'SpectateBtn',
		scopes: ['for-master', 'for-normal'],
		color: '#D19DFF',
		label: t('spectate'),
	},
	{
		id: 'SetRoomBtn',
		scopes: ['for-master'],
		color: '#B0D2F3',
		label: t('settingRoom'),
	},
	{
		id: 'NewRoomBtn',
		scopes: ['for-lobby'],
		color: '#8EC0F3',
		label: t('createRoom'),
	},
	{
		id: 'QuickRoomBtn',
		scopes: ['for-lobby'],
		color: '#B0D2F3',
		label: t('quick'),
	},
	{
		id: 'ShopBtn',
		scopes: ['for-lobby'],
		color: '#B3E7B7',
		label: t('shop'),
	},
	{
		id: 'DictionaryBtn',
		scopes: ['for-lobby', 'for-master', 'for-normal', 'for-gaming'],
		color: '#73D07A',
		label: t('dictionary'),
	},
	{
		id: 'WordbookBtn',
		scopes: ['for-lobby', 'for-master', 'for-normal', 'for-gaming'],
		color: '#A8D8F0',
		label: t('wordbook'),
	},
	{
		id: 'InviteBtn',
		scopes: ['for-master'],
		color: '#9FE669',
		label: t('inviteUser'),
	},
	{
		id: 'PracticeBtn',
		scopes: ['for-master', 'for-normal'],
		color: '#FCF5A9',
		label: t('practiceGame'),
	},
	{
		id: 'ReadyBtn',
		scopes: ['for-normal'],
		color: '#FFC67F',
		label: t('readyGame'),
	},
	{
		id: 'StartBtn',
		scopes: ['for-master'],
		color: '#FFB576',
		label: t('startGame'),
	},
	{
		id: 'ExitBtn',
		scopes: ['for-master', 'for-normal', 'for-gaming'],
		color: '#FFADAD',
		label: t('exitGame'),
	},
	{
		id: 'ReplayBtn',
		scopes: ['for-lobby'],
		color: '#D9FF82',
		label: t('replayGame'),
	},
	{
		id: 'LeaderboardBtn',
		scopes: ['for-lobby'],
		color: '#FFADD3',
		label: t('leaderboard'),
	},
	{
		id: 'PatchNoteBtn',
		scopes: ['for-lobby', 'for-master', 'for-normal', 'for-gaming'],
		color: '#E4C9FF',
		label: '패치노트',
	},
]);

function isButtonVisible(btn: MenuBtnDef): boolean {
	if (!currentScope.value) return false;
	if (!btn.scopes.includes(currentScope.value)) return false;
	if (btn.id === 'PracticeBtn' && isKpqRoom.value) return false;
	return true;
}

function isButtonToggled(id: string): boolean {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	if (id === 'LayoutEditBtn') return layoutStore.editMode;
	if (id === 'ShopBtn') return Boolean($data._shop || store.shopVisible);
	if (id === 'SpectateBtn') {
		const my = $data.users && $data.users[$data.id];
		return Boolean(my && my.game && my.game.form === 'S');
	}
	if (id === 'ReadyBtn') {
		const my = $data.users && $data.users[$data.id];
		return Boolean(my && my.game && (my.game.ready || my.game.form === 'S'));
	}
	return false;
}

function onButtonClick(btn: MenuBtnDef): void {
	if (btn.id === 'LayoutEditBtn') {
		layoutStore.toggleEditMode();
		return;
	}
	if (btn.href) {
		window.open(btn.href, '_blank', 'noopener,noreferrer');
	}
}
</script>
