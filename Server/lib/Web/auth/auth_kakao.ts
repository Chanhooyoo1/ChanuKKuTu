import { libPath } from '../../sub/paths';
const authJson: Record<string, any> = require(libPath('sub/auth.json'));

type Done = (err: any, user?: any) => void;
type AuthProcess = (req: any, accessToken: string, MainDB: any, profile: Record<string, any>, done: Done) => void;

export const config: Record<string, any> = {
    strategy: require('passport-kakao').Strategy,
    color: '#FFDE00',
    fontColor: '#3C1E1E',
    vendor: 'kakao',
    displayName: 'withKakao'
}

export const strategyConfig: Record<string, any> = {
    clientID: authJson.kakao.clientID, // 보안을 위해서입니다.
    clientSecret: authJson.kakao.clientSecret,
    callbackURL: authJson.kakao.callbackURL,  // 이 방법을 사용하는 것을
    passReqToCallback: true,  // 적극 권장합니다.
    scope: ["profile_nickname", "profile_image"]
}

export const strategy = (authProcess: AuthProcess, MainDB: any, Ajae?: any) => {
    return (req: any, accessToken: string, refreshToken: string, profile: any, done: Done) => {
        const $p: Record<string, any> = {};

        $p.authType = "kakao";
        $p.id = profile.id.toString();
        $p.name = profile.username || profile.displayName;
        $p.title = profile.displayName || profile.username;
        $p.image = (profile._json && profile._json.properties && profile._json.properties.profile_image) || '/img/kkutu/guest.png';

        authProcess(req, accessToken, MainDB, $p, done);
    }
}