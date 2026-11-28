const limit = 100000000;
export class InputError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}
function check(condition, message, status) {
  if (!condition) throw new InputError(message, status);
}
function money(value, min = 0) {
  check(Number.isSafeInteger(value) && value >= min && value <= limit, 'Enter a valid amount in pounds and pence.');
  return value;
}
export function install(sql) {
  sql.exec(`CREATE TABLE IF NOT EXISTS event (id INTEGER PRIMARY KEY, version INTEGER, raised INTEGER, goal INTEGER);
    INSERT OR IGNORE INTO event VALUES (1,0,NULL,NULL);
    CREATE TABLE IF NOT EXISTS donations (ref TEXT PRIMARY KEY, name TEXT, amount INTEGER, seq INTEGER UNIQUE, announced INTEGER, removed INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS receipts (id TEXT PRIMARY KEY, payload TEXT, version INTEGER);
    CREATE TABLE IF NOT EXISTS audit (version INTEGER PRIMARY KEY, stamp INTEGER, action TEXT, previous TEXT, address TEXT);`);
}
const rows = (sql, query, ...args) => Array.from(sql.exec(query, ...args));
const one = (sql, query, ...args) => rows(sql, query, ...args)[0];
export function snapshot(sql) {
  const event = one(sql,'SELECT version,raised,goal FROM event WHERE id=1');
  const latest = one(sql,'SELECT name,amount FROM donations WHERE removed=0 ORDER BY seq DESC LIMIT 1') || null;
  return {...event,latest};
}
export function entries(sql) {
  return rows(sql,'SELECT ref,name,amount FROM donations WHERE removed=0 ORDER BY seq DESC');
}
export function catchup(sql, since) {
  return rows(sql,'SELECT seq,name,amount FROM donations WHERE announced=1 AND removed=0 AND seq>? ORDER BY seq',since);
}
export function apply(sql, cmd, address, now = Date.now()) {
  check(cmd && typeof cmd === 'object' && !Array.isArray(cmd),'Invalid change.');
  check(/^[a-zA-Z0-9-]{12,64}$/.test(cmd.id || ''),'Invalid save reference.');
  const payload = JSON.stringify(cmd);
  const old = one(sql,'SELECT payload FROM receipts WHERE id=?',cmd.id);
  if (old) {check(old.payload === payload,'This save reference was already used.',409);return {repeat:true};}
  const before = snapshot(sql);
  check(cmd.version === before.version,'Another Rebel saved first. Reload and compare the entries.',409);
  check(['totals','add','edit','remove'].includes(cmd.action),'Unknown action.');
  const raised=money(cmd.raised), goal=money(cmd.goal,1), version=before.version+1;
  let previous=null, alert=null;
  if (cmd.action !== 'totals') {
    check(typeof cmd.ref==='string' && /^[a-z0-9][a-z0-9._-]{0,63}$/.test(cmd.ref),'Use a short lowercase donation reference.');
    previous=one(sql,'SELECT * FROM donations WHERE ref=?',cmd.ref) || null;
    if (cmd.action === 'add') check(!previous,'That donation reference has already been recorded.',409);
    else check(previous && !previous.removed,'This entry is no longer available.',409);
    if (cmd.action==='remove') sql.exec('UPDATE donations SET removed=1 WHERE ref=?',cmd.ref);
    else {
      check(typeof cmd.name === 'string' && cmd.name.length<=80 && !/[\u0000-\u001f]/.test(cmd.name),'Use a public name of up to 80 characters.');
      const name=cmd.name.trim() || 'Anonymous', amount=cmd.amount===null ? null : money(cmd.amount,1);
      if (cmd.action==='edit') sql.exec('UPDATE donations SET name=?,amount=? WHERE ref=?',name,amount,cmd.ref);
      else {
        check(typeof cmd.announce==='boolean','Choose whether to show an alert.');
        sql.exec('INSERT INTO donations (ref,name,amount,seq,announced) VALUES (?,?,?,?,?)',cmd.ref,name,amount,version,Number(cmd.announce));
        if(cmd.announce) alert={seq:version,name,amount};
      }
    }
  }
  sql.exec('UPDATE event SET version=?,raised=?,goal=? WHERE id=1',version,raised,goal);
  sql.exec('INSERT INTO receipts VALUES (?,?,?)',cmd.id,payload,version);
  sql.exec('INSERT INTO audit VALUES (?,?,?,?,?)',version,now,cmd.action,JSON.stringify({before,previous}),address);
  return {state:snapshot(sql),alert};
}
export function expireAddresses(sql,now=Date.now()){
  sql.exec('UPDATE audit SET address=NULL WHERE address IS NOT NULL AND stamp<=?',now-7*86400000);
  return one(sql,'SELECT MIN(stamp) AS oldest FROM audit WHERE address IS NOT NULL').oldest;
}
