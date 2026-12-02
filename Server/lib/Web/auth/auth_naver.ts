import { libPath } from '../../sub/paths';
const authJson: Record<string, any> = require(libPath('sub/auth.json'));

type Done = (err: any, user?: any) => void;
type AuthProcess = (req: any, accessToken: string, MainDB: any, profile: Record<string, any>, done: Done) => void;

export const config: Record<string, any> = {
    strategy: require('passport-naver').Strategy,
    color: '#1EC800',
    fontColor: '#FFFFFF',
    vendor: 'naver',
    displayName: 'withNaver'
}

export const strategyConfig: Record<string, any> = {
    clientID: authJson.naver.clientID, // 보안을 위해서입니다.
    clientSecret: authJson.naver.clientSecret, // 이 방법을 사용하는 것을
    callbackURL: authJson.naver.callbackURL, // 적극 권장합니다.
    passReqToCallback: true
}

export const strategy = (authProcess: AuthProcess, MainDB: any, Ajae?: any) => {
    return (req: any, accessToken: string, refreshToken: string, profile: any, done: Done) => {
        const $p: Record<string, any> = {};

        $p.authType = "naver";
        $p.id = profile.id;
        $p.name = profile.displayName;
        $p.title = profile.displayName;
        $p.image = (profile._json && profile._json.profile_image) || '/img/kkutu/guest.png';
        
        /* 망할 셧다운제
        $p._age = profile._json.age.split('-').map(Number);
        $p._age = { min: ($p._age[0] || 0) - 1, max: $p._age[1] - 1 };
        $p.birth = profile._json.birthday.split('-').map(Number);
        if(MONTH < $p.birth[0] || (MONTH == $p.birth[0] && DATE < $p.birth[1])){
            $p._age.min--;
            $p._age.max--;
        }
        $p.isAjae = Ajae($p.birth, $p._age);
        */
        // $p.sex = profile[0].gender[0];

        authProcess(req, accessToken, MainDB, $p, done);
    }
}