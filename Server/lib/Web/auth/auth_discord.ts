import { libPath } from '../../sub/paths';
const authJson: Record<string, any> = require(libPath('sub/auth.json'));

type Done = (err: any, user?: any) => void;
type AuthProcess = (req: any, accessToken: string, MainDB: any, profile: Record<string, any>, done: Done) => void;

export const config: Record<string, any> = {
    strategy: require('passport-discord').Strategy,
    color: '#7289DA',
    fontColor: '#FFFFFF',
    vendor: 'discord',
    displayName: 'withDiscord'
}

export const strategyConfig: Record<string, any> = {
    clientID: authJson.discord.clientID,
    clientSecret: authJson.discord.clientSecret,
    callbackURL: authJson.discord.callbackURL,
    passReqToCallback: true,
    scope: "identify"
}

export const strategy = (authProcess: AuthProcess, MainDB: any, Ajae?: any) => {
    return (req: any, accessToken: string, refreshToken: string, profile: any, done: Done) => {
        const $p: Record<string, any> = {};

        // var fullname = profile.username+"#"+profile.discriminator;

        $p.authType = "discord";
        $p.id = $p.authType+"-"+profile.id;
        $p.name = profile.username;
        $p.title = profile.username;
        $p.image = `https://cdn.discordapp.com/avatars/${profile.id}/${profile.avatar}.png`;

        authProcess(req, accessToken, MainDB, $p, done);
    }
}