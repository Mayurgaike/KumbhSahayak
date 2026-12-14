import { useEffect } from 'react';
import useLanguageStore from '../../store/useLanguageStore';
import { getGlossaryMarathi, translateEnToMr } from '../../i18n/openSourceTranslator';

const originalTextMap = new WeakMap();

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'CODE', 'PRE', 'SVG']);

function shouldSkipElement(el) {
  if (!el || el.nodeType !== 1) return false;
  if (SKIP_TAGS.has(el.tagName)) return true;
  if (el.closest('[data-no-translate="true"]')) return true;
  return false;
}

function collectTextNodes(root) {
  const nodes = [];
  if (!root) return nodes;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.parentElement || shouldSkipElement(node.parentElement)) {
        return NodeFilter.FILTER_REJECT;
      }
      const val = node.nodeValue;
      if (!val || !val.trim()) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  let current = walker.nextNode();
  while (current) {
    nodes.push(current);
    current = walker.nextNode();
  }
  return nodes;
}

/**
 * Global whole-system bilingual bridge.
 * When Marathi (`mr`) is selected, instantly translates known UI strings via curated glossary
 * and translates remaining dynamic English text via the cached open-source MyMemory API.
 * When English (`en`) is selected, restores original node text cleanly.
 */
export default function AutoTranslator() {
  const lang = useLanguageStore((s) => s.lang);

  useEffect(() => {
    document.documentElement.lang = lang === 'mr' ? 'mr' : 'en';

    let cancelled = false;

    const processNodes = async (root) => {
      const textNodes = collectTextNodes(root);

      if (lang === 'en') {
        for (const node of textNodes) {
          if (originalTextMap.has(node)) {
            const orig = originalTextMap.get(node);
            if (node.nodeValue !== orig) {
              node.nodeValue = orig;
            }
          }
        }
        return;
      }

      const apiPending = [];

      for (const node of textNodes) {
        if (!originalTextMap.has(node)) {
          originalTextMap.set(node, node.nodeValue);
        }
        const sourceText = originalTextMap.get(node);
        const trimmed = sourceText.trim();

        // Skip short tokens, pure symbols/numbers, or strings already in Devanagari
        if (
          trimmed.length < 2 ||
          /[\u0900-\u097F]/.test(trimmed) ||
          /^[\d\s\-_./:#@+(),•–—%|]+$/.test(trimmed)
        ) {
          continue;
        }

        const leading = sourceText.match(/^\s*/)?.[0] || '';
        const trailing = sourceText.match(/\s*$/)?.[0] || '';

        const instant = getGlossaryMarathi(trimmed);
        if (instant) {
          const formatted = `${leading}${instant}${trailing}`;
          if (node.nodeValue !== formatted) {
            node.nodeValue = formatted;
          }
        } else if (/[A-Za-z]{2,}/.test(trimmed) && trimmed.length <= 220) {
          apiPending.push({ node, trimmed, leading, trailing });
        }
      }

      // Deduplicate & translate remaining visible strings gently via open-source API
      const uniqueStrings = [...new Set(apiPending.map((item) => item.trimmed))].slice(0, 35);
      if (uniqueStrings.length === 0) return;

      await Promise.all(
        uniqueStrings.map(async (phrase) => {
          const translated = await translateEnToMr(phrase);
          if (cancelled || !translated || translated === phrase) return;

          for (const item of apiPending) {
            if (item.trimmed === phrase && originalTextMap.get(item.node)?.trim() === phrase) {
              item.node.nodeValue = `${item.leading}${translated}${item.trailing}`;
            }
          }
        })
      );
    };

    const runTimer = setTimeout(() => {
      processNodes(document.body);
    }, 60);

    let mutationTimer = null;
    const observer = new MutationObserver(() => {
      clearTimeout(mutationTimer);
      mutationTimer = setTimeout(() => {
        if (!cancelled) processNodes(document.body);
      }, 120);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      cancelled = true;
      clearTimeout(runTimer);
      clearTimeout(mutationTimer);
      observer.disconnect();
    };
  }, [lang]);

  return null;
}
