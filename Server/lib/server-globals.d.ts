import "express-session";

declare module "express-session" {
	interface SessionData {
		profile?: any;
		passport?: any;
		createdAt?: any;
		[key: string]: any;
	}
}
