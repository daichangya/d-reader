// 工具栏组件
import { MenuItem, ReadingModeSettings } from '../types';

export class Toolbar {
  private toolbar: HTMLElement | null = null;
  private settings: ReadingModeSettings;

  constructor(settings: ReadingModeSettings) {
    this.settings = settings;
  }

  create(): HTMLElement {
    this.toolbar = document.createElement('div');
    this.toolbar.className = 'd-reader-toolbar';
    this.toolbar.innerHTML = this.getToolbarHTML();
    
    this.attachEventListeners();
    return this.toolbar;
  }

  private getToolbarHTML(): string {
    return `
      <div class="d-reader-toolbar-left">
        <h3 class="d-reader-toolbar-title">D-Reader</h3>
        <div class="d-reader-toolbar-dropdown">
          <button class="d-reader-toolbar-button" data-action="theme">
            🎨 主题
          </button>
          <div class="d-reader-toolbar-dropdown-content">
            <div class="d-reader-toolbar-dropdown-item ${this.settings.theme === 'light' ? 'active' : ''}" data-theme="light">浅色</div>
            <div class="d-reader-toolbar-dropdown-item ${this.settings.theme === 'dark' ? 'active' : ''}" data-theme="dark">深色</div>
            <div class="d-reader-toolbar-dropdown-item ${this.settings.theme === 'sepia' ? 'active' : ''}" data-theme="sepia">护眼</div>
          </div>
        </div>
        <div class="d-reader-toolbar-dropdown">
          <button class="d-reader-toolbar-button" data-action="font">
            🔤 字体
          </button>
          <div class="d-reader-toolbar-dropdown-content">
            <div class="d-reader-toolbar-dropdown-item ${this.settings.fontFamily === 'serif' ? 'active' : ''}" data-font="serif">衬线</div>
            <div class="d-reader-toolbar-dropdown-item ${this.settings.fontFamily === 'sans-serif' ? 'active' : ''}" data-font="sans-serif">无衬线</div>
            <div class="d-reader-toolbar-dropdown-item ${this.settings.fontFamily === 'monospace' ? 'active' : ''}" data-font="monospace">等宽</div>
          </div>
        </div>
        <div class="d-reader-toolbar-dropdown">
          <button class="d-reader-toolbar-button" data-action="size">
            📏 字号
          </button>
          <div class="d-reader-toolbar-dropdown-content">
            <div class="d-reader-toolbar-dropdown-item ${this.settings.fontSize === 'small' ? 'active' : ''}" data-size="small">小</div>
            <div class="d-reader-toolbar-dropdown-item ${this.settings.fontSize === 'medium' ? 'active' : ''}" data-size="medium">中</div>
            <div class="d-reader-toolbar-dropdown-item ${this.settings.fontSize === 'large' ? 'active' : ''}" data-size="large">大</div>
            <div class="d-reader-toolbar-dropdown-item ${this.settings.fontSize === 'xlarge' ? 'active' : ''}" data-size="xlarge">超大</div>
          </div>
        </div>
        <div class="d-reader-toolbar-dropdown">
          <button class="d-reader-toolbar-button" data-action="line">
            📐 行高
          </button>
          <div class="d-reader-toolbar-dropdown-content">
            <div class="d-reader-toolbar-dropdown-item ${this.settings.lineHeight === 'tight' ? 'active' : ''}" data-line="tight">紧凑</div>
            <div class="d-reader-toolbar-dropdown-item ${this.settings.lineHeight === 'normal' ? 'active' : ''}" data-line="normal">正常</div>
            <div class="d-reader-toolbar-dropdown-item ${this.settings.lineHeight === 'relaxed' ? 'active' : ''}" data-line="relaxed">宽松</div>
          </div>
        </div>
        <div class="d-reader-toolbar-dropdown">
          <button class="d-reader-toolbar-button" data-action="width">
            📐 宽度
          </button>
          <div class="d-reader-toolbar-dropdown-content">
            <div class="d-reader-toolbar-dropdown-item ${this.settings.maxWidth === 'narrow' ? 'active' : ''}" data-width="narrow">窄</div>
            <div class="d-reader-toolbar-dropdown-item ${this.settings.maxWidth === 'medium' ? 'active' : ''}" data-width="medium">中</div>
            <div class="d-reader-toolbar-dropdown-item ${this.settings.maxWidth === 'wide' ? 'active' : ''}" data-width="wide">宽</div>
          </div>
        </div>
      </div>
      <div class="d-reader-toolbar-right">
        <div class="d-reader-toolbar-dropdown">
          <button class="d-reader-toolbar-button" data-action="export">
            📤 导出
          </button>
          <div class="d-reader-toolbar-dropdown-content">
            <div class="d-reader-toolbar-dropdown-item" data-export="markdown">📝 Markdown</div>
            <div class="d-reader-toolbar-dropdown-item" data-export="txt">📄 TXT</div>
          </div>
        </div>
        <button class="d-reader-toolbar-button" data-action="print">
          🖨️ 打印
        </button>
        <button class="d-reader-toolbar-button" data-action="share">
          🔗 分享
        </button>
        <button class="d-reader-toolbar-button" data-action="exit">
          ❌ 退出
        </button>
      </div>
    `;
  }

  private attachEventListeners(): void {
    if (!this.toolbar) return;

    // 设置下拉菜单的鼠标事件处理
    this.setupDropdownMenus();

    // 主题切换 - 使用事件委托
    this.toolbar.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      
      // 向上查找包含data-*属性的元素
      const button = target.closest('[data-action]') || target.closest('[data-theme]') || 
                     target.closest('[data-font]') || target.closest('[data-size]') || 
                     target.closest('[data-line]') || target.closest('[data-width]') ||
                     target.closest('[data-export]');
      
      if (!button) return;
      
      // 处理主题切换
      if ((button as HTMLElement).dataset.theme) {
        this.settings.theme = (button as HTMLElement).dataset.theme as ReadingModeSettings['theme'];
        this.updateActiveStates();
        this.dispatchSettingsChange();
        return;
      }
      
      // 处理字体切换
      if ((button as HTMLElement).dataset.font) {
        this.settings.fontFamily = (button as HTMLElement).dataset.font as ReadingModeSettings['fontFamily'];
        this.updateActiveStates();
        this.dispatchSettingsChange();
        return;
      }
      
      // 处理字号切换
      if ((button as HTMLElement).dataset.size) {
        this.settings.fontSize = (button as HTMLElement).dataset.size as ReadingModeSettings['fontSize'];
        this.updateActiveStates();
        this.dispatchSettingsChange();
        return;
      }
      
      // 处理行高切换
      if ((button as HTMLElement).dataset.line) {
        this.settings.lineHeight = (button as HTMLElement).dataset.line as ReadingModeSettings['lineHeight'];
        this.updateActiveStates();
        this.dispatchSettingsChange();
        return;
      }
      
      // 处理宽度切换
      if ((button as HTMLElement).dataset.width) {
        this.settings.maxWidth = (button as HTMLElement).dataset.width as ReadingModeSettings['maxWidth'];
        this.updateActiveStates();
        this.dispatchSettingsChange();
        return;
      }
      
      // 处理导出
      if ((button as HTMLElement).dataset.export) {
        this.dispatchAction('export', { format: (button as HTMLElement).dataset.export });
        return;
      }
      
      // 处理其他action
      const action = (button as HTMLElement).dataset.action;
      if (action) {
        this.dispatchAction(action);
      }
    });
  }

  private updateActiveStates(): void {
    if (!this.toolbar) return;

    // 更新主题激活状态
    this.toolbar.querySelectorAll('[data-theme]').forEach(item => {
      item.classList.toggle('active', item.getAttribute('data-theme') === this.settings.theme);
    });

    // 更新字体激活状态
    this.toolbar.querySelectorAll('[data-font]').forEach(item => {
      item.classList.toggle('active', item.getAttribute('data-font') === this.settings.fontFamily);
    });

    // 更新字号激活状态
    this.toolbar.querySelectorAll('[data-size]').forEach(item => {
      item.classList.toggle('active', item.getAttribute('data-size') === this.settings.fontSize);
    });

    // 更新行高激活状态
    this.toolbar.querySelectorAll('[data-line]').forEach(item => {
      item.classList.toggle('active', item.getAttribute('data-line') === this.settings.lineHeight);
    });

    // 更新宽度激活状态
    this.toolbar.querySelectorAll('[data-width]').forEach(item => {
      item.classList.toggle('active', item.getAttribute('data-width') === this.settings.maxWidth);
    });
  }

  private dispatchSettingsChange(): void {
    const event = new CustomEvent('d-reader-settings-change', {
      detail: { settings: this.settings }
    });
    document.dispatchEvent(event);
  }

  private dispatchAction(action: string, data?: any): void {
    const event = new CustomEvent('d-reader-action', {
      detail: { action, ...data }
    });
    document.dispatchEvent(event);
  }

  updateSettings(newSettings: ReadingModeSettings): void {
    this.settings = newSettings;
    this.updateActiveStates();
  }

  private setupDropdownMenus(): void {
    if (!this.toolbar) return;

    // 为所有下拉菜单设置鼠标事件
    const dropdowns = this.toolbar.querySelectorAll('.d-reader-toolbar-dropdown');
    
    dropdowns.forEach((dropdown) => {
      let hideTimeout: number | null = null;
      const dropdownElement = dropdown as HTMLElement;
      const content = dropdownElement.querySelector('.d-reader-toolbar-dropdown-content') as HTMLElement;
      
      if (!content) return;

      // 鼠标进入下拉菜单容器时显示菜单
      const showMenu = () => {
        if (hideTimeout) {
          clearTimeout(hideTimeout);
          hideTimeout = null;
        }
        content.style.display = 'block';
      };

      // 鼠标离开下拉菜单容器时延迟隐藏
      const hideMenu = () => {
        hideTimeout = window.setTimeout(() => {
          content.style.display = 'none';
          hideTimeout = null;
        }, 200); // 200ms 延迟，给用户时间移动鼠标
      };

      // 为整个下拉菜单容器添加事件
      dropdownElement.addEventListener('mouseenter', showMenu);
      dropdownElement.addEventListener('mouseleave', hideMenu);
      
      // 为下拉菜单内容也添加事件（防止鼠标移动到内容时触发离开）
      content.addEventListener('mouseenter', showMenu);
      content.addEventListener('mouseleave', hideMenu);
    });
  }

  remove(): void {
    if (this.toolbar) {
      this.toolbar.remove();
      this.toolbar = null;
    }
  }
}
