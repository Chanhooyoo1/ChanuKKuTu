import { libPath } from '../../sub/paths';
const authJson: Record<string, any> = require(libPath('sub/auth.json'));

type Done = (err: any, user?: any) => void;
type AuthProcess = (req: any, accessToken: string, MainDB: any, profile: Record<string, any>, done: Done) => void;

export const config: Record<string, any> = {
    strategy: require('passport-line').Strategy,
    color: '#1EC800',
    fontColor: '#FFFFFF',
    vendor: 'line',
    displayName: 'withLine'
}

export const strategyConfig: Record<string, any> = {
    channelID: authJson.line.clientID,
    channelSecret: authJson.line.clientSecret,
    callbackURL: authJson.line.callbackURL,
    passReqToCallback: true,
}

export const strategy = (authProcess: AuthProcess, MainDB: any, Ajae?: any) => {
    return (req: any, accessToken: string, refreshToken: string, profile: any, done: Done) => {
        const $p: Record<string, any> = {};

        // var fullname = profile.username+"#"+profile.discriminator;

        $p.authType = "line";
        $p.id = $p.authType+"-"+profile.id;
        $p.name = profile.displayName;
        $p.title = profile.displayName;
        $p.image = profile.avatar;

        authProcess(req, accessToken, MainDB, $p, done);
    }
}
