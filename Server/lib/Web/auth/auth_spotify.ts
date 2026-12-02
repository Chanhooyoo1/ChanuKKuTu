import { libPath } from '../../sub/paths';
const authJson: Record<string, any> = require(libPath('sub/auth.json'));

type Done = (err: any, user?: any) => void;
type AuthProcess = (req: any, accessToken: string, MainDB: any, profile: Record<string, any>, done: Done) => void;

export const config: Record<string, any> = {
    strategy: require('passport-spotify').Strategy,
    color: '#1ED760',
    fontColor: '#000000',
    vendor: 'spotify',
    displayName: 'withSpotify'
}

export const strategyConfig: Record<string, any> = {
    clientID: authJson.spotify.clientID,
    clientSecret: authJson.spotify.clientSecret,
    callbackURL: authJson.spotify.callbackURL,
    passReqToCallback: true
}

export const strategy = (authProcess: AuthProcess, MainDB: any, Ajae?: any) => {
    return (req: any, accessToken: string, refreshToken: string, profile: any, done: Done) => {
        const $p: Record<string, any> = {};
		
		// var fullname = profile.username+"#"+profile.discriminator;

        $p.authType = "spotify";
        $p.id = $p.authType+"-"+profile.id;
        $p.name = profile.displayName;
        $p.title = profile.displayName;
        $p.image = (profile._json && profile._json.profile_image) || '/img/kkutu/guest.png';

        authProcess(req, accessToken, MainDB, $p, done);
    }
}