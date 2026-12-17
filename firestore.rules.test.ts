import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesText = fs.readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');

test('firestore.rules enforces Eight Pillars and Dirty Dozen security invariants', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2';/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(rulesText, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(rulesText, /allow list:\s*if\s*false;/);
  assert.match(rulesText, /allow list:\s*if.*resource\.data\.uid\s*==\s*request\.auth\.uid/);
  assert.match(rulesText, /incoming\(\)\.coins\s*==\s*existing\(\)\.coins\s*\+\s*1/);
  assert.match(rulesText, /incoming\(\)\.currentLevel\s*==\s*existing\(\)\.currentLevel\s*\+\s*1/);
  assert.match(rulesText, /get\(\/databases\/\$\(database\)\/documents\/users\/\$\(userId\)\)\.data\.uid\s*==\s*request\.auth\.uid/);
  assert.match(rulesText, /getAfter\(\/databases\/\$\(database\)\/documents\/users\/\$\(userId\)\)\.data\.updatedAt\s*==\s*request\.time/);
  assert.match(rulesText, /data\.type in \['LEVEL_REWARD', 'WITHDRAW'\]/);
  assert.doesNotMatch(rulesText, /'DEPOSIT'/);
  assert.match(rulesText, /w\.amount >= 100/);
  assert.match(rulesText, /\(existing\(\)\.coins - incoming\(\)\.coins\) >= 100/);
  assert.match(rulesText, /incoming\(\)\.coins == 0/);
  assert.doesNotMatch(rulesText, /incoming\(\)\.coins == existing\(\)\.coins \+ 1000/);
  assert.match(rulesText, /incoming\(\)\.starterBonusClaimed == false/);
  assert.match(rulesText, /allow update, delete:\s*if\s*false;/);
});
