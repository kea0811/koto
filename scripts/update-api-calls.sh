#!/bin/bash

# Find all TypeScript/React files with API calls
echo "Finding all files with API calls..."

files_with_api_calls=$(find /Users/erankhoo/Desktop/Projects/hermes2.0/hermes \
  -type f \( -name "*.tsx" -o -name "*.ts" \) \
  -not -path "*/node_modules/*" \
  -not -path "*/.next/*" \
  -not -path "*/api/*" \
  -exec grep -l "fetch.*'/api/" {} \;)

echo "Found files with API calls:"
echo "$files_with_api_calls" | head -20

# Count occurrences
total_count=$(echo "$files_with_api_calls" | grep -c .)
echo -e "\nTotal files with API calls: $total_count"

# Show which files need updating
echo -e "\nFiles that need API client import:"
for file in $files_with_api_calls; do
  if ! grep -q "import.*api-client" "$file" 2>/dev/null; then
    echo "  - $file"
  fi
done