<template>
	<div class="RoomListBox Product" :style="{ display: visible ? 'block' : 'none' }">
		<h5 class="product-title" v-html="titleHtml"></h5>
		<div class="product-body">
			<template v-if="allRooms.length">
				<div
					v-for="r in allRooms"
					v-show="r.visible"
					:key="r.id"
					:id="'room-' + r.id"
					class="rooms-item"
					:class="{ 'rooms-gaming': r.gaming, 'rooms-locked': r.password }"
					@click="joinRoom(r.id)"
				>
					<div
						class="rooms-channel"
						:class="'channel-' + r.channel"
						@click.stop="openRoomInfo(r.id)"
					></div>
					<div class="rooms-number">{{ r.id }}</div>
					<div class="rooms-title ellipse">{{ r.cleanTitle }}</div>
					<div class="rooms-limit">{{ r.playerCount }} / {{ r.limit }}</div>
					<div style="width: 270px;">
						<div class="rooms-mode">{{ r.modeSummary }}</div>
						<div class="rooms-round">{{ t('rounds') }} {{ r.round }}</div>
						<div class="rooms-time">{{ r.time }}{{ t('SECOND') }}</div>
					</div>
					<div class="rooms-lock">
						<i class="fa" :class="r.password ? 'fa-lock' : 'fa-unlock'"></i>
					</div>
				</div>
			</template>
			<div v-else class="rooms-item rooms-create" @click="createNewRoom">
				<div v-html="t('newRoom')"></div>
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
	return !$data.place && !store.shopVisible && !$data._shop;
});

function buildRoomOptsText(room: any, MODE: string[], OPTIONS: Record<string, any>): string {
	const list: string[] = [t('mode' + MODE[room.mode])];
	const opts = room.opts || {};
	for (const i of Object.keys(OPTIONS)) {
		const name = OPTIONS[i].name;
		const k = String(name).toLowerCase();
		if (opts[k]) list.push(t('opt' + name));
	}
	if (MODE[room.mode] === 'KPQ' && room.pq) {
		if (room.pq.order === 'correct') list.push('맞힌사람');
		else if (room.pq.order === 'order') list.push('순서대로');
		else if (room.pq.order === 'random') list.push('무작위로');

		if (room.pq.wordlength === 'short') list.push('짧음');
		else if (room.pq.wordlength === 'normal') list.push('보통');
		else if (room.pq.wordlength === 'long') list.push('긺');
		else if (room.pq.wordlength === 'random') list.push('랜덤');
	}
	return list.join(' / ');
}

const allRooms = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const rooms = $data.rooms || {};
	const MODE = leg.MODE || [];
	const OPTIONS = leg.OPTIONS || {};
	const onlyWaiting = Boolean($data.opts?.ow);
	const onlyUnlock = Boolean($data.opts?.ou);

	return Object.values(rooms)
		.filter((o: any) => o && o.id)
		.map((o: any) => {
			const isVis = (!onlyWaiting || !o.gaming) && (!onlyUnlock || !o.password);
			return {
				id: o.id,
				channel: o.channel,
				cleanTitle: leg.badWords ? leg.badWords(o.title || '') : o.title || '',
				playerCount: (o.players || []).length,
				limit: o.limit,
				round: o.round,
				time: o.time,
				gaming: Boolean(o.gaming),
				password: Boolean(o.password),
				modeSummary: buildRoomOptsText(o, MODE, OPTIONS),
				visible: isVis,
			};
		});
});

const titleHtml = computed(() => {
	void store.dataVersion;
	return `${t('RoomList')} [${allRooms.value.length}${t('GAE')}]`;
});

function openRoomInfo(id: string | number) {
	const leg = store.getLegacy();
	if (leg.$data) leg.$data._roominfo = id;
	store.notifyDataChanged();
	store.showDialog('RoomInfoDiag', true);
}

function joinRoom(id: string | number) {
	const leg = store.getLegacy();
	if (leg.tryJoin) leg.tryJoin(id);
}

function createNewRoom() {
	store.openRoomDialog('enter');
}
</script>
