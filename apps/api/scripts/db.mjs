// PostgreSQL สำหรับพัฒนาในเครื่อง ข้อมูลอยู่ใน .pgdata กด Ctrl+C เพื่อหยุด
import { existsSync } from 'node:fs';
import EmbeddedPostgres from 'embedded-postgres';

const databaseDir = new URL('../.pgdata', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const pg = new EmbeddedPostgres({
  databaseDir: decodeURIComponent(databaseDir), user: 'postgres', password: 'postgres', port: 5433, persistent: true,
  initdbFlags: ['--encoding=UTF8', '--locale=C'], postgresFlags: ['-c', 'listen_addresses=127.0.0.1'],
});
const fresh = !existsSync(new URL('../.pgdata/PG_VERSION', import.meta.url));
if (fresh) await pg.initialise();
await pg.start();
if (fresh) await pg.createDatabase('printdrop');
console.log('database ready on 127.0.0.1:5433');
