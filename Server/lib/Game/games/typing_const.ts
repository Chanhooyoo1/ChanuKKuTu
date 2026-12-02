import File = require('fs');
import { libPath } from '../../sub/paths';

export const PROVERBS: Record<string, string[]> = {
	'ko': [],
	'en': []
};

File.readFile(libPath('data/proverbs.txt'), (err, res) => {
	if (err) throw Error(err.toString());
	const db = res.toString().split('~~~');

	db.forEach((item) => {
		const lang = item.slice(0, 2);

		PROVERBS[lang] = item.slice(3).split('\n');
	});
});
