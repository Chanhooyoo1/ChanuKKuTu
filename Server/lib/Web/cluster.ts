/**
 * Rule the words! KKuTu Online
 * Copyright (C) 2017 JJoriping(op@jjo.kr)
 * 
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 * 
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 * 
 * You should have received a copy of the GNU General Public License
 * along with this program. If not, see <http://www.gnu.org/licenses/>.
 */
import path = require("path");
import { ROOT_DIR } from "../sub/paths";
const SETTINGS: Record<string, any> = require(path.join(ROOT_DIR, "settings.json"));
import Cluster from "cluster";

const CPU = Number(process.argv[2]); //require("os").cpus().length;

if (SETTINGS['server-name']) process.env['KKT_SV_NAME'] = SETTINGS['server-name'];

if (isNaN(CPU) || CPU < 1) {
	console.log(`Invalid CPU Number ${CPU}`);
	process.exit(1);
} else if (Cluster.isMaster) {
	const workerKeys: Record<number, string> = {};
	const spawnWorker = (wsKey: string) => {
		const w = Cluster.fork({ SERVER_NO_FORK: "true", WS_KEY: wsKey });
		workerKeys[w.process.pid] = wsKey;
	};

	for (let i = 0; i < CPU; i++) {
		spawnWorker(String(i + 1));
	}
	Cluster.on('exit', function (w, code, signal) {
		const wsKey = workerKeys[w.process.pid] || "1";
		delete workerKeys[w.process.pid];
		console.log(`Worker ${w.process.pid} (WS_KEY=${wsKey}) died (code=${code}, signal=${signal}). Restarting...`);
		spawnWorker(wsKey);
	});
} else {
	require("./main.js");
}
