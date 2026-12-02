import crypto = require('crypto');
// The site's profile-only PgSessionStore discards arbitrary Express fields.
// This separate table stores only federation state and never changes that store.
export const create = function (pg: () => any) {
  let ready: Promise<any> | null = null;
  function ensure(){
    if(!ready)ready=pg().query('CREATE TABLE IF NOT EXISTS kkutu_unified_browser_session (browser_hash text PRIMARY KEY, subject text NOT NULL, sid text NOT NULL, expires_at bigint NOT NULL)').catch(function(e){ready=null;throw e;});
    return ready;
  }
  function key(req: any): string {
    const sid=req.sessionID || (req.session&&req.session.id);
    if(typeof sid!=='string'||sid.length<8)throw Error('Missing browser session');
    return crypto.createHash('sha256').update(sid).digest('hex');
  }
  return {
    get:function(req: any,subject: any){const hash=key(req);return ensure().then(function(){return pg().query('SELECT subject,sid,expires_at FROM kkutu_unified_browser_session WHERE browser_hash=$1 AND subject=$2 AND expires_at>$3',[hash,String(subject),Date.now()]);}).then(function(result){var row=result.rows&&result.rows[0];return row?{sid:row.sid,subject:row.subject,expires:Number(row.expires_at)}:null;});},
    put:function(req: any,subject: any,sid: any){const hash=key(req);if(!/^unified-[a-f0-9]{48}$/.test(sid))throw Error('Invalid remote session');return ensure().then(function(){return pg().query('INSERT INTO kkutu_unified_browser_session (browser_hash,subject,sid,expires_at) VALUES ($1,$2,$3,$4) ON CONFLICT (browser_hash) DO UPDATE SET subject=EXCLUDED.subject,sid=EXCLUDED.sid,expires_at=EXCLUDED.expires_at',[hash,String(subject),sid,Date.now()+2*3600000]);});},
    remove:function(req: any){const hash=key(req);return ensure().then(function(){return pg().query('DELETE FROM kkutu_unified_browser_session WHERE browser_hash=$1',[hash]);});},
    cleanup:function(){return ensure().then(function(){return pg().query('DELETE FROM kkutu_unified_browser_session WHERE expires_at<$1',[Date.now()]);});}
  };
};
