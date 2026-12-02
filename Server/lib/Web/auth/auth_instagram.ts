import { libPath } from '../../sub/paths';
const authJson: Record<string, any> = require(libPath('sub/auth.json'));

type Done = (err: any, user?: any) => void;
type AuthProcess = (req: any, accessToken: string, MainDB: any, profile: Record<string, any>, done: Done) => void;

export const config: Record<string, any> = {
    strategy: require('passport-instagram').Strategy,
    color: '#E74610',
    fontColor: '#FFFFFF',
    vendor: 'instagram',
    displayName: 'withInstagram'
}

export const strategyConfig: Record<string, any> = {
    clientID: authJson.instagram.clientID,
    clientSecret: authJson.instagram.clientSecret,
    callbackURL: authJson.instagram.callbackURL,
    passReqToCallback: true,
}

export const strategy = (authProcess: AuthProcess, MainDB: any, Ajae?: any) => {
    return (req: any, accessToken: string, refreshToken: string, profile: any, done: Done) => {
        const $p: Record<string, any> = {};

        // var fullname = profile.username+"#"+profile.discriminator;

        $p.authType = "instagram";
        $p.id = $p.authType+"-"+profile.id;
        $p.name = profile.username;
        $p.title = profile.username;
        $p.image = profile.avatar;

        authProcess(req, accessToken, MainDB, $p, done);
    }
}