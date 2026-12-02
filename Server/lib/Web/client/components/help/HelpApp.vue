<template>
	<div style="display: none;"></div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
function cho(s: string) {
	return s.replace(/[가-힣]/g, (c) => CHO.charAt(Math.floor((c.charCodeAt(0) - 44032) / 588)));
}
function norm(s: string) {
	return s.toLowerCase().replace(/\s+/g, '');
}

const bodyCache: Record<string, string> = {};

function bodyOf(li: HTMLElement): string {
	const id = li.id;
	if (!id) return '';
	if (bodyCache[id] === undefined) {
		const box = document.getElementById('box-' + id);
		if (!box) {
			bodyCache[id] = '';
		} else {
			const clone = box.cloneNode(true) as HTMLElement;
			clone.querySelectorAll('table, iframe, img').forEach((el) => el.remove());
			bodyCache[id] = norm(clone.textContent || '');
		}
	}
	return bodyCache[id];
}

function labelOf(li: HTMLElement): string {
	const lbl = li.querySelector(':scope > label');
	return norm(lbl ? lbl.textContent || '' : '');
}

function labelHit(li: HTMLElement, q: string, jamo: boolean): boolean {
	const t = labelOf(li);
	return t.includes(q) || (jamo && cho(t).includes(q));
}

function bodyHit(li: HTMLElement, q: string, jamo: boolean): boolean {
	return !jamo && q.length >= 2 && bodyOf(li).includes(q);
}

function selectMenu(li: HTMLElement, e?: Event) {
	if (e) e.stopPropagation();
	document.querySelectorAll('.selected').forEach((el) => el.classList.remove('selected'));
	li.classList.add('selected');
	const id = li.id;
	const lbl = li.querySelector(':scope > label');
	let title = lbl ? lbl.innerHTML : '';
	const parentLi = li.parentElement?.closest('li');
	if (parentLi) {
		const pLbl = parentLi.querySelector(':scope > label');
		if (pLbl) title = `${pLbl.innerHTML} > ${title}`;
	}
	const pageHead = document.getElementById('page-head');
	if (pageHead) pageHead.innerHTML = title;
	document.querySelectorAll<HTMLElement>('.page-body').forEach((el) => {
		el.style.display = 'none';
	});
	const targetBox = document.getElementById('box-' + id);
	if (targetBox) targetBox.style.display = 'block';
}

function onGlobalKeyDown(e: KeyboardEvent) {
	const target = e.target as HTMLElement | null;
	if (e.key === '/' && (!target || !['INPUT', 'TEXTAREA'].includes(target.tagName))) {
		e.preventDefault();
		const qEl = document.getElementById('help-q') as HTMLInputElement | null;
		if (qEl) {
			qEl.focus();
			qEl.select();
		}
	}
}

onMounted(() => {
	const listEl = document.getElementById('list');
	const qEl = document.getElementById('help-q') as HTMLInputElement | null;
	const clearBtn = document.getElementById('help-clear');
	const emptyEl = document.getElementById('help-empty');
	const wrapEl = document.getElementById('help-search');

	if (!listEl) return;

	const topItems = Array.from(listEl.children).filter(
		(el): el is HTMLLIElement => el.tagName === 'LI'
	);

	topItems.forEach((li, index) => {
		const p = `c${index + 1}`;
		li.id = p;
		li.addEventListener('click', (e) => selectMenu(li, e));

		const subUl = li.querySelector(':scope > ul');
		if (subUl) {
			li.classList.add('collapsed');
			const toggle = document.createElement('em');
			toggle.className = 'toggle';
			toggle.title = '펼치기/접기';
			toggle.addEventListener('click', (e) => {
				e.stopPropagation();
				e.preventDefault();
				li.classList.toggle('collapsed');
			});
			li.insertBefore(toggle, li.firstChild);

			Array.from(subUl.children)
				.filter((el): el is HTMLLIElement => el.tagName === 'LI')
				.forEach((subLi, subIdx) => {
					subLi.id = `${p}p${subIdx + 1}`;
					subLi.addEventListener('click', (e) => selectMenu(subLi, e));
				});
		} else {
			const emptyToggle = document.createElement('em');
			emptyToggle.className = 'toggle-empty';
			li.insertBefore(emptyToggle, li.firstChild);
		}

		const topLabel = li.querySelector(':scope > label');
		if (topLabel) {
			const ico = document.createElement('s');
			ico.className = `cat-ico ico-${index}`;
			li.insertBefore(ico, topLabel);
		}
	});

	document.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
		img.addEventListener('click', () => {
			if (img.src) {
				window.open(img.src, '', 'resizable=no,status=no');
			}
		});
	});

	function applySearch() {
		if (!qEl || !listEl) return;
		const q = norm(qEl.value);
		wrapEl?.classList.toggle('has-value', q.length > 0);
		listEl.classList.toggle('searching', q.length > 0);

		if (!q) {
			listEl.querySelectorAll('li').forEach((li) => {
				li.classList.remove('hit', 'hit-body', 'hidden');
			});
			topItems.forEach((li) => {
				if (li.querySelector(':scope > ul')) {
					const hasSelected =
						Boolean(li.querySelector('li.selected')) || li.classList.contains('selected');
					li.classList.toggle('collapsed', !hasSelected);
				}
			});
			emptyEl?.classList.remove('on');
			return;
		}

		const jamo = /^[ㄱ-ㅎ]+$/.test(q);
		let visibleTopCount = 0;

		topItems.forEach((li) => {
			const subUl = li.querySelector(':scope > ul');
			const subs = subUl
				? Array.from(subUl.children).filter((el): el is HTMLLIElement => el.tagName === 'LI')
				: [];
			const selfLabel = labelHit(li, q, jamo);
			const selfBody = bodyHit(li, q, jamo);
			let any = selfLabel || selfBody;

			li.classList.remove('hit', 'hit-body', 'hidden');
			subs.forEach((sub) => {
				const l = labelHit(sub, q, jamo);
				const bd = !l && bodyHit(sub, q, jamo);
				const show = selfLabel || l || bd;
				sub.classList.toggle('hidden', !show);
				sub.classList.toggle('hit', l);
				sub.classList.toggle('hit-body', bd);
				if (l || bd) any = true;
			});

			li.classList.toggle('hidden', !any);
			li.classList.toggle('hit', selfLabel);
			li.classList.toggle('hit-body', !selfLabel && selfBody);
			if (subs.length && any) li.classList.remove('collapsed');
			if (any) visibleTopCount++;
		});

		emptyEl?.classList.toggle('on', visibleTopCount === 0);
	}

	if (qEl) {
		qEl.addEventListener('input', applySearch);
		qEl.addEventListener('keydown', (e) => {
			if (e.key === 'Escape') {
				qEl.value = '';
				applySearch();
			} else if (e.key === 'Enter') {
				const candidates = Array.from(listEl.querySelectorAll<HTMLLIElement>('li:not(.hidden)'));
				const leafHit =
					candidates.find((li) => li.classList.contains('hit') && !li.querySelector(':scope > ul')) ||
					candidates.find(
						(li) => li.classList.contains('hit-body') && !li.querySelector(':scope > ul')
					) ||
					candidates.find((li) => !li.querySelector(':scope > ul')) ||
					candidates[0];
				if (leafHit) selectMenu(leafHit);
			}
		});
	}

	if (clearBtn && qEl) {
		clearBtn.addEventListener('click', () => {
			qEl.value = '';
			qEl.focus();
			applySearch();
		});
	}

	document.addEventListener('keydown', onGlobalKeyDown);
});

onUnmounted(() => {
	document.removeEventListener('keydown', onGlobalKeyDown);
});
</script>
