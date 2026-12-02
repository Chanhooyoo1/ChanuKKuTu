import { libPath } from '../../sub/paths';
const authJson: Record<string, any> = require(libPath('sub/auth.json'));

type Done = (err: any, user?: any) => void;
type AuthProcess = (req: any, accessToken: string, MainDB: any, profile: Record<string, any>, done: Done) => void;

export const config: Record<string, any> = {
    strategy: require('passport-daldalso').Strategy,
    color: '#0F132F',
    fontColor: '#FFFFFF',
    vendor: 'daldalso',
    displayName: 'withDaldalso'
}
export const strategyConfig: Record<string, any> = {
    clientID: authJson.daldalso.clientID, // 보안을 위해서입니다.
    clientSecret: authJson.daldalso.clientSecret, // 이 방법을 사용하는 것을
    callbackURL: authJson.daldalso.callbackURL, // 적극 권장합니다.
    passReqToCallback: true
}

export const strategy = (authProcess: AuthProcess, MainDB: any, Ajae?: any) => {
    return (req: any, accessToken: string, refreshToken: string, o: any, done: Done) => {
		const $p: Record<string, any> = {};
		
		$p.authType = "daldalso";
		$p.id = o.id;
		$p.name = o.name;
		$p.title = o.name;
		$p.image = (o.profile && o.profile.image) || 'https://daldal.so/anonymous.png';
		$p.exordial = (o.profile && o.profile.text) || '';
		
		authProcess(req, accessToken, MainDB, $p, done);
    }
}