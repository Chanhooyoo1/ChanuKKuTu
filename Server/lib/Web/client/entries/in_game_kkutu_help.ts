import { createApp } from 'vue';
import HelpApp from '../components/help/HelpApp.vue';

function mountHelp() {
	const mountEl = document.createElement('div');
	mountEl.id = 'vue-help-controller';
	document.body.appendChild(mountEl);
	createApp(HelpApp).mount(mountEl);
}

if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', mountHelp);
} else {
	mountHelp();
}
