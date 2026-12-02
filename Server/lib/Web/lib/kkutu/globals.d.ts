/**
 * Rule the words! KKuTu Online
 * Global TypeScript Declarations for KKuTu Client Game Rules
 */

declare var global: any;
declare var grecaptcha: any;
declare var checkAge: any;

interface Window {
	openWardrobe: any;
}
declare var $stage: any;
declare var TICK: number;
declare var mobile: boolean;
declare var audioContext: any;
declare var DATA: any;

declare function clearBoard(): void;
declare function drawRound(round: number): void;
declare function getCharText(char?: any, subChar?: any, wordLength?: any): string;
declare function playSound(name: string, loop?: boolean): any;
declare function stopSound(name: string): void;
declare function stopAllSounds(): void;
declare function playBGM(name: string): void;
declare function stopBGM(): void;
declare function recordEvent(name?: any, data?: any): void;
declare function clearTrespasses(): void;
declare function addInterval(cb: Function, tick: number, ...args: any[]): any;
declare function addTimeout(cb: Function, ms: number, ...args: any[]): any;
declare function turnGoing(): void;
declare function addScore(id: string, score: number): void;
declare function updateScore(id: string, score: number): any;
declare function getScore(id: string): number;
declare function drawObtainedScore(uc: any, sc: any): any;
declare function checkFailCombo(id?: string): void;
declare function pushDisplay(val?: any, mean?: any, theme?: any, wc?: any, isAttack?: any, isDefense?: any): void;
declare function pushHint(hint: any): void;
declare function pushHistory(text?: any, mean?: any, theme?: any, wc?: any, isAttack?: any, isDefense?: any): void;
declare function processWord(char?: any, mean?: any, theme?: any, types?: any): string;
declare function send(type: string, data?: any, toMaster?: boolean): void;
declare function loading(text?: string): void;
declare function showAlert(msg: string): void;
declare function showConfirm(msg: string, onOk?: Function, onCancel?: Function): void;
declare function showDialog($d: any, noToggle?: boolean): boolean;

interface KKuTuClientData {
	[key: string]: any;
}
