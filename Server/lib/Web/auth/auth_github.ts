import { libPath } from '../../sub/paths';
const authJson: Record<string, any> = require(libPath('sub/auth.json'));

type Done = (err: any, user?: any) => void;
type AuthProcess = (req: any, accessToken: string, MainDB: any, profile: Record<string, any>, done: Done) => void;

export const config: Record<string, any> = {
    strategy: require('passport-github').Strategy,
    color: '#B6B9BD',
    fontColor: '#000000',
    vendor: 'github',
    displayName: 'withGithub'
}

export const strategyConfig: Record<string, any> = {
    clientID: authJson.github.clientID, // 보안을 위해서입니다.
    clientSecret: authJson.github.clientSecret, // 이 방법을 사용하는 것을
    callbackURL: authJson.github.callbackURL, // 적극 권장합니다.
    passReqToCallback: true,
}

export const strategy = (authProcess: AuthProcess, MainDB: any, Ajae?: any) => {
    return (req: any, accessToken: string, refreshToken: string, profile: any, done: Done) => {
        const $p: Record<string, any> = {};

        // var fullname = profile.username+"#"+profile.discriminator;

        $p.authType = "github";
        $p.id = $p.authType+"-"+profile.id;
        $p.name = profile.username;
        $p.title = profile.username;
        $p.image = profile.avatar;

        authProcess(req, accessToken, MainDB, $p, done);
    }
}