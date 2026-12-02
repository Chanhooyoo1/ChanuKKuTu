<template>
	<div class="GameBox Product" :style="{ display: visible ? 'block' : 'none' }">
		<h5 ref="titleRef" class="product-title"></h5>
		<div class="product-body">
			<div class="game-head">
				<div class="items"></div>
				<div class="hints" style="display: none;"></div>
				<div class="b-left cwcmd" style="display: none;">
					<div class="cw-q-head"></div>
					<input
						id="cw-q-input"
						:placeholder="t('inputHere')"
						style="width: 313px; height: 20px; font-size: 15px;"
					/>
					<div class="cw-q-body"></div>
				</div>
				<div class="b-left pqcmd" style="display: none;">
					<div>
						<h3>색상 선택</h3>
						<div class="pqColorList">
							<div
								v-for="color in pqColors"
								:key="color"
								class="pqColor"
								:color="color"
							></div>
						</div>
						<h3>굵기 선택</h3>
						<div class="pqWidthList">
							<div
								v-for="w in pqWidths"
								:key="w.val"
								class="pqWidth"
								:width="w.val"
							>
								{{ w.symbol }}
							</div>
						</div>
						<h3>기타 설정</h3>
						<button id="pq_clear">모두 지우기</button>
					</div>
				</div>
				<div class="b-left bb" style="display: none;"></div>
				<div class="jjoriping">
					<img class="jjoObj jjoEyeL" src="/img/jjoeyeL.png" />
					<img class="jjoObj jjoNose" src="/img/jjonose.png" />
					<img class="jjoObj jjoEyeR" src="/img/jjoeyeR.png" />
					<div class="jjoDisplayBar">
						<div class="jjo-display ellipse">
							<div class="pqdisplay ellipse" style="display: none;"></div>
							<canvas id="PQCanvas" class="pqcanvas ellipse" style="display: none;"></canvas>
						</div>
						<div class="graph jjo-turn-time">
							<div class="graph-bar" style="width: 0%;"></div>
						</div>
						<div class="graph jjo-round-time">
							<div class="graph-bar" style="width: 0%;"></div>
						</div>
					</div>
				</div>
				<div class="chain"></div>
				<div class="rounds"></div>
				<div class="history-holder">
					<div class="history"></div>
				</div>
			</div>
			<div class="game-body"></div>
			<div class="game-input" style="display: none;">
				<input
					id="game-input"
					:placeholder="t('yourTurn') + ' ' + t('inputChat')"
					readonly
					maxlength="400"
				/>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';

const store = useDialogStore();
const { t } = useI18n();
const titleRef = ref<HTMLElement | null>(null);

onMounted(() => {
	if (titleRef.value) {
		titleRef.value.innerHTML = t('Game');
	}
});

const pqColors = [
	'black',
	'white',
	'red',
	'brightred',
	'orange',
	'slightlybrightorange',
	'brightorange',
	'yellow',
	'mint',
	'green',
	'aqua',
	'blue',
	'indiago',
	'darkred',
	'purple',
	'brightgray',
	'slightlybrightgray',
	'gray',
	'slightlydarkgray',
	'darkgray',
];

const pqWidths = [
	{ val: '1', symbol: '·' },
	{ val: '2', symbol: '·' },
	{ val: '3', symbol: '●' },
	{ val: '4', symbol: '●' },
	{ val: '5', symbol: '●' },
];

const visible = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	if ($data._replay || $data.practicing) return true;
	return Boolean($data.place && ($data.room?.gaming || $data.resulting));
});
</script>
