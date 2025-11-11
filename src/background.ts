// Background service worker for D-Reader extension
import { ReadingModeSettings } from './types';

class BackgroundService {
  private defaultSettings: ReadingModeSettings = {
    enabled: false,
    theme: 'light',
    fontSize: 'medium',
    fontFamily: 'serif',
    lineHeight: 'normal',
    maxWidth: 'medium'
  };

  constructor() {
    this.initializeStorage();
    this.setupEventListeners();
    this.setupContextMenu();
  }

  private async initializeStorage(): Promise<void> {
    try {
      const result = await chrome.storage.sync.get(['readingModeSettings']);
      if (!result.readingModeSettings) {
        await chrome.storage.sync.set({ readingModeSettings: this.defaultSettings });
      }
    } catch (error) {
      console.error('Failed to initialize storage:', error instanceof Error ? error.message : String(error));
    }
  }

  private setupEventListeners(): void {
    // Handle extension icon click
    chrome.action.onClicked.addListener(async (tab) => {
      if (tab.id) {
        await this.toggleReadingMode(tab.id);
      }
    });

    // Handle messages from content script
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      // 处理获取标签页ID的请求
      if (message.action === 'getTabId' && sender.tab?.id) {
        sendResponse({ tabId: sender.tab.id });
        return true;
      }
      this.handleMessage(message, sender, sendResponse);
      return true; // Keep message channel open for async response
    });
  }

  private setupContextMenu(): void {
    console.log('Setting up context menu...');
    
    // 创建右键菜单
    chrome.runtime.onInstalled.addListener(async () => {
      try {
        console.log('Creating context menu...');
        
        // 删除可能存在的旧菜单
        await chrome.contextMenus.removeAll();
        
        // 创建新的右键菜单
        await chrome.contextMenus.create({
          id: 'd-reader-toggle',
          title: 'D-Reader: 开启阅读模式',
          contexts: ['page', 'selection'],
          documentUrlPatterns: ['<all_urls>']
        });
        
        // 添加打开设置的菜单项
        await chrome.contextMenus.create({
          id: 'd-reader-settings',
          title: 'D-Reader: 打开插件管理',
          contexts: ['action']
        });
        
        console.log('Context menu created successfully');
      } catch (error) {
        console.error('Failed to create context menu:', error);
      }
    });

    // 监听右键菜单点击
    chrome.contextMenus.onClicked.addListener(async (info, tab) => {
      console.log('Context menu clicked:', info.menuItemId);
      
      if (info.menuItemId === 'd-reader-toggle' && tab && tab.id) {
        console.log('Toggling reading mode for tab:', tab.id);
        // 切换阅读模式
        await this.toggleReadingMode(tab.id);
        console.log('Reading mode toggled');
      } else if (info.menuItemId === 'd-reader-settings') {
        // 打开设置页面（在新标签页中打开 popup.html）
        const url = chrome.runtime.getURL('plugin-manager.html');
        await chrome.tabs.create({ url });
      } else {
        console.log('Tab info:', { id: tab?.id, url: tab?.url });
      }
    });
    
    // 立即尝试创建菜单（用于已经安装的插件）
    this.createContextMenuNow();
  }

  private async createContextMenuNow(): Promise<void> {
    try {
      // 先尝试删除可能存在的菜单
      try {
        await chrome.contextMenus.remove('d-reader-toggle');
      } catch (e) {
        // 菜单不存在，继续
        console.log('No existing menu to remove');
      }
      
      // 创建新菜单
      await chrome.contextMenus.create({
        id: 'd-reader-toggle',
        title: 'D-Reader: 开启阅读模式',
        contexts: ['page', 'selection'],
        documentUrlPatterns: ['<all_urls>']
      });
      
      // 添加打开设置的菜单项
      try {
        await chrome.contextMenus.create({
          id: 'd-reader-settings',
          title: 'D-Reader: 打开设置',
          contexts: ['action']
        });
      } catch (e) {
        // 菜单可能已存在，忽略错误
        console.log('Settings menu may already exist');
      }
      
      console.log('Context menu created immediately');
    } catch (error) {
      console.error('Failed to create context menu immediately:', error);
    }
  }

  private async toggleReadingMode(tabId: number): Promise<void> {
    try {
      console.log('Toggling reading mode for tab:', tabId);
      
      // 获取全局设置（主题、字体等）
      const result = await chrome.storage.sync.get(['readingModeSettings']);
      const settings = result.readingModeSettings || { ...this.defaultSettings };
      
      // 获取当前标签页的阅读模式状态（每个标签页独立）
      const tabStateKey = `readingModeEnabled_${tabId}`;
      const tabStateResult = await chrome.storage.local.get([tabStateKey]);
      const currentEnabled = tabStateResult[tabStateKey] || false;
      
      // 切换当前标签页的状态
      const newEnabled = !currentEnabled;
      
      // 保存当前标签页的状态（使用 local storage，每个标签页独立）
      await chrome.storage.local.set({ [tabStateKey]: newEnabled });
      console.log(`Tab ${tabId} reading mode: ${newEnabled ? 'enabled' : 'disabled'}`);
      
      // 更新设置对象（用于发送到 content script）
      settings.enabled = newEnabled;
      
      console.log('Current settings:', settings);
      
      // Get tab info to check URL
      const tab = await chrome.tabs.get(tabId);
      console.log('Tab URL:', tab.url);
      
      // Check if it's a valid web page
      if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
        console.log('Invalid tab URL for reading mode');
        this.updateContextMenu(tabId);
        return;
      }
      
      // First try to inject content script dynamically
      try {
        console.log('Attempting to inject content script...');
        await chrome.scripting.executeScript({
          target: { tabId: tabId },
          files: ['content.js']
        });
        console.log('Content script injected successfully');
      } catch (injectError) {
        console.error('Failed to inject content script:', injectError);
      }
      
      // Try to send message to content script with retry
      try {
        console.log('Attempting to send message to content script...');
        await this.sendMessageWithRetry(tabId, {
          action: 'toggleReadingMode',
          settings: settings
        }, 5); // Increase retries to 5
        console.log('Message sent successfully');
      } catch (sendError) {
        console.error('Failed to send message after retries:', sendError);
        console.log('Settings are saved. Please refresh the page (F5) to see the reading mode.');
      }

      // Update context menu
      this.updateContextMenu(tabId);
      
    } catch (error) {
      console.error('Failed to toggle reading mode:', error);
    }
  }

  private async sendMessageWithRetry(tabId: number, message: any, retries: number = 3): Promise<void> {
    console.log(`Attempting to send message (${retries} retries)...`);
    
    for (let i = 0; i < retries; i++) {
      try {
        console.log(`Retry attempt ${i + 1}/${retries}`);
        await chrome.tabs.sendMessage(tabId, message);
        console.log('Message sent successfully on attempt', i + 1);
        return;
      } catch (error) {
        console.log(`Attempt ${i + 1} failed:`, error);
        if (i === retries - 1) {
          throw error;
        }
        // Wait before retry with exponential backoff
        const delay = 100 * (i + 1);
        console.log(`Waiting ${delay}ms before next retry...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  private async updateContextMenu(tabId: number): Promise<void> {
    try {
      // 获取当前标签页的状态
      const tabStateKey = `readingModeEnabled_${tabId}`;
      const tabStateResult = await chrome.storage.local.get([tabStateKey]);
      const enabled = tabStateResult[tabStateKey] || false;
      
      chrome.contextMenus.update('d-reader-toggle', {
        title: enabled 
          ? 'D-Reader: 关闭阅读模式' 
          : 'D-Reader: 开启阅读模式'
      });
    } catch (error) {
      // Context menu might not exist yet
      console.log('Context menu not available:', error);
    }
  }

  private async handleMessage(message: any, sender: chrome.runtime.MessageSender, sendResponse: (response?: any) => void): Promise<void> {
    try {
      switch (message.action) {
        case 'getSettings':
          const result = await chrome.storage.sync.get(['readingModeSettings']);
          sendResponse({ settings: result.readingModeSettings || this.defaultSettings });
          break;
          
        case 'updateSettings':
          await chrome.storage.sync.set({ readingModeSettings: message.settings });
          sendResponse({ success: true });
          break;
          
        case 'getPageContent':
          if (sender.tab?.id) {
            const content = await this.extractPageContent(sender.tab.id);
            sendResponse({ content });
          }
          break;
          
        case 'updateContextMenu':
          // 更新右键菜单（当通过顶部菜单栏关闭阅读模式时调用）
          const tabId = message.tabId || sender.tab?.id;
          if (tabId) {
            await this.updateContextMenu(tabId);
            sendResponse({ success: true });
          } else {
            sendResponse({ error: 'No tab ID provided' });
          }
          break;
          
        default:
          sendResponse({ error: 'Unknown action' });
      }
    } catch (error) {
      console.error('Error handling message:', error);
      sendResponse({ error: error instanceof Error ? error.message : String(error) });
    }
  }

  private async extractPageContent(tabId: number): Promise<string> {
    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId },
        func: () => {
          // Extract main content from page
          const selectors = [
            'article',
            '[role="main"]',
            'main',
            '.content',
            '.post',
            '.entry',
            '.article-content',
            '#content',
            '.main-content'
          ];
          
          let content = '';
          for (const selector of selectors) {
            const element = document.querySelector(selector);
            if (element && element.textContent && element.textContent.length > content.length) {
              content = element.textContent;
            }
          }
          
          // Fallback to body if no main content found
          if (!content) {
            content = document.body.textContent || '';
          }
          
          return content.substring(0, 10000); // Limit content length
        }
      });
      
      return results[0]?.result || '';
    } catch (error) {
      console.error('Failed to extract page content:', error);
      return '';
    }
  }

  // Icon update removed - Chrome doesn't support SVG icons
  // The default icons from manifest.json will be used
}

// Initialize the background service
new BackgroundService();
