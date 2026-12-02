import { createApp } from 'vue';
import { createPinia } from 'pinia';
import PortalServerBox from '../components/portal/PortalServerBox.vue';

function mountPortal() {
	const sideContainer = document.querySelector('.lp-side');
	if (!sideContainer) return;

	sideContainer.innerHTML = '<div id="vue-portal-server-box"></div>';
	const app = createApp(PortalServerBox);
	app.use(createPinia());
	app.mount('#vue-portal-server-box');
}

if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', mountPortal);
} else {
	mountPortal();
}
