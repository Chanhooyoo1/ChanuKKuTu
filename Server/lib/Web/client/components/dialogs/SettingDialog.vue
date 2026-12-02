<template>
	<BaseDialog
		id="SettingDiag"
		:width="300"
		:height="590"
		:title="t('settingsText')"
		:extraClass="searchQuery.trim() ? 'searching' : ''"
		@open="syncFromStorage"
	>
		<div class="set-layout">
			<div class="set-nav" role="tablist">
				<input
					id="set-search"
					v-model="searchQuery"
					type="text"
					placeholder="검색하기"
					autocomplete="off"
					spellcheck="false"
				/>
				<div
					v-for="tab in tabs"
					:key="tab.id"
					class="set-nav-item"
					:class="{ active: activeTab === tab.id }"
					role="tab"
					tabindex="0"
					:data-sec="tab.id"
					:aria-selected="activeTab === tab.id ? 'true' : 'false'"
					@click="selectTab(tab.id)"
				>
					{{ tab.label }}
				</div>
			</div>
			<div class="set-main">
				<div ref="panesRef" class="set-panes">
					<!-- Sound Pane -->
					<div
						v-show="isPaneVisible('sound', [t('setSecSound'), t('bgmoption'), t('ingameoption'), t('effectoption'), t('selectbgm'), t('selecteffect')])"
						class="set-pane"
						:class="{ active: activeTab === 'sound' }"
						data-sec="sound"
					>
						<h3 class="set-pane-title">{{ t('setSecSound') }}</h3>
						<div class="dialog-bar">
							<div style="display: flex; align-items: center;">
								<h4 style="width: 100px; margin: 0;">{{ t('bgmoption') }}</h4>
								<label class="set-mute" for="mute-bgm" :title="t('bgmoption') + ' 음소거'">
									<input id="mute-bgm" v-model="opt.mb" type="checkbox" @change="onMuteChange('bgm')" />
									<svg class="ico-on" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
										<path d="M11 5 6 9H3v6h3l5 4z" />
										<path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
									</svg>
									<svg class="ico-off" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
										<path d="M11 5 6 9H3v6h3l5 4z" />
										<path d="M22 9l-6 6M16 9l6 6" />
									</svg>
								</label>
								<input
									id="bgm-volume"
									v-model.number="opt.bv"
									type="range"
									min="0"
									max="1"
									step="0.01"
									style="flex: 1;"
									:disabled="opt.mb"
									:style="{ opacity: opt.mb ? '0.5' : '1' }"
									@input="onVolumeInput"
									@change="saveSettings"
								/>
							</div>
							<div style="display: flex; align-items: center;">
								<h4 style="width: 100px; margin: 0;">{{ t('ingameoption') }}</h4>
								<label class="set-mute" for="mute-ingame" :title="t('ingameoption') + ' 음소거'">
									<input id="mute-ingame" v-model="opt.mi" type="checkbox" @change="onMuteChange('ingame')" />
									<svg class="ico-on" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
										<path d="M11 5 6 9H3v6h3l5 4z" />
										<path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
									</svg>
									<svg class="ico-off" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
										<path d="M11 5 6 9H3v6h3l5 4z" />
										<path d="M22 9l-6 6M16 9l6 6" />
									</svg>
								</label>
								<input
									id="ingame-volume"
									v-model.number="opt.iv"
									type="range"
									min="0"
									max="1"
									step="0.01"
									style="flex: 1;"
									:disabled="opt.mi"
									:style="{ opacity: opt.mi ? '0.5' : '1' }"
									@input="onVolumeInput"
									@change="saveSettings"
								/>
							</div>
							<div style="display: flex; align-items: center;">
								<h4 style="width: 100px; margin: 0;">{{ t('effectoption') }}</h4>
								<label class="set-mute" for="mute-effect" :title="t('effectoption') + ' 음소거'">
									<input id="mute-effect" v-model="opt.me" type="checkbox" @change="onMuteChange('effect')" />
									<svg class="ico-on" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
										<path d="M11 5 6 9H3v6h3l5 4z" />
										<path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
									</svg>
									<svg class="ico-off" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
										<path d="M11 5 6 9H3v6h3l5 4z" />
										<path d="M22 9l-6 6M16 9l6 6" />
									</svg>
								</label>
								<input
									id="effect-volume"
									v-model.number="opt.ev"
									type="range"
									min="0"
									max="1"
									step="0.01"
									style="flex: 1;"
									:disabled="opt.me"
									:style="{ opacity: opt.me ? '0.5' : '1' }"
									@input="onVolumeInput"
									@change="saveSettings"
								/>
							</div>
						</div>
						<div class="dialog-bar">
							<h4>{{ t('selectbgm') }}</h4>
							<select id="bgm-select" v-model="opt.bs" @change="saveSettings">
								<optgroup label="끄투 BGM">
									<option value="lobbyseol">명절</option>
									<option value="lobby">기본</option>
									<option value="original">오리지널</option>
									<option value="ending">끄투 엔딩</option>
									<option value="museum">끄투 박물관</option>
								</optgroup>
							</select>
						</div>
						<div class="dialog-bar">
							<h4>{{ t('selecteffect') }}</h4>
							<select id="effect-set" v-model="opt.es" @change="saveSettings">
								<option value="kkutu">편곡 (기본)</option>
								<option value="original">원곡</option>
								<option value="low">최신</option>
								<option value="mulbangul">물방울</option>
								<option value="techno">테크노</option>
							</select>
						</div>
					</div>

					<!-- Display Pane -->
					<div
						v-show="isPaneVisible('display', [t('setSecDisplay'), t('themeSelect'), t('themeWinter'), '윈터', '겨울', t('selectfont'), t('fontsize'), t('fontStyle'), t('fontBold'), '네트워크', '지연시간', '지연시간 숨기기', '갱신 주기'])"
						class="set-pane"
						:class="{ active: activeTab === 'display' }"
						data-sec="display"
					>
						<h3 class="set-pane-title">{{ t('setSecDisplay') }}</h3>
						<div class="dialog-bar">
							<h4>{{ t('themeSelect') }}</h4>
							<select id="theme-select" v-model="opt.th" style="display: none;">
								<option value="dark">{{ t('themeDark') }}</option>
								<option value="light">{{ t('themeLight') }}</option>
								<option value="original">{{ t('themeOriginal') }}</option>
								<option value="winter">{{ t('themeWinter') }}</option>
							</select>
							<div
								id="theme-switch"
								role="radiogroup"
								style="float:left;position:relative;display:flex;width:146px;height:26px;box-sizing:border-box;border-radius:13px;border:1px solid rgba(128,128,128,0.55);background:rgba(128,128,128,0.18);overflow:hidden;"
							>
								<span
									id="theme-knob"
									:style="{
										position: 'absolute',
										top: '1px',
										left: '0',
										width: '36px',
										height: '22px',
										boxSizing: 'border-box',
										borderRadius: '11px',
										background: themeKnobBg,
										boxShadow: '0 1px 3px rgba(0,0,0,.4)',
										transform: `translateX(${themeIndex * 36}px)`,
										transition: 'transform .2s,background .2s',
										zIndex: 0,
									}"
								></span>
								<span
									class="theme-opt"
									role="radio"
									tabindex="0"
									data-th="dark"
									:title="t('themeDark')"
									:aria-label="t('themeDark')"
									:aria-checked="opt.th === 'dark' ? 'true' : 'false'"
									:style="themeOptStyle('dark')"
									@click="setTheme('dark')"
								>
									<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
										<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
									</svg>
								</span>
								<span
									class="theme-opt"
									role="radio"
									tabindex="0"
									data-th="light"
									:title="t('themeLight')"
									:aria-label="t('themeLight')"
									:aria-checked="opt.th === 'light' ? 'true' : 'false'"
									:style="themeOptStyle('light')"
									@click="setTheme('light')"
								>
									<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
										<circle cx="12" cy="12" r="4" />
										<path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
									</svg>
								</span>
								<span
									class="theme-opt"
									role="radio"
									tabindex="0"
									data-th="original"
									:title="t('themeOriginal')"
									:aria-label="t('themeOriginal')"
									:aria-checked="opt.th === 'original' ? 'true' : 'false'"
									:style="themeOptStyle('original')"
									@click="setTheme('original')"
								>
									O
								</span>
								<span
									class="theme-opt"
									role="radio"
									tabindex="0"
									data-th="winter"
									:title="t('themeWinter')"
									:aria-label="t('themeWinter')"
									:aria-checked="opt.th === 'winter' ? 'true' : 'false'"
									:style="themeOptStyle('winter')"
									@click="setTheme('winter')"
								>
									<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
										<path d="M12 2v20M4.93 7l14.14 10M19.07 7L4.93 17" />
										<path d="M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5" />
									</svg>
								</span>
							</div>
						</div>
						<div class="dialog-bar">
							<h4>{{ t('selectfont') }}</h4>
							<select id="font-select" v-model="opt.ft" @change="saveSettings">
								<option value="default">기본 (나눔바른고딕)</option>
								<option value="gungsuh">궁서</option>
								<option value="gulim">굴림</option>
								<option value="batang">바탕</option>
								<option value="hand">손글씨</option>
								<option value="dotum">돋움</option>
								<option value="gothic">고딕</option>
							</select>
							<h4>{{ t('fontsize') }}</h4>
							<select id="font-size" v-model="opt.fs" @change="saveSettings">
								<option value="0.8">80%</option>
								<option value="0.9">90%</option>
								<option value="1">100% (기본)</option>
								<option value="1.1">110%</option>
								<option value="1.2">120%</option>
								<option value="1.3">130%</option>
								<option value="1.5">150%</option>
							</select>
							<h4>{{ t('fontStyle') }}</h4>
							<div class="set-toggles">
								<label class="set-toggle" for="font-bold">
									<input id="font-bold" v-model="opt.fw" type="checkbox" @change="saveSettings" />
									<span class="set-toggle-ico">
										<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
											<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7z" />
											<path d="M7 12h7.5a3.5 3.5 0 0 1 0 7H7z" />
										</svg>
									</span>
									<span class="set-toggle-txt">{{ t('fontBold') }}</span>
								</label>
							</div>
							<h4>네트워크</h4>
							<div class="set-toggles">
								<label class="set-toggle" for="hide-ping">
									<input id="hide-ping" v-model="opt.hp" type="checkbox" @change="saveSettings" />
									<span class="set-toggle-ico">
										<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
											<circle cx="12" cy="12" r="9" />
											<path d="M12 7v5l3 2" />
											<path d="M4 4l16 16" class="slash" />
										</svg>
									</span>
									<span class="set-toggle-txt">지연시간 숨기기</span>
								</label>
							</div>
							<div style="display: flex; align-items: center; gap: 10px; margin-top: 8px;">
								<span style="font-size: 13px;">갱신 주기</span>
								<select
									id="ping-interval"
									v-model="opt.pi"
									:disabled="opt.hp"
									:style="{ opacity: opt.hp ? '0.5' : '1' }"
									@change="saveSettings"
								>
									<option value="1000">1초</option>
									<option value="2000">2초</option>
									<option value="3000">3초</option>
									<option value="5000">5초 (기본)</option>
									<option value="10000">10초</option>
									<option value="30000">30초</option>
								</select>
							</div>
						</div>
					</div>

					<!-- Deny Pane -->
					<div
						v-show="isPaneVisible('deny', [t('denyReq'), t('denyInvite'), t('whisper'), t('friendAdd')])"
						class="set-pane"
						:class="{ active: activeTab === 'deny' }"
						data-sec="deny"
					>
						<h3 class="set-pane-title">{{ t('denyReq') }}</h3>
						<div class="dialog-bar">
							<h4>{{ t('denyReq') }}</h4>
							<div class="set-toggles">
								<label class="set-toggle" for="deny-invite">
									<input id="deny-invite" v-model="opt.di" type="checkbox" @change="saveSettings" />
									<span class="set-toggle-ico">
										<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
											<rect x="3" y="5" width="18" height="14" rx="2" />
											<path d="m3 7 9 6 9-6" />
											<path d="M4 4l16 16" class="slash" />
										</svg>
									</span>
									<span class="set-toggle-txt">{{ t('denyInvite') }}</span>
								</label>
								<label class="set-toggle" for="deny-whisper">
									<input id="deny-whisper" v-model="opt.dw" type="checkbox" @change="saveSettings" />
									<span class="set-toggle-ico">
										<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
											<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
											<path d="M4 4l16 16" class="slash" />
										</svg>
									</span>
									<span class="set-toggle-txt">{{ t('whisper') }}</span>
								</label>
								<label class="set-toggle" for="deny-friend">
									<input id="deny-friend" v-model="opt.df" type="checkbox" @change="saveSettings" />
									<span class="set-toggle-ico">
										<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
											<circle cx="9" cy="8" r="4" />
											<path d="M2 21a7 7 0 0 1 14 0" />
											<path d="M19 8v6M16 11h6" />
											<path d="M4 4l16 16" class="slash" />
										</svg>
									</span>
									<span class="set-toggle-txt">{{ t('friendAdd') }}</span>
								</label>
							</div>
						</div>
					</div>

					<!-- Game Pane -->
					<div
						v-show="isPaneVisible('game', [t('ingames'), t('autoReady'), t('denyVibrate'), t('noFilter')])"
						class="set-pane"
						:class="{ active: activeTab === 'game' }"
						data-sec="game"
					>
						<h3 class="set-pane-title">{{ t('ingames') }}</h3>
						<div class="dialog-bar">
							<h4>{{ t('ingames') }}</h4>
							<div class="set-toggles">
								<label class="set-toggle" for="auto-ready">
									<input id="auto-ready" v-model="opt.ar" type="checkbox" @change="saveSettings" />
									<span class="set-toggle-ico">
										<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
											<circle cx="12" cy="12" r="9" />
											<path d="m8 12 3 3 5-6" />
										</svg>
									</span>
									<span class="set-toggle-txt">{{ t('autoReady') }}</span>
								</label>
								<label class="set-toggle" for="deny-vibrate">
									<input id="deny-vibrate" v-model="opt.dv" type="checkbox" @change="saveSettings" />
									<span class="set-toggle-ico">
										<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
											<rect x="8" y="3" width="8" height="18" rx="2" />
											<path d="M4 8v8M20 8v8" />
											<path d="M4 4l16 16" class="slash" />
										</svg>
									</span>
									<span class="set-toggle-txt">{{ t('denyVibrate') }}</span>
								</label>
								<label class="set-toggle" for="no-filter">
									<input id="no-filter" v-model="opt.nf" type="checkbox" @change="saveSettings" />
									<span class="set-toggle-ico">
										<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
											<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" />
											<path d="M9.5 9.5l5 5M14.5 9.5l-5 5" />
										</svg>
									</span>
									<span class="set-toggle-txt">{{ t('noFilter') }}</span>
								</label>
							</div>
						</div>
					</div>

					<!-- Etc Pane -->
					<div
						v-show="isPaneVisible('etc', [t('etc'), t('sortUser'), t('onlyWaiting'), t('onlyUnlock')])"
						class="set-pane"
						:class="{ active: activeTab === 'etc' }"
						data-sec="etc"
					>
						<h3 class="set-pane-title">{{ t('etc') }}</h3>
						<div class="dialog-bar">
							<h4>{{ t('etc') }}</h4>
							<div class="set-toggles">
								<label class="set-toggle" for="sort-user">
									<input id="sort-user" v-model="opt.su" type="checkbox" @change="saveSettings" />
									<span class="set-toggle-ico">
										<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
											<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4" />
										</svg>
									</span>
									<span class="set-toggle-txt">{{ t('sortUser') }}</span>
								</label>
								<label class="set-toggle" for="only-waiting">
									<input id="only-waiting" v-model="opt.ow" type="checkbox" @change="saveSettings" />
									<span class="set-toggle-ico">
										<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
											<path d="M6 3h12M6 21h12M7 3v4l5 5-5 5v4M17 3v4l-5 5 5 5v4" />
										</svg>
									</span>
									<span class="set-toggle-txt">{{ t('onlyWaiting') }}</span>
								</label>
								<label class="set-toggle" for="only-unlock">
									<input id="only-unlock" v-model="opt.ou" type="checkbox" @change="saveSettings" />
									<span class="set-toggle-ico">
										<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
											<rect x="4" y="11" width="16" height="10" rx="2" />
											<path d="M8 11V7a4 4 0 0 1 7.5-2" />
										</svg>
									</span>
									<span class="set-toggle-txt">{{ t('onlyUnlock') }}</span>
								</label>
							</div>
						</div>
					</div>
				</div>
				<div class="dialog-bar tail-button">
					<button id="setting-ok" @click="onSaveAndClose">{{ t('save') }}</button>
					<button id="setting-reset" @click="onReset">{{ t('initialize') }}</button>
				</div>
			</div>
		</div>
	</BaseDialog>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import BaseDialog from '../common/BaseDialog.vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';

const store = useDialogStore();
const { t } = useI18n();

const activeTab = ref<string>('sound');
const searchQuery = ref<string>('');
const panesRef = ref<HTMLElement | null>(null);

const savedVolumes = { bgm: 0.5, effect: 0.5, ingame: 0.5 };

const opt = reactive({
	mb: false,
	me: false,
	mi: false,
	bv: 0.5,
	ev: 0.5,
	iv: 0.5,
	dv: false,
	di: false,
	dw: false,
	df: false,
	ar: false,
	su: false,
	ow: false,
	ou: false,
	bs: 'lobbyseol',
	es: 'kkutu',
	th: 'dark',
	ft: 'default',
	fs: '1',
	fw: false,
	nf: false,
	hp: false,
	pi: '5000',
});

const tabs = computed(() => [
	{ id: 'sound', label: t('setSecSound') },
	{ id: 'display', label: t('setSecDisplay') },
	{ id: 'deny', label: t('denyReq') },
	{ id: 'game', label: t('ingames') },
	{ id: 'etc', label: t('etc') },
]);

const themeIndex = computed(() => {
	if (opt.th === 'light') return 1;
	if (opt.th === 'original') return 2;
	if (opt.th === 'winter') return 3;
	return 0;
});

const themeKnobBg = computed(() => {
	if (opt.th === 'light') return 'linear-gradient(135deg,#ffb347,#ff8c00)';
	if (opt.th === 'original') return '#4a9fe0';
	if (opt.th === 'winter') return 'linear-gradient(135deg,#0ea5e9,#38bdf8)';
	return 'linear-gradient(135deg,#ff3366,#9933ff)';
});

function themeOptStyle(th: string) {
	return {
		flex: '1',
		position: 'relative',
		zIndex: '1',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		height: '24px',
		cursor: 'pointer',
		color: opt.th === th ? '#fff' : '#999',
		transition: 'color .2s',
		font: 'bold 14px Arial,sans-serif',
		float: 'none',
		margin: '0',
		padding: '0',
	} as Record<string, string>;
}

function selectTab(id: string) {
	activeTab.value = id;
	searchQuery.value = '';
	if (panesRef.value) panesRef.value.scrollTop = 0;
}

function isPaneVisible(tabId: string, keywords: string[]) {
	const q = searchQuery.value.trim().toLowerCase();
	if (!q) return activeTab.value === tabId;
	return keywords.some((k) => String(k || '').toLowerCase().includes(q));
}

function syncFromStorage() {
	try {
		const raw = localStorage.getItem('kkutu_settings');
		if (raw) {
			const parsed = JSON.parse(raw);
			Object.assign(opt, {
				mb: Boolean(parsed.mb),
				me: Boolean(parsed.me),
				mi: Boolean(parsed.mi),
				bv: parsed.bv !== undefined ? Number(parsed.bv) : 0.5,
				ev: parsed.ev !== undefined ? Number(parsed.ev) : 0.5,
				iv: parsed.iv !== undefined ? Number(parsed.iv) : 0.5,
				dv: Boolean(parsed.dv),
				di: Boolean(parsed.di),
				dw: Boolean(parsed.dw),
				df: Boolean(parsed.df),
				ar: Boolean(parsed.ar),
				su: Boolean(parsed.su),
				ow: Boolean(parsed.ow),
				ou: Boolean(parsed.ou),
				bs: parsed.bs || 'lobbyseol',
				es: parsed.es || 'kkutu',
				th: parsed.th === 'light' || parsed.th === 'original' || parsed.th === 'winter' ? parsed.th : 'dark',
				ft: parsed.ft || 'default',
				fs: String(parsed.fs || '1'),
				fw: Boolean(parsed.fw),
				nf: Boolean(parsed.nf),
				hp: Boolean(parsed.hp),
				pi: String(parsed.pi || '5000'),
			});
		}
	} catch (_e) {}
}

function saveSettings() {
	const leg = store.getLegacy();
	const payload = { ...opt };
	localStorage.setItem('kkutu_settings', JSON.stringify(payload));
	if (leg.applyOptions) {
		leg.applyOptions(payload);
	}
	store.notifyDataChanged();
}

function setTheme(th: 'dark' | 'light' | 'original' | 'winter') {
	if (opt.th === th) return;
	opt.th = th;
	saveSettings();
}

function onMuteChange(type: 'bgm' | 'effect' | 'ingame') {
	if (type === 'bgm') {
		if (opt.mb) {
			savedVolumes.bgm = opt.bv;
			opt.bv = 0;
		} else {
			opt.bv = savedVolumes.bgm || 0.5;
		}
	} else if (type === 'effect') {
		if (opt.me) {
			savedVolumes.effect = opt.ev;
			opt.ev = 0;
		} else {
			opt.ev = savedVolumes.effect || 0.5;
		}
	} else if (type === 'ingame') {
		if (opt.mi) {
			savedVolumes.ingame = opt.iv;
			opt.iv = 0;
		} else {
			opt.iv = savedVolumes.ingame || 0.5;
		}
	}
	saveSettings();
}

function onVolumeInput() {
	const leg = store.getLegacy();
	if (leg.updateLiveVolumes) {
		leg.updateLiveVolumes();
	}
}

function onSaveAndClose() {
	saveSettings();
	store.hideDialog('SettingDiag');
}

function onReset() {
	Object.assign(opt, {
		mb: false,
		me: false,
		mi: false,
		bv: 0.5,
		ev: 0.5,
		iv: 0.5,
		dv: false,
		di: false,
		dw: false,
		df: false,
		ar: false,
		su: false,
		ow: false,
		ou: false,
		bs: 'lobbyseol',
		es: 'kkutu',
		th: 'dark',
		ft: 'default',
		fs: '1',
		fw: false,
		nf: false,
		hp: false,
		pi: '5000',
	});
	saveSettings();
}

onMounted(() => {
	syncFromStorage();
});
</script>
