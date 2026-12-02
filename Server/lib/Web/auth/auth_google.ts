import { libPath } from '../../sub/paths';
const authJson: Record<string, any> = require(libPath('sub/auth.json'));

type Done = (err: any, user?: any) => void;
type AuthProcess = (req: any, accessToken: string, MainDB: any, profile: Record<string, any>, done: Done) => void;

export const config: Record<string, any> = {
    strategy: require('passport-google-oauth2').Strategy,
    color: '#FFFFFF',
    fontColor: '#000000',
    vendor: 'google',
    displayName: 'withGoogle'
}

export const strategyConfig: Record<string, any> = {
    clientID: authJson.google.clientID, // 보안을 위해서입니다.
    clientSecret: authJson.google.clientSecret, // 이 방법을 사용하는 것을
    callbackURL: authJson.google.callbackURL, // 적극 권장합니다.
    passReqToCallback: true,
    scope: ['profile', 'email']
}

export const strategy = (authProcess: AuthProcess, MainDB: any, Ajae?: any) => {
    return (req: any, accessToken: string, refreshToken: string, profile: any, done: Done) => {
        const $p: Record<string, any> = {};

        $p.authType = "google";
        $p.id = profile.id;
        $p.name = (profile.name && profile.name.familyName ? profile.name.familyName + ' ' : '') + (profile.name && profile.name.givenName ? profile.name.givenName : (profile.displayName || ''));
        $p.title = profile.nickname || profile.displayName || $p.name;
        $p.image = (profile.photos && profile.photos[0] && profile.photos[0].value) || '/img/kkutu/guest.png';

        authProcess(req, accessToken, MainDB, $p, done);
    }
}