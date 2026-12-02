import { libPath } from '../../sub/paths';
const authJson: Record<string, any> = require(libPath('sub/auth.json'));

type Done = (err: any, user?: any) => void;
type AuthProcess = (req: any, accessToken: string, MainDB: any, profile: Record<string, any>, done: Done) => void;

export const config: Record<string, any> = {
    strategy: require('passport-twitch').Strategy,
    color: '#5C4EB0',
    fontColor: '#FFFFFF',
    vendor: 'twitch',
    displayName: 'withTwitch'
}

export const strategyConfig: Record<string, any> = {
    clientID: authJson.twitch.clientID,
    clientSecret: authJson.twitch.clientSecret,
    callbackURL: authJson.twitch.callbackURL,
    passReqToCallback: true,
    scope: "user_read"
}

export const strategy = (authProcess: AuthProcess, MainDB: any, Ajae?: any) => {
    return (req: any, accessToken: string, refreshToken: string, profile: any, done: Done) => {
        const $p: Record<string, any> = {};

        // var fullname = profile.username+"#"+profile.discriminator;

        $p.authType = "twitch";
        $p.id = $p.authType+"-"+profile.id;
        $p.name = profile.username;
        $p.title = profile.username;
        $p.image = profile.avatar;

        authProcess(req, accessToken, MainDB, $p, done);
    }
}