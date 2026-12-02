/**
 * 볕뉘 수정사항
 * 보안처리 관련 코드 생성
 */

import Const = require('../const');
import File = require('fs');

interface SecureOptions {
    pfx?: Buffer;
    key?: Buffer;
    cert?: Buffer;
    ca?: Buffer;
}

const secure = (): SecureOptions => {
    const options: SecureOptions = {};
    if (Const.SSL_OPTIONS.isPFX == true) {
        options.pfx = File.readFileSync(Const.SSL_OPTIONS.PFX);
    } else {
        options.key = File.readFileSync(Const.SSL_OPTIONS.PRIVKEY);
        options.cert = File.readFileSync(Const.SSL_OPTIONS.CERT);
        if (Const.SSL_OPTIONS.isCA == true) {
            options.ca = File.readFileSync(Const.SSL_OPTIONS.CA);
        }
    }
    return options;
};

export = secure;
