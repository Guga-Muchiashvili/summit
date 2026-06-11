// ბაზის ექსპორტი JSON-ში (backup).
import { writeFileSync } from 'node:fs';
import { readAll } from '../db.js';

const dbDoc = await readAll();
writeFileSync('.data/export.json', JSON.stringify(dbDoc, null, 2), 'utf8');
console.log('✓ exported to .data/export.json (goals:', dbDoc.goals.length, 'tasks:', dbDoc.tasks.length, 'calendar:', dbDoc.calendarConn.mode + ')');
