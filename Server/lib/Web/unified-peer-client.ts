import https = require('https');
import crypto = require('crypto');
import Ticket = require('../sub/unified-ticket');
var PREFIX='/unified/client',DATA='/unified/data';
function readPath(path){return /^\/api\/(theme|developer-ui|wordbooks(?:\/[^/?]+\/words)?)$/.test(path) || /^\/dict\/[^/?]+$/.test(path) || path==='/soundpacks' || path==='/shop';}
function request(config,path,method,body,headers,limit){return new Promise<any>(function(resolve,reject){
  var url=new URL(path,config.authorityOrigin),done=false;
  function finish(err?: any,value?: any){if(done)return;done=true;err?reject(err):resolve(value);}
  if(url.origin!==new URL(config.authorityOrigin).origin)return finish(Error('Invalid origin'));
  var data=body||'',req=https.request(url,{method:method,timeout:12000,headers:Object.assign({'Accept-Encoding':'identity'},headers||{},method==='POST'?{'Content-Type':'application/x-www-form-urlencoded','Content-Length':Buffer.byteLength(data)}:{})},function(res){
    var chunks=[],size=0;res.on('data',function(chunk){size+=chunk.length;if(size>(limit||8*1024*1024)){res.destroy();finish(Error('Oversize'));}else chunks.push(chunk);});
    res.on('error',function(e){finish(e);});res.on('end',function(){finish(null,{status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks)});});
  });req.on('timeout',function(){req.destroy();finish(Error('Timeout'));});req.on('error',function(e){finish(e);});req.end(data);
});}
// Root-relative resources in both the document and the compiled game client must
// resolve to the exact compatible client version, without replacing Chanu files.
function paths(text){
  return text.replace(/https:\/\/kkutugame\.kr(?=\/(?:js|css|img|lib|language|media|legacy|site-ad-image)\/)/g,'')
    .replace(/(["'(=])\/(js|css|img|lib|language|media|legacy|site-ad-image)\//g,'$1'+PREFIX+'/$2/');
}
function documentHTML(html){
  // Keep the authority DOM, UI scripts, CSS, character art and audio together.
  // Only login/account actions and ads are local to the peer and are excluded.
  html=html.replace(/<script\b[^>]*src=["'][^"']*(?:adblock-gate|move-ui|site-ads|site-notices|account-ui|guest-privacy|playtime-reminder)\.js[^"']*["'][^>]*>[\s\S]*?<\/script>/gi,'');
  html=html.replace(/<script\b[^>]*src=["']https:\/\/(?:pagead2\.googlesyndication\.com|www\.google\.com\/recaptcha)[^"']*["'][^>]*>[\s\S]*?<\/script>/gi,'');
  html=html.replace(/<script\b[^>]*src=["'][^"']*\/new-ui\.js[^"']*["'][^>]*>/gi,function(tag){
    return tag.replace(/\sdata-(?:active|forced)=["'][^"']*["']/gi,'').replace(/>$/,' data-active="1" data-forced="1">');
  });
  html=paths(html);
  return html.replace(/(<head[^>]*>)/i,'$1<script src="/js/unified-peer-page.js?v=20261015-korea-new-ui-1"></script><link rel="stylesheet" href="/css/unified-peer-theme.css?v=20261015-korea-new-ui-1">');
}
export { paths, documentHTML, readPath };
export const install = function (app: any, DB: any, config: any, services: any) {
  function available(res){if(!config.enabled||!services.secret()){res.status(503).send('연동서버 연결을 아직 설정하지 않았습니다.');return false;}return true;}
  function noCache(res){res.set('Cache-Control','no-store');res.set('Referrer-Policy','no-referrer');}
  function fail(res){if(!res.headersSent)res.status(503).send('연동서버 연결에 실패했습니다. 차누끄투에서 다시 입장해 주세요.');}
  function sessionFailure(res,reason){
    // Never redirect play back to join automatically: an unavailable session
    // store/cookie or inconsistent worker session must not start a login loop.
    noCache(res);
    res.status(409).type('html').send('<!doctype html><html lang="ko"><meta charset="utf-8"><title>연동 접속 확인</title><body><h1>연동 접속 정보가 유지되지 않았습니다.</h1><p>'+reason+'</p><p>차누 운영자는 웹 서버의 세션 저장소, 쿠키 설정, 여러 웹 프로세스의 세션 공유를 확인해 주세요.</p><p><a href="/unified/join">다시 접속</a> · <a href="/">메인으로</a></p></body></html>');
  }

  var browserSessions=require('./unified-browser-session').create(services.pg);
  function member(req){return new Promise<any>(function(resolve,reject){
    if(!DB.session||!DB.users)return reject(Error('Database not ready'));
    var id=req.sessionID || (req.session&&req.session.id);
    if(!id)return resolve(null);
    DB.session.findOne(['_id',id]).on(function(row){
      var profile=row&&row.profile;
      try{if(typeof profile==='string')profile=JSON.parse(profile);}catch(e){return resolve(null);}
      if(!profile||!profile.id||profile.guest||profile.federationGuest||/^guest(?::|$)/i.test(String(profile.id)))return resolve(null);
      DB.users.findOne(['_id',profile.id]).on(function(user){
        // A session alone must not manufacture membership or bypass a ban.
        if(!user)return resolve(null);
        if(user.black&&(!user.blockedUntil||Number(user.blockedUntil)>Date.now()))return reject(Error('Member blocked'));
        resolve(profile);
      });
    });
  });}
  app.get('/unified/join',function(req,res){
    noCache(res);if(!available(res))return;
    member(req).then(function(profile){
      if(!profile)return res.redirect(303,'/login');
      return browserSessions.get(req,profile.id).then(function(previous){
        if(previous)return res.redirect(303,'/unified/play?server=1');
        return services.status().then(function(state){
          if(!state.online)return res.status(503).send('연동서버가 준비 중입니다. 잠시 후 다시 입장하세요.');
          if(state.count>=10)return res.status(503).send('연동서버 정원이 찼습니다.');
          var token=Ticket.sign(profile,config,services.secret()),claim=Ticket.verify(token,config,services.secret());
          return services.issuanceDB().then(function(){return services.pg().query('INSERT INTO kkutu_unified_issued (jti,digest,expires_at) VALUES ($1,$2,$3)',[claim.jti,crypto.createHash('sha256').update(token).digest('hex'),claim.exp]);}).then(function(){
            return request(config,'/unified/exchange','POST','ticket='+encodeURIComponent(token),{},16384);
          }).then(function(reply){
            if(reply.status!==200)throw Error('Exchange failed');
            var data=JSON.parse(reply.body.toString('utf8'));
            return browserSessions.put(req,profile.id,data.sid).then(function(){
              res.redirect(303,'/unified/play?server=1');
              browserSessions.cleanup().catch(function(){});
              services.pg().query('DELETE FROM kkutu_unified_issued WHERE expires_at<$1',[Date.now()]).catch(function(){});
            });
          });
        });
      });
    }).catch(function(e){if(e.message==='Member blocked')return res.status(403).send('이용이 제한된 계정입니다.');fail(res);});
  });
  app.get('/unified/play',function(req,res){
    noCache(res);if(!available(res))return;
    member(req).then(function(profile){
      if(!profile)return sessionFailure(res,'회원 로그인 정보를 확인하지 못했습니다. (MEMBER_SESSION_MISSING)');
      return browserSessions.get(req,profile.id).then(function(remote){
        if(!remote)return sessionFailure(res,'연동 접속 정보가 없거나 만료되었습니다. 다시 접속해 주세요. (REMOTE_MISSING)');
        return request(config,'/unified/render','POST','sid='+encodeURIComponent(remote.sid),{'User-Agent':req.get('user-agent')||'', 'Accept-Language':req.get('accept-language')||'ko', 'Cookie':'kkutu_new_ui=1'},4*1024*1024).then(function(reply){
          if(reply.status!==200)return browserSessions.remove(req).then(function(){throw Error('Render failed');});
          res.type('html').send(documentHTML(reply.body.toString('utf8')));
        });
      });
    }).catch(function(e){if(e.message==='Member blocked')return res.status(403).send('이용이 제한된 계정입니다.');fail(res);});
  });
  // Public static assets only. No cookies, credentials, arbitrary URLs or
  // redirects are forwarded. The game WebSockets connect directly to authority.
  app.get('/unified/client/*',function(req,res){
    if(!available(res))return;
    var path=String(req.params[0]||'');
    if(!/^(?:(?:js|css|img|lib|language|media|legacy)\/[A-Za-z0-9_.\-/]+|site-ad-image\/[0-9]+)$/.test(path)||path.split('/').some(function(p){return p==='..'||p==='.';}))return res.status(400).end();
    var query=req.originalUrl.indexOf('?')>=0?req.originalUrl.slice(req.originalUrl.indexOf('?')):'';
    if(query.length>2000)return res.status(400).end();
    request(config,'/'+path+query,'GET',null,{},/^media\//.test(path)?64*1024*1024:8*1024*1024).then(function(reply){
      if(reply.status!==200)return res.status(reply.status>=300&&reply.status<400?502:reply.status).end();
      var type=reply.headers['content-type']||'application/octet-stream',body=reply.body;
      if(/(?:javascript|text\/css)/i.test(type))body=Buffer.from(paths(body.toString('utf8')));
      res.set('Content-Type',type);res.set('Cache-Control','public, max-age=300');res.send(body);
    }).catch(function(){if(!res.headersSent)res.status(502).end();});
  });
  app.get('/unified/data/*',function(req,res){
    noCache(res);if(!available(res))return;
    var path='/'+String(req.params[0]||'');
    if(!readPath(path))return res.status(403).json({error:'Unsupported unified request'});
    var query=req.originalUrl.indexOf('?')>=0?req.originalUrl.slice(req.originalUrl.indexOf('?')):'';
    if(query.length>2000)return res.status(400).end();
    member(req).then(function(profile){
      if(!profile)return res.status(403).json({error:'Member login required'});
      return browserSessions.get(req,profile.id).then(function(remote){
        if(!remote)return res.status(403).json({error:'Not connected'});
        return request(config,path+query,'GET',null,{},2*1024*1024).then(function(reply){res.status(reply.status>=300&&reply.status<400?502:reply.status).set('Content-Type',reply.headers['content-type']||'application/json').send(path==='/api/developer-ui'?Buffer.from(paths(reply.body.toString('utf8'))):reply.body);});
      });
    }).catch(function(){if(!res.headersSent)res.status(502).json({error:'Unavailable'});});
  });
  app.all('/unified/blocked',function(req,res){res.status(403).json({error:'연동서버에서는 원래 계정의 보관함과 데이터를 변경하지 않습니다.'});});
};
