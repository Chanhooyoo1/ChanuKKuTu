<template>
	<BaseDialog id="RoomInfoDiag" :width="300" :height="365" :title="dialogTitle">
		<div class="dialog-bar room-info-head">
			<h4>{{ t('roomTitle') }}</h4>
			<h4 id="ri-title" class="dialog-bar-value ellipse">
				<i v-if="roomData.password" class="fa fa-lock"></i>
				<span v-if="roomData.password">&nbsp;</span>
				{{ roomData.cleanTitle }}
			</h4>
			<h4>{{ t('gameMode') }}</h4>
			<h4 id="ri-mode" class="dialog-bar-value">{{ roomData.modeText }}</h4>
			<h4>{{ t('rounds') }}</h4>
			<h4 id="ri-round" class="dialog-bar-value">{{ roomData.roundText }}</h4>
		</div>
		<div class="dialog-bar" style="padding: 2px 0px; border-top: 1px dashed #CCC; margin: 2px 0px;">
			<h4>{{ t('players') }}</h4>
			<h4 id="ri-limit" class="dialog-bar-value">{{ roomData.limitText }}</h4>
		</div>
		<div class="dialog-bar" style="height: 190px; overflow-y: scroll;">
			<div id="ri-players" style="width: 100%;">
				<div v-for="(p, idx) in roomData.players" :key="idx" class="ri-player">
					<MoremiAvatar :equip="p.equip" class="rip-moremi" />
					<div class="ellipse rip-title">
						<div class="profile-level rip-level" :style="p.levelStyle"></div>
						<label v-if="p.isMaster" class="rip-master">[{{ t('master') }}]&nbsp;</label>
						{{ p.name }}
					</div>
					<div class="rip-team" :class="'team-' + p.team">{{ p.teamText }}</div>
					<div class="rip-form">{{ p.formText }}</div>
				</div>
			</div>
		</div>
		<div class="dialog-bar tail-button">
			<button id="room-info-join" @click="joinRoom">{{ t('join') }}</button>
		</div>
	</BaseDialog>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import BaseDialog from '../common/BaseDialog.vue';
import MoremiAvatar from '../common/MoremiAvatar.vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';

const store = useDialogStore();
const { t } = useI18n();

const TEAM_NAMES = computed(() => [t('teamSolo'), 'A', 'B', 'C', 'D']);

const roomData = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const MODE = leg.MODE || [];
	const roomId = $data._roominfo;
	const o = ($data.rooms && $data.rooms[roomId]) || null;

	if (!o) {
		return {
			id: '',
			password: false,
			cleanTitle: '',
			modeText: '',
			roundText: '',
			limitText: '',
			players: [],
		};
	}

	const cleanTitle = String(o.title || '').replace(/<|>|"|'|%|;|\(|\)|&|\+|-/g, '');
	const modeText = t('mode' + MODE[o.mode]);
	const roundText = `${o.round}, ${o.time}${t('SECOND')}`;
	const limitText = `${(o.players || []).length} / ${o.limit}`;

	const players = (o.players || []).map((rawP: any) => {
		const isRobot = Boolean(rawP && rawP.robot);
		const rd = (o.readies && o.readies[rawP]) || {};
		let p = ($data.users && $data.users[rawP]) || {
			profile: { title: t('null') },
			data: { score: 0 },
			equip: {},
		};
		if (isRobot) {
			p = {
				id: rawP.id,
				profile: { title: t('robot') },
				data: { score: 0 },
				equip: { robot: true },
			};
		}
		const team = isRobot ? rd.t || 0 : rd.t || 0;
		const score = p.data?.score || 0;
		const lv = (leg.getLevel ? leg.getLevel(score) : 1) - 1;
		const lX = (lv % 25) * -100;
		const lY = Math.floor(lv * 0.04) * -100;

		return {
			id: p.id,
			name: leg.getDisplayName ? leg.getDisplayName(p) : p.profile?.title || '',
			isMaster: p.id === o.master,
			equip: p.equip || {},
			team,
			teamText: TEAM_NAMES.value[team] || TEAM_NAMES.value[0],
			formText: t('pform_' + rd.f),
			levelStyle: {
				float: 'left',
				backgroundImage: "url('/img/kkutu/newlv.png')",
				backgroundPosition: `${lX}% ${lY}%`,
				backgroundSize: '2560%',
			},
		};
	});

	return {
		id: roomId,
		password: Boolean(o.password),
		cleanTitle,
		modeText,
		roundText,
		limitText,
		players,
	};
});

const dialogTitle = computed(() => `${roomData.value.id}${t('sRoomInfo')}`);

function joinRoom() {
	const leg = store.getLegacy();
	const roomId = leg.$data?._roominfo;
	store.hideDialog('RoomInfoDiag');
	if (roomId && leg.tryJoin) {
		leg.tryJoin(roomId);
	}
}
</script>
