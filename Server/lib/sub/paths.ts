import path = require('path');

const parentDir = path.resolve(__dirname, '..');
export const LIB_DIR = path.basename(parentDir) === 'dist'
	? path.resolve(parentDir, '..')
	: parentDir;
export const ROOT_DIR = path.resolve(LIB_DIR, '..', '..');

export function libPath(...segments: string[]): string {
	return path.join(LIB_DIR, ...segments);
}
