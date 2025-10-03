import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import readline from 'readline';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config();

// Use stealth plugin to avoid detection
puppeteer.use(StealthPlugin());

// Configuration
const CONFIG = {
  headless: false,
  delayBetweenMessages: parseInt(process.env.DELAY_BETWEEN_MESSAGES) || 2000,
  delayAfterImage: 300,
  delayBeforeMessage: 200,
  sharedImagePath: 'images/photo_2025-10-03_11-33-56.jpg',
  inviteLink: 'https://weddinginvites.cersc.site/',
  message: `Chào {{NAME}},\n\nGia đình {{PRONOUN}} sắp tới có tin vui, ngày 12/10 (Chủ nhật) gia đình {{PRONOUN}} tổ chức lễ thành hôn. {{PRONOUN_CAP}} xin trân trọng mời {{NAME}} bớt chút thời gian tới chung vui cùng gia đình {{PRONOUN}} ạ. Thông tin chi tiết {{PRONOUN}} để link dưới nha:`
};

// Utility function to delay
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Wait for user to press Enter
function waitForEnter(message) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  return new Promise(resolve => {
    rl.question(message, () => {
      rl.close();
      resolve();
    });
  });
}

// Auto-detect pronoun from name
function detectPronoun(name) {
  const lowerName = name.toLowerCase();
  const firstWord = lowerName.split(' ')[0];
  
  // Rules for pronoun detection
  if (firstWord === 'bạn') return 'tôi';
  if (firstWord === 'em') return 'anh';
  if (['anh', 'chị'].includes(firstWord)) return 'em';
  if (['chú', 'bác', 'cậu', 'cô', 'dì', 'thím', 'mợ', 'dượng'].includes(firstWord)) return 'cháu';
  
  // Default to 'em' if can't detect
  return 'em';
}

// Load recipients from JSON file
function loadRecipients() {
  try {
    const data = fs.readFileSync('recipients.json', 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error loading recipients.json:', error.message);
    process.exit(1);
  }
}

// Log to console with timestamp
function log(message, type = 'info') {
  const timestamp = new Date().toISOString();
  const colors = {
    info: '\x1b[36m',
    success: '\x1b[32m',
    error: '\x1b[31m',
    warning: '\x1b[33m'
  };
  const reset = '\x1b[0m';
  console.log(`${colors[type]}[${timestamp}] ${message}${reset}`);
}

async function checkIfLoggedIn(page) {
  try {
    await delay(1500);
    const isLoggedIn = await page.evaluate(() => {
      if (!!document.querySelector('input[type="password"]')) return false;
      if (!!document.querySelector('[contenteditable="true"], div[role="textbox"]')) return true;
      return !!document.querySelector('[data-testid*="messenger"]') || 
             !!document.querySelector('[aria-label*="Chats"]');
    });
    return isLoggedIn;
  } catch (error) {
    return false;
  }
}

async function waitForManualLogin(page) {
  log('Opening Messenger...', 'info');
  await page.goto('https://www.messenger.com/', { waitUntil: 'domcontentloaded' });
  
  const isLoggedIn = await checkIfLoggedIn(page);
  
  if (isLoggedIn) {
    log('✓ Logged in!', 'success');
    await delay(1000);
    return true;
  }
  
  log('⚠️ Please login in browser', 'warning');
  await waitForEnter('Press ENTER after login: ');
  log('✓ Continuing...', 'success');
  await delay(1000);
  return true;
}

// Check if already on Messenger
async function ensureOnMessenger(page) {
  const currentUrl = page.url();
  if (!currentUrl.includes('messenger.com')) {
    log('Navigating to Messenger...', 'info');
    await page.goto('https://www.messenger.com/', { waitUntil: 'networkidle2' });
    await delay(3000);
  }
  log('On Messenger page', 'success');
}

// Open conversation by direct URL (much faster and more reliable)
async function openConversation(page, conversationId) {
  log(`Opening conversation ${conversationId}...`);
  
  try {
    // Navigate directly to conversation URL
    const conversationUrl = `https://www.messenger.com/e2ee/t/${conversationId}`;
    
    await page.goto(conversationUrl, { 
      waitUntil: 'domcontentloaded', 
      timeout: 10000 
    });
    await page.waitForSelector('[contenteditable="true"], div[role="textbox"]', { 
      timeout: 8000 
    });
    
    // Wait extra for new conversations to fully load
    await delay(1500);
    
    log(`✓ Conversation opened`, 'success');
    return true;
  } catch (error) {
    log(`Error opening conversation: ${error.message}`, 'error');
    return false;
  }
}

// Upload and send image (improved with better selectors and send button)
async function sendImage(page, imagePath, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      if (attempt > 0) {
        log(`Retry ${attempt}/${retries} for image: ${imagePath}`, 'warning');
      } else {
        log(`Uploading image: ${imagePath}`);
      }
      
      const absolutePath = path.resolve(__dirname, imagePath);
      
      if (!fs.existsSync(absolutePath)) {
        throw new Error(`Image not found: ${absolutePath}`);
      }
      
      // Find all file inputs (Messenger always has hidden file inputs)
      const fileInputs = await page.$$('input[type="file"]');
      
      if (fileInputs.length === 0) {
        throw new Error('No file input found on page');
      }
      
      // Use the first file input (usually the right one for attachments)
      const fileInput = fileInputs[0];
      
      log('Found file input, uploading...');
      
        // Upload file
        await fileInput.uploadFile(absolutePath);
        
        // Wait for upload and preview
        await delay(600);
        await page.keyboard.press('Enter');
        await delay(400);
      
      log('✓ Image sent successfully', 'success');
      return true;
      
    } catch (error) {
      log(`Error uploading image (attempt ${attempt + 1}): ${error.message}`, 'error');
      
      if (attempt < retries) {
        await delay(2000);
        continue;
      }
      
      return false;
    }
  }
  
  return false;
}

// Send text message
async function sendMessage(page, message, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      if (attempt > 0) log(`Retry ${attempt}/${retries} for message`, 'warning');
      
      const messageBoxSelectors = [
        'div[role="textbox"]',
        '[contenteditable="true"]',
        '[aria-label*="Message"]',
        'div[aria-label*="Aa"]'
      ];
      
      let messageBox = null;
      for (const selector of messageBoxSelectors) {
        try {
          messageBox = await page.waitForSelector(selector, { timeout: 3000, visible: true });
          if (messageBox) break;
        } catch (e) { continue; }
      }
      
      if (!messageBox) throw new Error('Could not find message box');
      
      await messageBox.click();
      await delay(100);
      await page.keyboard.type(message, { delay: 15 });
      await delay(200);
      await page.keyboard.press('Enter');
      await delay(300);
      
      log('✓ Message sent', 'success');
      return true;
      
    } catch (error) {
      log(`Error sending message: ${error.message}`, 'error');
      if (attempt < retries) {
        await delay(1500);
        continue;
      }
      return false;
    }
  }
  return false;
}


// Main function to send invitations
async function sendInvitations() {
  const recipients = loadRecipients();
  
  log(`Starting to send invitations to ${recipients.length} recipients...`);
  log('You will need to login manually to Facebook/Messenger', 'info');
  
  // Brave browser path (auto-detect or use environment variable)
  const userProfile = process.env.USERPROFILE || process.env.HOME || '';
  const bravePaths = [
    process.env.BRAVE_PATH, // From .env file
    `${userProfile}\\AppData\\Local\\BraveSoftware\\Brave-Browser\\Application\\brave.exe`, // User install (most common)
    'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe', // System install
    'C:\\Program Files (x86)\\BraveSoftware\\Brave-Browser\\Application\\brave.exe', // x86 system install
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', // macOS
    '/usr/bin/brave-browser', // Linux
    '/usr/bin/brave' // Linux alternative
  ];
  
  let executablePath = undefined;
  for (const path of bravePaths) {
    if (path && fs.existsSync(path)) {
      executablePath = path;
      log(`Using Brave browser: ${path}`, 'info');
      break;
    }
  }
  
  if (!executablePath) {
    log('Brave not found, using default Chromium', 'warning');
  }
  
  const browser = await puppeteer.launch({
    executablePath,
    headless: CONFIG.headless,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-blink-features=AutomationControlled',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions'
    ],
    defaultViewport: { width: 1366, height: 768 },
    userDataDir: './user_data'
  });
  
  const page = await browser.newPage();
  await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
  
  // Block heavy resources for speed
  await page.setRequestInterception(true);
  page.on('request', req => {
    const type = req.resourceType();
    if (['stylesheet', 'font', 'media'].includes(type)) {
      req.abort();
    } else {
      req.continue();
    }
  });
  
  try {
    // Wait for manual login
    await waitForManualLogin(page);
    
    // Process each recipient
    for (let i = 0; i < recipients.length; i++) {
      const recipient = recipients[i];
      log(`\n[${i + 1}/${recipients.length}] Processing ${recipient.name}...`);
      
      try {
        // Open conversation
        const conversationOpened = await openConversation(page, recipient.conversationId);
        if (!conversationOpened) {
          log(`Failed to open conversation with ${recipient.name}`, 'error');
          continue;
        }
        
        // Extra wait for conversation to be ready (especially for new conversations)
        await delay(800);
        
        // Send shared image
        log('📷 Sending shared invitation image...');
        const sharedImageSent = await sendImage(page, CONFIG.sharedImagePath);
        if (!sharedImageSent) {
          log('⚠️ Warning: Shared image may not have been sent', 'warning');
        }
        await delay(CONFIG.delayAfterImage);
        
        // Send personal image if exists
        if (recipient.personalImagePath && fs.existsSync(recipient.personalImagePath)) {
          log('📷 Sending personal invitation image...');
          const personalImageSent = await sendImage(page, recipient.personalImagePath);
          if (!personalImageSent) {
            log('⚠️ Warning: Personal image may not have been sent', 'warning');
          }
          await delay(CONFIG.delayAfterImage);
        }
        
        // Send message with auto-detected pronoun
        await delay(CONFIG.delayBeforeMessage);
        const pronoun = detectPronoun(recipient.name);
        const pronounCap = pronoun.charAt(0).toUpperCase() + pronoun.slice(1);
        
        const personalizedMessage = CONFIG.message
          .replace(/\{\{NAME\}\}/g, recipient.name)
          .replace(/\{\{PRONOUN\}\}/g, pronoun)
          .replace(/\{\{PRONOUN_CAP\}\}/g, pronounCap);
        
        const messageSent = await sendMessage(page, personalizedMessage);
        
        if (!messageSent) {
          log('⚠️ Warning: Message may not have been sent', 'warning');
        }
        
        log(`✅ Completed ${recipient.name}`, 'success');
        
        // Delay between recipients
        if (i < recipients.length - 1) {
          const secondsToWait = CONFIG.delayBetweenMessages / 1000;
          log(`⏳ Waiting ${secondsToWait}s before next recipient...`);
          await delay(CONFIG.delayBetweenMessages);
        }
        
      } catch (error) {
        log(`Error sending to ${recipient.name}: ${error.message}`, 'error');
        continue;
      }
    }
    
    log('\n✓ All invitations sent!', 'success');
    
  } catch (error) {
    log(`Fatal error: ${error.message}`, 'error');
    throw error;
  } finally {
    // Keep browser open for manual verification and continued use
    log('\n========================================', 'success');
    log('✓ ALL DONE!', 'success');
    log('========================================', 'success');
    log('💡 Next: Send the link manually for best preview!', 'info');
    log(`   Link: ${CONFIG.inviteLink}`, 'info');
    log('Browser stays open for you to:', 'info');
    log('  - Send link with full preview', 'info');
    log('  - Verify messages', 'info');
    log('  - Continue using Messenger', 'info');
    log('\nClose browser when done or press Ctrl+C', 'warning');
    
    // Don't close browser - let user close it manually
    // This keeps the session alive and allows manual verification
  }
}

// Run the script
sendInvitations().catch(error => {
  log(`Script failed: ${error.message}`, 'error');
  process.exit(1);
});

 