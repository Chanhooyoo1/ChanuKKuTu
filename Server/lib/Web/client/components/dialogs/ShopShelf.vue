<template>
	<div class="product-body">
		<div class="shop-categories">
			<div
				v-for="cat in categories"
				:key="cat.name"
				:id="'shop-type-' + cat.name"
				class="category-filter shop-type"
				:class="{ selected: selectedCat === cat.name }"
				:value="cat.groups"
				@click="selectCategory(cat.name, cat.groups)"
			>
				{{ t('category_' + cat.name) }}
			</div>
		</div>
		<div id="shop-shelf" style="width: 100%; height: 305px; overflow-y: scroll;">
			<div v-if="loading" v-html="t('LOADING')"></div>
			<template v-else>
				<div
					v-for="item in filteredShopItems"
					:key="item._id"
					:id="'goods_' + item._id"
					class="goods"
					@click="openPurchase(item._id)"
				>
					<div
						class="jt-image goods-image"
						:style="{ backgroundImage: `url(${item.imageUrl})` }"
					></div>
					<div class="goods-title" v-html="item.name"></div>
					<div class="goods-cost" v-html="item.costText"></div>
					<div class="expl dress-expl" v-html="item.explHtml"></div>
				</div>
			</template>
		</div>
	</div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';
import { getInitMeta } from '../../composables/useInitMeta';
import { apiGet } from '../../composables/useApi';

const store = useDialogStore();
const { t } = useI18n();

const loading = ref<boolean>(false);
const selectedCat = ref<string>('all');
const selectedGroups = ref<string>('');
const goodsList = ref<any[]>([]);

const categories = computed(() => {
	const meta = getInitMeta();
	const cats = meta.CATEGORIES || [];
	const groups = meta.GROUPS || {};
	return cats.map((c) => ({
		name: c,
		groups: (groups[c] || []).join(','),
	}));
});

function buildExplHtml(item: any, name: string, desc: string) {
	let html = `<div class="dress-item-title">${name}</div>`;
	html += `<div class="dress-item-group">${t('GROUP_' + item.group)}</div>`;
	html += `<div class="dress-item-expl">${desc}</div>`;
	if (item.term) {
		html += `<div class="dress-item-term">${Math.floor(item.term / 86400)}${t('DATE')} ${t('ITEM_TERM')}</div>`;
	}
	const optLines: string[] = [];
	for (const k of Object.keys(item.options || {})) {
		if (k === 'gif') continue;
		const prefix = k.charAt(0);
		let val = item.options[k];
		if (prefix === 'g') val = `+${(val * 100).toFixed(1)}%p`;
		else if (prefix === 'h') val = `+${val}`;
		optLines.push(
			`<label class="item-opts-head">${t('OPTS_' + k)}</label><label class="item-opts-body">${val}</label><br>`
		);
	}
	if (optLines.length) {
		html += `<div class="dress-item-opts">${optLines.join('')}</div>`;
	}
	return html;
}

const filteredShopItems = computed(() => {
	const isAll = selectedCat.value === 'all' || !selectedGroups.value;
	const filterArr = isAll ? [] : selectedGroups.value.split(',');
	return goodsList.value.filter((item) => isAll || filterArr.includes(item.group));
});

function selectCategory(catName: string, groups: string) {
	selectedCat.value = catName;
	selectedGroups.value = groups;
	nextTick(() => {
		if (typeof (globalThis as any).expl === 'function') {
			(globalThis as any).expl();
		}
	});
}

async function fetchShop() {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const commify = leg.commify || ((v: any) => String(v));

	selectedCat.value = 'all';
	selectedGroups.value = '';
	loading.value = true;

	try {
		const data = await apiGet('/shop');
		if ($data.guest) data.error = 423;
		if (data.error) {
			const shopBtn = document.getElementById('ShopBtn');
			if (shopBtn) shopBtn.click();
			if (leg.fail) leg.fail(data.error);
			return;
		}
		$data.shop = {};
		for (const g of data.goods || []) {
			$data.shop[g._id] = g;
		}

		const sorted = [...(data.goods || [])]
			.filter((item) => item.cost >= 0)
			.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

		goodsList.value = sorted.map((item) => {
			const name = leg.iName ? leg.iName(item._id) : item._id;
			const desc = leg.iDesc ? leg.iDesc(item._id) : '';
			const imageUrl = leg.iImage ? leg.iImage(false, item) : '';
			return {
				...item,
				name,
				desc,
				imageUrl,
				costText: `${commify(item.cost)}${t('ping')}`,
				explHtml: buildExplHtml(item, name, desc),
			};
		});
	} finally {
		loading.value = false;
		nextTick(() => {
			if (typeof (globalThis as any).expl === 'function') {
				(globalThis as any).expl();
			}
		});
	}
}

function openPurchase(id: string) {
	const leg = store.getLegacy();
	if (leg.$data) leg.$data._sgood = id;
	store.notifyDataChanged();
	store.showDialog('PurchaseDiag', true);
}

watch(
	() => store.shopLoadTrigger,
	() => {
		fetchShop();
	}
);
</script>
