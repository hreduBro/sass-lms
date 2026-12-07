import { Injectable, signal, computed, effect, OnDestroy } from '@angular/core';
import { translateTextToBn } from '../i18n/bn-dictionary';

export type AppLanguage = 'en' | 'bn';

export interface LanguageOption {
  code: AppLanguage;
  short: 'EN' | 'BN';
  label: string;
  nativeLabel: string;
}

const STORAGE_KEY = 'onelms_language';
const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label', 'data-omni-tooltip'] as const;

const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'TEXTAREA',
  'SVG',
  'CODE',
  'PRE',
  'KBD'
]);

const ICON_CLASSES = [
  'material-symbols-outlined',
  'material-icons',
  'material-icons-outlined',
  'material-icons-round',
  'material-icons-sharp'
];

@Injectable({
  providedIn: 'root'
})
export class LanguageService implements OnDestroy {
  readonly availableLanguages: LanguageOption[] = [
    { code: 'en', short: 'EN', label: 'English', nativeLabel: 'English' },
    { code: 'bn', short: 'BN', label: 'বাংলা (Bangla)', nativeLabel: 'বাংলা' }
  ];

  /** Active global language signal ('en' or 'bn') */
  readonly lang = signal<AppLanguage>(this.readInitialLanguage());

  readonly isBangla = computed(() => this.lang() === 'bn');
  readonly shortCode = computed<'EN' | 'BN'>(() => (this.lang() === 'bn' ? 'BN' : 'EN'));
  readonly currentLanguageLabel = computed(() =>
    this.lang() === 'bn' ? 'বাংলা (Bangla)' : 'English'
  );

  // Track original English & translated Bangla per live DOM node for lossless EN <-> BN toggling
  private textNodeCache = new WeakMap<Text, { en: string; bn: string }>();
  private attrCache = new WeakMap<Element, Map<string, { en: string; bn: string }>>();
  private trackedTextNodes = new Set<Text>();
  private trackedElements = new Set<Element>();

  private observer: MutationObserver | null = null;
  private isApplying = false;
  private pendingNodes = new Set<Node>();
  private flushScheduled = false;
  private originalDocTitle: string | null = null;
  private translatedDocTitle: string | null = null;

  constructor() {
    effect(() => {
      const current = this.lang();
      this.applyLanguageToDocument(current);
    });
  }

  ngOnDestroy(): void {
    this.stopObserver();
  }

  /** Normalize any label ('English', 'বাংলা (Bangla)', 'bn', 'en') and switch language globally */
  setLanguage(input: AppLanguage | string): void {
    const normalized = this.normalizeLanguage(input);
    if (this.lang() === normalized) {
      // Still ensure DOM is synced in case newly rendered content appeared
      if (normalized === 'bn') {
        this.scheduleRootTranslation();
      }
      return;
    }

    this.lang.set(normalized);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, normalized);
      }
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  toggleLanguage(): void {
    this.setLanguage(this.lang() === 'en' ? 'bn' : 'en');
  }

  /** Instant translation helper for TS/templates/toasts */
  t(text: string): string {
    if (!text || this.lang() !== 'bn') return text;
    return translateTextToBn(text);
  }

  /** Re-scan active view & document.title after route navigation or lazy chunk render */
  refresh(): void {
    if (this.lang() !== 'bn') return;
    this.translateDocumentTitle();
    this.scheduleRootTranslation();
    setTimeout(() => {
      if (this.lang() === 'bn') {
        this.translateDocumentTitle();
      }
    }, 150);
  }

  private normalizeLanguage(input: string): AppLanguage {
    const val = (input || '').trim().toLowerCase();
    if (val === 'bn' || val.includes('bangla') || val.includes('bengali') || val.includes('বাংলা')) {
      return 'bn';
    }
    return 'en';
  }

  private readInitialLanguage(): AppLanguage {
    try {
      if (typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved === 'bn' || saved === 'en') {
          return saved;
        }
      }
    } catch {
      // Ignore
    }
    return 'en';
  }

  private applyLanguageToDocument(lang: AppLanguage): void {
    if (typeof document === 'undefined') return;

    const html = document.documentElement;
    html.setAttribute('lang', lang);
    if (lang === 'bn') {
      html.classList.add('lang-bn');
      html.classList.remove('lang-en');
      this.translateDocumentTitle();
      this.startObserver();
      this.scheduleRootTranslation();
    } else {
      html.classList.add('lang-en');
      html.classList.remove('lang-bn');
      this.stopObserver();
      this.restoreAllToEnglish();
      this.restoreDocumentTitle();
    }
  }

  private translateDocumentTitle(): void {
    if (typeof document === 'undefined') return;
    const current = document.title;
    if (!current) return;
    if (this.translatedDocTitle && current === this.translatedDocTitle) return;

    this.originalDocTitle = current;
    const bn = translateTextToBn(current);
    if (bn !== current) {
      this.translatedDocTitle = bn;
      document.title = bn;
    }
  }

  private restoreDocumentTitle(): void {
    if (typeof document === 'undefined') return;
    if (this.originalDocTitle && document.title === this.translatedDocTitle) {
      document.title = this.originalDocTitle;
    }
    this.originalDocTitle = null;
    this.translatedDocTitle = null;
  }

  private startObserver(): void {
    if (typeof MutationObserver === 'undefined' || typeof document === 'undefined' || !document.body) {
      return;
    }
    if (this.observer) return;

    this.observer = new MutationObserver((mutations) => {
      if (this.isApplying || this.lang() !== 'bn') return;

      for (const mutation of mutations) {
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((node) => this.pendingNodes.add(node));
        } else if (mutation.type === 'characterData') {
          this.pendingNodes.add(mutation.target);
        } else if (mutation.type === 'attributes') {
          this.pendingNodes.add(mutation.target);
        }
      }

      this.schedulePendingFlush();
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...TRANSLATABLE_ATTRS]
    });
  }

  private stopObserver(): void {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    this.pendingNodes.clear();
  }

  private scheduleRootTranslation(): void {
    if (typeof document === 'undefined' || !document.body) return;
    // Run immediately + after Angular finishes current render tick
    this.pendingNodes.add(document.body);
    this.schedulePendingFlush();
    setTimeout(() => {
      if (this.lang() === 'bn' && document.body) {
        this.pendingNodes.add(document.body);
        this.schedulePendingFlush();
      }
    }, 120);
  }

  private schedulePendingFlush(): void {
    if (this.flushScheduled) return;
    this.flushScheduled = true;

    const flush = () => {
      this.flushScheduled = false;
      if (this.lang() !== 'bn' || this.pendingNodes.size === 0) {
        this.pendingNodes.clear();
        return;
      }

      const nodes = Array.from(this.pendingNodes);
      this.pendingNodes.clear();

      this.isApplying = true;
      try {
        for (const node of nodes) {
          if (!node.isConnected) continue;
          if (node.nodeType === Node.TEXT_NODE) {
            this.translateTextNode(node as Text);
          } else if (node.nodeType === Node.ELEMENT_NODE) {
            this.translateSubtree(node as Element);
          }
        }
        this.translateDocumentTitle();
      } finally {
        this.isApplying = false;
      }
    };

    if (typeof requestAnimationFrame !== 'undefined') {
      requestAnimationFrame(flush);
    } else {
      setTimeout(flush, 0);
    }
  }

  private shouldSkipElement(el: Element | null): boolean {
    let cur: Element | null = el;
    while (cur) {
      if (SKIP_TAGS.has(cur.tagName)) return true;
      if (cur.hasAttribute('data-no-translate')) return true;
      if (cur.getAttribute('contenteditable') === 'true') return true;
      const cls = cur.classList;
      if (cls) {
        for (const iconCls of ICON_CLASSES) {
          if (cls.contains(iconCls)) return true;
        }
      }
      cur = cur.parentElement;
    }
    return false;
  }

  private translateSubtree(root: Element): void {
    if (this.shouldSkipElement(root)) return;

    this.translateElementAttributes(root);

    // Walk element attributes
    const attrEls = root.querySelectorAll('[placeholder], [title], [aria-label], [data-omni-tooltip]');
    attrEls.forEach((el) => {
      if (!this.shouldSkipElement(el)) {
        this.translateElementAttributes(el);
      }
    });

    // Walk all text nodes safely without touching DOM structure
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => {
        const parent = node.parentElement;
        if (!parent || this.shouldSkipElement(parent)) {
          return NodeFilter.FILTER_REJECT;
        }
        const val = node.nodeValue;
        if (!val || !val.trim() || !/[A-Za-z]/.test(val)) {
          return NodeFilter.FILTER_SKIP;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    let current: Node | null;
    while ((current = walker.nextNode())) {
      this.translateTextNode(current as Text);
    }
  }

  private translateTextNode(textNode: Text): void {
    const parent = textNode.parentElement;
    if (!parent || this.shouldSkipElement(parent)) return;

    const currentVal = textNode.nodeValue ?? '';
    if (!currentVal.trim()) return;

    const cached = this.textNodeCache.get(textNode);
    if (cached && currentVal === cached.bn) {
      // Already translated to Bangla
      return;
    }

    // Either brand-new node OR Angular updated the English binding
    const enSource = currentVal;
    const bnResult = translateTextToBn(enSource);

    if (bnResult !== enSource) {
      this.textNodeCache.set(textNode, { en: enSource, bn: bnResult });
      this.trackedTextNodes.add(textNode);
      textNode.nodeValue = bnResult;
    } else if (cached) {
      // Node changed to something untranslated (e.g. a number/email)
      this.textNodeCache.delete(textNode);
      this.trackedTextNodes.delete(textNode);
    }
  }

  private translateElementAttributes(el: Element): void {
    let map = this.attrCache.get(el);

    for (const attr of TRANSLATABLE_ATTRS) {
      const val = el.getAttribute(attr);
      if (!val || !val.trim() || !/[A-Za-z]/.test(val)) continue;

      const existing = map?.get(attr);
      if (existing && val === existing.bn) continue;

      const bnVal = translateTextToBn(val);
      if (bnVal !== val) {
        if (!map) {
          map = new Map();
          this.attrCache.set(el, map);
        }
        map.set(attr, { en: val, bn: bnVal });
        this.trackedElements.add(el);
        el.setAttribute(attr, bnVal);
      }
    }
  }

  private restoreAllToEnglish(): void {
    this.isApplying = true;
    try {
      for (const textNode of this.trackedTextNodes) {
        if (!textNode.isConnected) {
          this.trackedTextNodes.delete(textNode);
          continue;
        }
        const cached = this.textNodeCache.get(textNode);
        if (cached && textNode.nodeValue === cached.bn) {
          textNode.nodeValue = cached.en;
        }
        this.textNodeCache.delete(textNode);
      }
      this.trackedTextNodes.clear();

      for (const el of this.trackedElements) {
        if (!el.isConnected) {
          this.trackedElements.delete(el);
          continue;
        }
        const map = this.attrCache.get(el);
        if (map) {
          for (const [attr, pair] of map.entries()) {
            if (el.getAttribute(attr) === pair.bn) {
              el.setAttribute(attr, pair.en);
            }
          }
          this.attrCache.delete(el);
        }
      }
      this.trackedElements.clear();
    } finally {
      this.isApplying = false;
    }
  }
}
