/** サイトを作るときに、コラムの一覧を dist/columns.json に書き出す。AIの中継が読みに来る。npm run build の終わりに動く */
import { writeFileSync } from 'node:fs';
import { cards } from '../src/lib/columns';
const l = cards(); writeFileSync('dist/columns.json', JSON.stringify(l)); console.log(`コラム ${l.length}本を dist/columns.json に書き出した`);
