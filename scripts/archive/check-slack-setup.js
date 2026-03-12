#!/usr/bin/env node

/**
 * Slack Integration Setup Checker
 * Run with: node scripts/check-slack-setup.js
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Checking Slack Integration Setup...\n');

// Check for .env.local file
const envPath = path.join(process.cwd(), '.env.local');
if (!fs.existsSync(envPath)) {
  console.error('❌ .env.local file not found!');
  console.log('   Create one by copying .env.example or .env.local.example\n');
  process.exit(1);
}

// Read environment variables
const envContent = fs.readFileSync(envPath, 'utf8');
const envVars = {};
envContent.split('\n').forEach(line => {
  if (line && !line.startsWith('#')) {
    const [key, value] = line.split('=');
    if (key && value) {
      envVars[key.trim()] = value.trim();
    }
  }
});

// Check required Slack variables
const requiredVars = [
  'SLACK_CLIENT_ID',
  'SLACK_CLIENT_SECRET',
  'SLACK_REDIRECT_URI'
];

const optionalVars = [
  'SLACK_SIGNING_SECRET'
];

let hasErrors = false;

console.log('Required Environment Variables:');
requiredVars.forEach(varName => {
  const value = envVars[varName];
  if (!value || value === '' || value === 'your_' + varName.toLowerCase()) {
    console.error(`❌ ${varName}: Not configured`);
    hasErrors = true;
  } else {
    const displayValue = varName.includes('SECRET') 
      ? value.substring(0, 4) + '****' 
      : value.substring(0, 20) + (value.length > 20 ? '...' : '');
    console.log(`✅ ${varName}: ${displayValue}`);
  }
});

console.log('\nOptional Environment Variables:');
optionalVars.forEach(varName => {
  const value = envVars[varName];
  if (!value || value === '') {
    console.log(`⚠️  ${varName}: Not configured (optional)`);
  } else {
    const displayValue = value.substring(0, 4) + '****';
    console.log(`✅ ${varName}: ${displayValue}`);
  }
});

// Check redirect URI format
const redirectUri = envVars['SLACK_REDIRECT_URI'];
if (redirectUri) {
  console.log('\nRedirect URI Check:');
  if (redirectUri.includes('localhost:3000')) {
    console.log('✅ Development redirect URI detected');
  } else if (redirectUri.includes('https://')) {
    console.log('✅ Production redirect URI detected');
  } else {
    console.warn('⚠️  Unusual redirect URI format - make sure it matches Slack app settings');
  }
}

// Check app URL
const appUrl = envVars['NEXT_PUBLIC_APP_URL'] || envVars['APP_URL'];
console.log('\nApp URL Configuration:');
if (appUrl) {
  console.log(`✅ App URL: ${appUrl}`);
} else {
  console.warn('⚠️  NEXT_PUBLIC_APP_URL not set - using default http://localhost:3000');
}

// Provide next steps
console.log('\n📝 Next Steps:');
if (hasErrors) {
  console.log('1. Create a Slack app at https://api.slack.com/apps');
  console.log('2. Get your Client ID and Client Secret from "Basic Information"');
  console.log('3. Add redirect URL in "OAuth & Permissions": ' + (redirectUri || 'http://localhost:3000/api/integrations/slack/callback'));
  console.log('4. Update your .env.local file with the credentials');
  console.log('5. Restart your development server: npm run dev');
  console.log('\nFor detailed instructions, see: docs/SLACK_SETUP.md');
} else {
  console.log('✅ All required Slack environment variables are configured!');
  console.log('🚀 You can now connect Slack from the integrations page');
  console.log('\nMake sure to:');
  console.log('1. Add the redirect URL to your Slack app settings');
  console.log('2. Configure the required OAuth scopes (chat:write, channels:read, etc.)');
  console.log('3. Restart your dev server if you just added these variables');
}

process.exit(hasErrors ? 1 : 0);