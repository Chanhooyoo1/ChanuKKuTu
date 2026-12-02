import { libPath } from '../../sub/paths';
const authJson: Record<string, any> = require(libPath('sub/auth.json'));

type Done = (err: any, user?: any) => void;
type AuthProcess = (req: any, accessToken: string, MainDB: any, profile: Record<string, any>, done: Done) => void;

export const config: Record<string, any> = {
    strategy: require('passport-facebook').Strategy,
    color: '#235EE3',
    fontColor: '#FFFFFF',
    vendor: 'facebook',
    displayName: 'withFacebook'
}

export const strategyConfig: Record<string, any> = {
    clientID: authJson.facebook.clientID, // 보안을 위해서입니다.
        clientSecret: authJson.facebook.clientSecret, // 이 방법을 사용하는 것을
        callbackURL: authJson.facebook.callbackURL, // 적극 권장합니다.
        profileFields: ['id' ,'name' , 'gender', 'age_range', 'displayName'],
        passReqToCallback: true
}

export const strategy = (authProcess: AuthProcess, MainDB: any, Ajae?: any) => {
    return (req: any, accessToken: string, refreshToken: string, profile: any, done: Done) => {
        const $p: Record<string, any> = {};

        $p.authType = "facebook";
        $p.id = profile.id;
        $p.name = profile.displayName;
        $p.title = profile.displayName;
        $p.image = "https://graph.facebook.com/"+profile.id+"/picture";

        /* 망할 셧다운제
        
        $p._age = profile.age_range;
        if(profile.birthday){
            $p.birth = doc.birthday.split('/').map(Number);
        }
        $p.isAjae = Ajae($p.birth, $p._age);
        */
        // $p.sex = profile.gender;
    
        authProcess(req, accessToken, MainDB, $p, done);
    }
}