import { createApp } from 'vue';
import GwalliApp from '../components/gwalli/GwalliApp.vue';

function mountGwalli() {
	const middle = document.getElementById('Middle');
	if (!middle) return;
	middle.innerHTML = '<div id="gwalli-vue-mount"></div>';
	createApp(GwalliApp).mount('#gwalli-vue-mount');
}

if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', mountGwalli);
} else {
	mountGwalli();
}
