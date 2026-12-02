/**
 * 클라이언트 전역(여러 번들이 공유하는 이름) 선언.
 * global.ts 가 globalThis 에 올리는 함수와 CDN 으로 로드되는 라이브러리를 선언한다.
 */
/// <reference types="jquery" />

declare function escapeHtml(text: string): string;
declare function parseMarkdown(text: string): string;
declare var katex: any;
declare var L: Record<string, any>;
declare var FB: any;
declare function handleLinkWarning(...args: any[]): any;

// 레거시 코드가 DOM/jQuery 값을 느슨하게 다루므로 넓은 타입을 허용한다.
interface Document {
	getElementById(elementId: string): any;
}
interface JQuery<TElement = HTMLElement> {
	val(): any;
	hotkey(f?: any, code?: any): JQuery<TElement>;
}
interface JQueryStatic {
	cookie: any;
}
interface Date {
	toGMTString(): string;
}
