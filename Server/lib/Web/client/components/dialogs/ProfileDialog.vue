<template>
	<BaseDialog id="ProfileDiag" :width="400" :height="390" :title="dialogTitle">
		<div v-if="userObj" class="dialog-bar profile-head">
			<MoremiAvatar v-if="!userObj.robot" :equip="userObj.equip" class="profile-moremi" />
			<div v-else class="moremi profile-moremi"></div>
			<div class="profile-head-item">
				<div
					class="jt-image profile-image"
					:style="{ backgroundImage: `url('${userObj.image}')` }"
				></div>
				<div class="profile-title ellipse">
					{{ userObj.name }}
					<label class="profile-tag">{{ userObj.tag }}</label>
				</div>
			</div>
			<div class="profile-head-item">
				<div class="profile-level" :style="userObj.levelStyle"></div>
				<div class="profile-level-text">{{ t('LEVEL') }} {{ userObj.level }}</div>
				<div class="profile-score-text">{{ userObj.scoreText }}</div>
			</div>
			<div class="profile-head-item profile-exordial ellipse">
				{{ userObj.exordial }}
				<div
					v-if="userObj.rawExordial"
					class="expl"
					style="white-space: normal; width: 300px; font-size: 11px;"
				>
					{{ userObj.rawExordial }}
				</div>
			</div>
		</div>
		<div class="dialog-bar">
			<h4 style="width: 83px;">{{ t('place') }}</h4>
			<h4 id="profile-place" class="dialog-bar-value">{{ placeText }}</h4>
		</div>
		<div
			class="dialog-bar profile-record"
			style="padding: 2px 0px; border-top: 1px dashed #CCC; margin: 2px 0px; height: 175px; overflow-y: scroll;"
		>
			<div class="profile-record-field" style="font-weight: bold; text-align: center;">
				<div class="profile-field-name">{{ t('gameMode') }}</div>
				<div class="profile-field-record">{{ t('record') }}</div>
				<div class="profile-field-wr">{{ t('WR') }}</div>
				<div class="profile-field-score">{{ t('recordScore') }}</div>
			</div>
			<div id="profile-record">
				<div v-for="rec in records" :key="rec.modeKey" class="profile-record-field">
					<div class="profile-field-name">{{ rec.modeName }}</div>
					<div class="profile-field-record">{{ rec.recordText }}</div>
					<div class="profile-field-wr">{{ rec.winRate }}%</div>
					<div class="profile-field-score">{{ rec.scoreText }}</div>
				</div>
			</div>
		</div>
		<div class="dialog-bar tail-button">
			<button
				v-show="showFriendBtn"
				id="profile-friend"
				style="width: 30px;"
				@click="addFriend"
			>
				<i class="fa fa-user-plus"></i>
			</button>
			<button v-show="showWhisperBtn" id="profile-whisper" @click="startWhisper">
				{{ t('whisper') }}
			</button>
			<button v-show="showShutBtn" id="profile-shut" @click="toggleShut">
				{{ isShut ? t('liftshut') : t('shut') }}
			</button>
			<button v-show="showKickBtn" id="profile-kick" @click="kickUser">
				{{ t('kick') }}
			</button>
			<a
				href="https://docs.google.com/forms/d/e/1FAIpQLSe22pJp4S-GOfJNIvO9xrPg2r-5JZqEZFcNoBtJDbzJpjIpuQ/viewform?usp=sharing&ouid=111471438091325030178"
				target="_blank"
			>
				<button type="button">유저 신고</button>
			</a>
			<button
				v-show="showLevelBtn"
				id="profile-level"
				:disabled="!isRoomMaster"
				@click="openRobotSetting"
			>
				{{ t('aiSetting') }}
			</button>
			<button v-show="showDressBtn" id="profile-dress" @click="openDress">
				{{ t('dress') }}
			</button>
			<button v-show="showHandoverBtn" id="profile-handover" @click="handoverMaster">
				{{ t('handover') }}
			</button>
		</div>
	</BaseDialog>
</template>

<script setup lang="ts">
import { computed, watch, nextTick } from 'vue';
import BaseDialog from '../common/BaseDialog.vue';
import MoremiAvatar from '../common/MoremiAvatar.vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';

const store = useDialogStore();
const { t } = useI18n();

const rawUser = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const id = store.profiledUserId || $data._profiled;
	if (!id) return null;
	if (store.profiledOfflineUser && store.profiledOfflineUser.id === id) {
		return { ...store.profiledOfflineUser, _offline: true };
	}
	return ($data.users && $data.users[id]) || ($data.robots && $data.robots[id]) || null;
});

const userObj = computed(() => {
	const o = rawUser.value;
	if (!o) return null;
	const leg = store.getLegacy();
	const EXP = leg.EXP || [];
	const score = o.data?.score || 0;
	const lv = leg.getLevel ? leg.getLevel(score) : 1;
	const lvIdx = lv - 1;
	const lX = (lvIdx % 25) * -100;
	const lY = Math.floor(lvIdx * 0.04) * -100;
	const commify = leg.commify || ((v: any) => String(v));
	const name = leg.getDisplayName ? leg.getDisplayName(o) : o.nickname || o.profile?.title || '';
	const rawExordial = o.exordial || '';
	const exordial = leg.badWords ? leg.badWords(rawExordial) : rawExordial;

	return {
		id: o.id,
		robot: Boolean(o.robot),
		offline: Boolean(o._offline),
		name,
		image: o.profile?.image || '',
		tag: o.admin && !o._offline ? ' ' : ` #${String(o.id).substr(0, 5)}`,
		level: lv,
		scoreText: `${commify(score)} / ${commify(EXP[lv - 1])}${t('PTS')}`,
		rawExordial,
		exordial,
		equip: o.equip || {},
		place: o.place,
		record: o.data?.record || {},
		profile: o.profile || {},
		levelStyle: {
			float: 'left',
			backgroundImage: "url('/img/kkutu/newlv.png')",
			backgroundPosition: `${lX}% ${lY}%`,
			backgroundSize: '2560%',
		},
	};
});

const dialogTitle = computed(() => (userObj.value ? `${userObj.value.name}${t('sProfile')}` : ''));

const placeText = computed(() => {
	const u = userObj.value;
	if (!u) return '';
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	if (u.offline) return t('offline') || '오프라인';
	if (u.robot) return ($data.room?.id || '') + t('roomNumber');
	return u.place ? `${u.place}${t('roomNumber')}` : t('lobby');
});

const records = computed(() => {
	const u = userObj.value;
	if (!u || u.robot) return [];
	const leg = store.getLegacy();
	const commify = leg.commify || ((v: any) => String(v));
	return Object.keys(u.record).map((k) => {
		const r = u.record[k] || [0, 0, 0];
		const winRate = r[0] > 0 ? ((r[1] / r[0]) * 100).toFixed(2) : '0.00';
		return {
			modeKey: k,
			modeName: t('mode' + k),
			recordText: `${r[0]}${t('P')} ${r[1]}${t('W')}`,
			winRate,
			scoreText: `${commify(r[2])}${t('PTS')}`,
		};
	});
});

const myId = computed(() => {
	void store.dataVersion;
	return store.getLegacy().$data?.id;
});

const isRoomMaster = computed(() => {
	void store.dataVersion;
	const $data = store.getLegacy().$data || {};
	return Boolean($data.room && $data.id === $data.room.master);
});

const isMe = computed(() => Boolean(userObj.value && userObj.value.id === myId.value));

const isShut = computed(() => {
	void store.dataVersion;
	const u = userObj.value;
	if (!u) return false;
	const $data = store.getLegacy().$data || {};
	const targetName = u.profile.title || u.profile.name || u.name;
	return Boolean($data._shut && $data._shut.hasOwnProperty(targetName));
});

const showDressBtn = computed(() => isMe.value);
const showLevelBtn = computed(() => Boolean(userObj.value?.robot));
const showShutBtn = computed(() => Boolean(userObj.value && !isMe.value && !userObj.value.robot));
const showFriendBtn = computed(() => Boolean(userObj.value && !isMe.value && !userObj.value.robot));
const showWhisperBtn = computed(
	() => Boolean(userObj.value && !isMe.value && !userObj.value.robot && !userObj.value.offline)
);
const showKickBtn = computed(
	() => Boolean(userObj.value && !isMe.value && isRoomMaster.value && !userObj.value.offline)
);
const showHandoverBtn = computed(
	() =>
		Boolean(
			userObj.value &&
				!isMe.value &&
				isRoomMaster.value &&
				!userObj.value.robot &&
				!userObj.value.offline
		)
);

function addFriend() {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const u = userObj.value;
	if (!u) return;
	if (!$data.users || !$data.users[u.id]) {
		if (leg.fail) leg.fail(450);
		return;
	}
	if (leg.send) leg.send('friendAdd', { target: u.id }, true);
}

function startWhisper() {
	const u = userObj.value;
	if (!u) return;
	const targetName = (u.profile.title || u.profile.name || u.name).replace(/\s/g, '');
	const talkEl = document.getElementById('Talk') as HTMLInputElement | null;
	if (talkEl) {
		talkEl.value = `/e ${targetName} `;
		talkEl.focus();
	}
}

function toggleShut() {
	const leg = store.getLegacy();
	const u = userObj.value;
	if (!u) return;
	const targetName = u.profile.title || u.profile.name || u.name;
	if (leg.toggleShutBlock) {
		leg.toggleShutBlock(targetName);
	}
}

function kickUser() {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const u = userObj.value;
	if (!u || !leg.send) return;
	leg.send('kick', {
		robot: Boolean($data.robots && $data.robots.hasOwnProperty(u.id)),
		target: u.id,
	});
}

function handoverMaster() {
	const leg = store.getLegacy();
	const u = userObj.value;
	if (!u) return;
	store.showConfirm(t('sureHandover'), () => {
		if (leg.send) leg.send('handover', { target: u.id });
	});
}

function openRobotSetting() {
	const leg = store.getLegacy();
	if (leg.$data) leg.$data._practiceMode = 'robot';
	store.showDialog('PracticeDiag', true);
}

function openDress() {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	if ($data.guest) {
		if (leg.fail) leg.fail(421);
		return;
	}
	if ($data._gaming) {
		if (leg.fail) leg.fail(438);
		return;
	}
	store.showDialog('DressDiag');
}

watch(
	() => userObj.value,
	() => {
		nextTick(() => {
			if (typeof (globalThis as any).expl === 'function') {
				(globalThis as any).expl();
			}
		});
	}
);
</script>
