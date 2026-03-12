#!/usr/bin/env npx tsx

import * as fs from 'fs';
import * as path from 'path';

const filePath = path.join(process.cwd(), 'app/translations/page.tsx');
const content = fs.readFileSync(filePath, 'utf-8');

// Find the line with TranslationTable closing tag
const lines = content.split('\n');
let fixedLines: string[] = [];
let foundTableEnd = false;
let skipUntilLanguageManager = false;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  
  // Keep everything until we find the TranslationTable closing
  if (!foundTableEnd) {
    fixedLines.push(line);
    if (line.includes('/>') && lines[i-1]?.includes('getCompletionBg')) {
      foundTableEnd = true;
      skipUntilLanguageManager = true;
      // Add the closing brackets
      fixedLines.push('          )}');
      fixedLines.push('        </div>');
      fixedLines.push('      </div>');
      fixedLines.push('');
    }
  } else if (skipUntilLanguageManager) {
    // Skip everything until we find the LanguageManager with isOpen prop
    if (line.includes('isOpen={showLanguageManager}')) {
      skipUntilLanguageManager = false;
      fixedLines.push('      {/* Language Manager Modal */}');
      fixedLines.push('      <LanguageManager');
      fixedLines.push(line);
    }
  } else {
    // Keep the rest
    fixedLines.push(line);
  }
}

// Write the fixed content
fs.writeFileSync(filePath, fixedLines.join('\n'));
console.log('Fixed translations page!');