import File = require("fs");
import { libPath } from "./paths";

declare global {
	var isPublic: boolean;
}

global.isPublic = false;

export let ready: ((isPublic: boolean) => void) | undefined;
export const setReady = (cb: (isPublic: boolean) => void): void => {
	ready = cb;
};

File.readFile(libPath("sub/pub.txt"), (err, doc) => {
	if (doc) {
		global.isPublic = true;
	}
	if (ready) ready(global.isPublic);
});
