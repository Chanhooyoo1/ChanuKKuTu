import https = require('https');
import { libPath } from "./paths";
const GLOBAL: Record<string, any> = require(libPath("sub/global.json"));

export const verifyRecaptcha = (responseToken: string, remoteIp: string, callback: (success: boolean) => void): void => {
    const verifyUrl = `https://google.com/recaptcha/api/siteverify?secret=${encodeURIComponent(GLOBAL.GOOGLE_RECAPTCHA_SECRET_KEY || '')}&response=${encodeURIComponent(responseToken || '')}&remoteip=${encodeURIComponent(remoteIp || '')}`;
    https.get(verifyUrl, (res) => {
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => { body += chunk; });
        res.on('end', () => {
            try {
                const responseBody = JSON.parse(body);
                callback(Boolean(responseBody.success));
            } catch (e) {
                callback(false);
            }
        });
    }).on('error', () => {
        callback(false);
    });
};
