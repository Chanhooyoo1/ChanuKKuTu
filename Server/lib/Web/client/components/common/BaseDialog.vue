<template>
	<div
		:id="id"
		class="dialog"
		:class="{
			'dialog-front': store.frontId === id,
			'dialog-closing': store.closing[id],
			[extraClass]: Boolean(extraClass),
		}"
		:style="{
			width: width + 'px',
			height: height + 'px',
			left: posLeft + 'px',
			top: posTop + 'px',
			display: store.visible[id] ? 'block' : 'none',
		}"
		@mousedown="store.bringToFront(id)"
	>
		<div :class="noClose ? 'no-close dialog-head' : 'dialog-head'">
			<div
				class="dialog-title"
				:style="{ width: width - 20 + 'px' }"
				@mousedown.stop="startDrag"
				v-html="title"
			></div>
			<div v-if="!noClose" class="closeBtn" @click.stop="close"></div>
		</div>
		<div class="dialog-body" style="font-size: 13px;">
			<slot></slot>
		</div>
	</div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue';
import { useDialogStore } from '../../stores/dialogStore';

const props = withDefaults(
	defineProps<{
		id: string;
		width: number;
		height: number;
		title?: string;
		noClose?: boolean;
		extraClass?: string;
	}>(),
	{
		title: '',
		noClose: false,
		extraClass: '',
	}
);

const emit = defineEmits<{
	(e: 'close'): void;
	(e: 'open'): void;
}>();

const store = useDialogStore();
const posLeft = ref<number>(0);
const posTop = ref<number>(0);

let isDragging = false;
let dragStartX = 0;
let dragStartY = 0;
let origLeft = 0;
let origTop = 0;

function centerDialog() {
	posLeft.value = Math.max(0, (window.innerWidth - props.width) * 0.5);
	posTop.value = Math.max(0, (window.innerHeight - props.height) * 0.5);
}

watch(
	() => store.visible[props.id],
	(vis) => {
		if (vis) {
			centerDialog();
			emit('open');
		}
	}
);

function close() {
	store.hideDialog(props.id);
	emit('close');
}

function startDrag(e: MouseEvent) {
	store.bringToFront(props.id);
	isDragging = true;
	dragStartX = e.pageX;
	dragStartY = e.pageY;
	origLeft = posLeft.value;
	origTop = posTop.value;
	window.addEventListener('mousemove', onDragMove);
	window.addEventListener('mouseup', stopDrag);
}

function onDragMove(e: MouseEvent) {
	if (!isDragging) return;
	posLeft.value = origLeft + (e.pageX - dragStartX);
	posTop.value = origTop + (e.pageY - dragStartY);
}

function stopDrag() {
	isDragging = false;
	window.removeEventListener('mousemove', onDragMove);
	window.removeEventListener('mouseup', stopDrag);
}

function onKeyDown(e: KeyboardEvent) {
	if (e.key === 'Escape' && !props.noClose && store.visible[props.id] && store.frontId === props.id) {
		close();
	}
}

onMounted(() => {
	centerDialog();
	window.addEventListener('keydown', onKeyDown);
});

onUnmounted(() => {
	stopDrag();
	window.removeEventListener('keydown', onKeyDown);
});
</script>
