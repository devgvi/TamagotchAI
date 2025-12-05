/**
 * Simple credential loader that reads ~/.aws/credentials directly
 */
import fs from 'fs';
import os from 'os';
import path from 'path';

export function loadAWSCredentials(profile = 'default') {
  const credPath = path.join(os.homedir(), '.aws', 'credentials');
  
  if (!fs.existsSync(credPath)) {
    throw new Error('~/.aws/credentials file not found');
  }
  
  const content = fs.readFileSync(credPath, 'utf8');
  console.log('📄 Reading credentials file...');
  console.log(`   File: ${credPath}`);
  console.log(`   Size: ${content.length} bytes`);
  
  const lines = content.split('\n');
  
  // Find all profiles
  const profiles = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      profiles.push(trimmed);
    }
  }
  console.log(`   Found profiles: ${profiles.join(', ') || 'none'}`);
  console.log(`   Looking for: [${profile}]`);
  
  let inProfile = false;
  const creds = {};
  const foundKeys = [];
  
  console.log('   --- Parsing file line by line ---');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    
    if (inProfile) {
      console.log(`   Line ${i}: "${trimmed}"`);
    }
    
    // Skip empty lines and comments
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith(';')) {
      continue;
    }
    
    // Check for profile section
    if (trimmed === `[${profile}]`) {
      inProfile = true;
      console.log(`   ✓ Found [${profile}] section`);
      continue;
    }
    
    // Check for new profile section
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      if (inProfile) {
        console.log(`   End of [${profile}] section`);
        break; // Stop reading after our profile ends
      }
      inProfile = false;
      continue;
    }
    
    // Parse credentials in current profile
    if (inProfile) {
      // Check if this line has a key=value pair
      if (trimmed.includes('=')) {
        const equalIndex = trimmed.indexOf('=');
        const key = trimmed.substring(0, equalIndex).trim();
        const value = trimmed.substring(equalIndex + 1).trim();
        const cleanKey = key;
        
        foundKeys.push(cleanKey);
        
        // Handle both lowercase and uppercase key names
        const lowerKey = cleanKey.toLowerCase();
        
        console.log(`   Checking key: "${cleanKey}" (lowercase: "${lowerKey}")`);
        
        if (lowerKey === 'aws_access_key_id') {
          creds.accessKeyId = value;
          console.log(`   ✓ Found ${cleanKey}`);
        } else if (lowerKey === 'aws_secret_access_key') {
          creds.secretAccessKey = value;
          console.log(`   ✓ Found ${cleanKey}`);
        } else if (lowerKey === 'aws_session_token') {
          creds.sessionToken = value;
          console.log(`   ✓ Found ${cleanKey}`);
        } else {
          console.log(`   ⚠️  Unknown key: ${cleanKey}`);
        }
      }
    }
  }
  
  console.log(`   Keys found in profile: ${foundKeys.join(', ')}`);
  
  if (!creds.accessKeyId || !creds.secretAccessKey) {
    throw new Error(`Profile '${profile}' missing required keys. Found: ${foundKeys.join(', ')}`);
  }
  
  console.log('✅ Loaded credentials from ~/.aws/credentials');
  console.log(`   Profile: ${profile}`);
  console.log(`   Access Key: ${creds.accessKeyId.substring(0, 8)}...`);
  console.log(`   Secret Key: ${creds.secretAccessKey.substring(0, 8)}...`);
  
  // Check if credentials are temporary (from mwinit) or permanent
  const isTemporary = creds.accessKeyId.startsWith('ASIA');
  const isPermanent = creds.accessKeyId.startsWith('AKIA');
  
  if (isTemporary && !creds.sessionToken) {
    console.log('   ⚠️  WARNING: Temporary credentials (ASIA*) require a session token!');
    console.log('   💡 Run: mwinit -o');
    throw new Error('Temporary credentials missing session token. Run: mwinit -o');
  }
  
  if (isPermanent && creds.sessionToken) {
    console.log('   ⚠️  WARNING: Permanent credentials (AKIA*) should not have a session token!');
    console.log('   💡 Removing session token (likely from old mwinit session)');
    delete creds.sessionToken;
  }
  
  console.log(`   Session Token: ${creds.sessionToken ? creds.sessionToken.substring(0, 20) + '...' : 'none'}`);
  console.log(`   Credential Type: ${isTemporary ? 'Temporary (mwinit)' : isPermanent ? 'Permanent' : 'Unknown'}`);
  
  return creds;
}
