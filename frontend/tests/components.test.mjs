import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./helpers/jsx-loader.mjs', import.meta.url);

const React = (await import('react')).default;
const { flushSync } = await import('react-dom');
const { createRoot } = await import('react-dom/client');
const { renderToStaticMarkup } = await import('react-dom/server');
const { LanguageProvider, translations } = await import('@/shared/i18n');
const { MemoryRouter } = await import('react-router-dom');
const ErrorBoundary = (await import('@/shared/ui/ErrorBoundary.jsx')).default;
const {
  default: Modal,
  acquireModalScrollLock,
  resetModalScrollLockForTests,
} = await import('@/shared/ui/Modal.jsx');
const Toast = (await import('@/shared/ui/Toast.jsx')).default;
const ContactUsSection = (await import('@/shared/ui/ContactUsSection.jsx')).default;
const CampaignCard = (await import('@/modules/campaign-media/components/CampaignCard.jsx')).default;
const AttentionQuizCard = (await import('@/modules/anti-cheat-quiz/components/AttentionQuizCard.jsx')).default;
const MarketSurveyStep = (await import('@/modules/anti-cheat-quiz/components/MarketSurveyStep.jsx')).default;
const AntiScrubPlayer = (await import('@/modules/anti-cheat-quiz/components/AntiScrubPlayer.jsx')).default;
const CampaignCreateModal = (await import('@/modules/campaign-media/components/CampaignCreateModal.jsx')).default;
const PayoutStatusBadge = (await import('@/modules/payout-disbursement/components/PayoutStatusBadge.jsx')).default;
const RegisterForm = (await import('@/modules/auth-identity/components/RegisterForm.jsx')).default;
const AdminUsersPage = (await import('@/modules/auth-identity/pages/AdminUsersPage.jsx')).default;
const AdminOperationsPage = (await import('@/modules/analytics-reporting/pages/AdminOperationsPage.jsx')).default;
const {
  formatFileSize,
  validateKybDocumentFile,
  validateCampaignVideoFile,
  KYB_DOCUMENT_MAX_BYTES,
  CAMPAIGN_VIDEO_MAX_BYTES,
} = await import('@/shared/utils/fileValidation.js');

function renderWithLang(element) {
  return renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(LanguageProvider, null, element)
    )
  );
}

function collectLeafEntries(obj, prefix = '') {
  return Object.entries(obj).flatMap(([key, val]) => {
    const next = prefix ? `${prefix}.${key}` : key;
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      return collectLeafEntries(val, next);
    }
    return [[next, val]];
  });
}

test('translations maintain English and Amharic key parity', () => {
  const enEntries = new Map(collectLeafEntries(translations.en));
  const amEntries = new Map(collectLeafEntries(translations.am));

  for (const [key] of enEntries) {
    assert.equal(amEntries.has(key), true, `Missing Amharic translation key: ${key}`);
  }
});

test('ErrorBoundary renders children normally and exposes recovery UI state on errors', () => {
  const okHtml = renderToStaticMarkup(
    React.createElement(ErrorBoundary, null, React.createElement('span', null, 'Loaded Workspace'))
  );
  assert.equal(okHtml.includes('Loaded Workspace'), true);

  const nextState = ErrorBoundary.getDerivedStateFromError(new Error('Chunk load failure'));
  assert.equal(nextState.hasError, true);
  assert.equal(nextState.error?.message, 'Chunk load failure');

  const boundaryInstance = new ErrorBoundary({});
  boundaryInstance.state = nextState;
  const fallbackHtml = renderToStaticMarkup(boundaryInstance.render());
  assert.equal(fallbackHtml.includes('Something went wrong'), true);
  // Raw error strings must stay hidden in non-DEV builds
  assert.equal(fallbackHtml.includes('Chunk load failure'), false);
});

test('CampaignCard renders ETB reward, stream duration, pool progress, and ignores empty input', () => {
  assert.equal(renderWithLang(React.createElement(CampaignCard, { campaign: null })), '');

  const html = renderWithLang(
    React.createElement(CampaignCard, {
      campaign: {
        id: 42,
        title: 'Ethio Telecom 5G Showcase',
        reward_per_view: 5,
        duration_seconds: 30,
        budget: 1000,
        remaining_budget: 500,
      },
    })
  );

  assert.equal(html.includes('Ethio Telecom 5G Showcase'), true);
  assert.equal(html.includes('+5.00 ETB'), true);
  assert.equal(html.includes('30s'), true);
  assert.equal(html.includes('width:50%'), true);
});

test('AttentionQuizCard renders options, countdown state, and disables submit until selected', () => {
  const html = renderWithLang(
    React.createElement(AttentionQuizCard, {
      isActive: true,
      question: {
        id: 9,
        question_text: 'Which mobile wallet was featured?',
        options: ['Telebirr', 'CBE Birr', 'Amole', 'M-Pesa'],
      },
      onSubmit: () => {},
    })
  );

  assert.equal(html.includes('Which mobile wallet was featured?'), true);
  assert.equal(html.includes('15s'), true);
  for (const option of ['Telebirr', 'CBE Birr', 'Amole', 'M-Pesa']) {
    assert.equal(html.includes(option), true);
  }
  assert.equal(html.includes('disabled=""'), true);
});

test('AntiScrubPlayer hardens video playback against manual seeking and fails closed without playable media', () => {
  const videoHtml = renderWithLang(
    React.createElement(AntiScrubPlayer, {
      videoUrl: 'https://cdn.example.com/ad.mp4',
      duration: 30,
      sessionId: 'sess-001',
    })
  );

  assert.equal(videoHtml.includes('<video'), true);
  assert.equal(videoHtml.includes('https://cdn.example.com/ad.mp4'), true);
  assert.equal(videoHtml.includes('playsInline=""') || videoHtml.includes('playsinline=""'), true);
  assert.equal(videoHtml.includes('object-contain'), true);
  assert.equal(/\scontrols(?:=|\s|>)/.test(videoHtml), false);
  assert.equal(videoHtml.includes('Skips:'), false);
  assert.equal(videoHtml.includes('Skip Attempts:'), false);

  const errorHtml = renderWithLang(
    React.createElement(AntiScrubPlayer, {
      videoUrl: '',
      duration: 15,
      sessionId: 'sess-002',
    })
  );
  assert.equal(errorHtml.includes('0s / 15s'), true);
  assert.equal(errorHtml.includes(translations.en.quest.videoErrorTitle), true);
  assert.equal(errorHtml.includes(translations.en.quest.retryStream), true);
  assert.equal(errorHtml.includes('<video'), false);
});

test('PayoutStatusBadge and ContactUsSection render status tones and support form sections', () => {
  const badgeHtml = renderWithLang(React.createElement(PayoutStatusBadge, { status: 'completed' }));
  assert.equal(badgeHtml.includes('Disbursed') || badgeHtml.includes('completed'), true);

  const contactHtml = renderWithLang(React.createElement(ContactUsSection, null));
  assert.equal(contactHtml.includes('<form'), true);
  assert.equal(contactHtml.includes('id="contact"'), true);
  assert.equal(contactHtml.includes(translations.en.landing.contactSection.tabPayout), true);
  assert.equal(contactHtml.includes(translations.en.landing.contactSection.tabViewer), true);
});

test('RegisterForm offers viewer and advertiser roles and Admin pages render headers cleanly', () => {
  const regHtml = renderWithLang(React.createElement(RegisterForm, {}));
  assert.equal(regHtml.includes(translations.en.auth.roleViewerTab), true);
  assert.equal(regHtml.includes(translations.en.auth.roleAdvertiserTab), true);

  const usersHtml = renderWithLang(React.createElement(AdminUsersPage, {}));
  assert.equal(usersHtml.includes(translations.en.adminUsers.title.replaceAll('&', '&amp;')), true);

  const ticketsHtml = renderWithLang(React.createElement(AdminOperationsPage, { section: 'tickets' }));
  assert.equal(ticketsHtml.includes(translations.en.adminOps.ticketsTitle), true);

  const depositsHtml = renderWithLang(React.createElement(AdminOperationsPage, { section: 'deposits' }));
  assert.equal(depositsHtml.includes(translations.en.adminOps.depositsTitle), true);

  const auditHtml = renderWithLang(React.createElement(AdminOperationsPage, { section: 'audit' }));
  assert.equal(auditHtml.includes(translations.en.adminOps.auditTitle), true);
});

test('CampaignCreateModal renders custom watch duration controls safely', () => {
  const modalHtml = renderWithLang(
    React.createElement(CampaignCreateModal, {
      isOpen: true,
      onClose: () => {},
    })
  );

  assert.equal(modalHtml.includes(translations.en.advertiser.createCampaignModal), true);
  assert.equal(modalHtml.includes('min="5"'), true);
  assert.equal(modalHtml.includes('max="300"'), true);
});

test('AntiScrubPlayer supports full-screen theater sizing and native fullscreen toggle control', () => {
  const theaterHtml = renderWithLang(
    React.createElement(AntiScrubPlayer, {
      videoUrl: 'https://cdn.example.com/ad.mp4',
      duration: 15,
      sessionId: 'sess-fs',
      fullScreenMode: true,
      isFullscreen: false,
      onToggleFullscreen: () => {},
    })
  );

  assert.equal(theaterHtml.includes('h-[62vh]'), true);
  assert.equal(theaterHtml.includes(translations.en.quest.enterFullscreen), true);
});

test('MarketSurveyStep renders unchecked-by-default explicit opt-in consent checkbox', () => {
  const html = renderWithLang(
    React.createElement(MarketSurveyStep, {
      survey: { question: 'Try again?', options: ['Yes', 'No'] },
      campaignTitle: 'Tomoca Coffee',
      onSubmit: () => {},
      onSkip: () => {},
    })
  );

  assert.equal(html.includes('type="checkbox"'), true);
  assert.equal(html.includes('checked=""'), false);
  assert.equal(html.includes(translations.en.quest.surveyOptInLabel), true);
});

test('fileValidation guards KYB documents and campaign videos cleanly by MIME, extension, and size', () => {
  assert.deepEqual(validateKybDocumentFile({ name: 'license.pdf', type: 'application/pdf', size: 1024 }), {
    ok: true,
    errorType: null,
  });
  assert.deepEqual(validateKybDocumentFile({ name: 'scan.png', type: 'image/png', size: 2048 }), {
    ok: true,
    errorType: null,
  });
  assert.deepEqual(validateKybDocumentFile({ name: 'bad.exe', type: 'application/x-msdownload', size: 1024 }), {
    ok: false,
    errorType: 'type',
  });
  assert.deepEqual(
    validateKybDocumentFile({ name: 'huge.pdf', type: 'application/pdf', size: KYB_DOCUMENT_MAX_BYTES + 1 }),
    { ok: false, errorType: 'size' }
  );

  assert.deepEqual(validateCampaignVideoFile({ name: 'ad.mp4', type: 'video/mp4', size: 1024 * 1024 }), {
    ok: true,
    errorType: null,
  });
  assert.deepEqual(validateCampaignVideoFile({ name: 'clip.mov', type: 'video/quicktime', size: 1024 * 1024 }), {
    ok: false,
    errorType: 'type',
  });
  assert.deepEqual(
    validateCampaignVideoFile({ name: 'huge.webm', type: 'video/webm', size: CAMPAIGN_VIDEO_MAX_BYTES + 1 }),
    { ok: false, errorType: 'size' }
  );
  assert.equal(formatFileSize(1536), '2 KB');
  assert.equal(formatFileSize(2 * 1024 * 1024), '2.0 MB');
});

test('Modal renders close control without title and Toast exposes semantic ARIA live roles', () => {
  const modalHtml = renderToStaticMarkup(
    React.createElement(
      Modal,
      {
        isOpen: true,
        onClose: () => {},
      },
      React.createElement('p', null, 'Untitled dialog body')
    )
  );
  assert.equal(modalHtml.includes('role="dialog"'), true);
  assert.equal(modalHtml.includes('aria-modal="true"'), true);
  assert.equal(modalHtml.includes('aria-label="Close"'), true);
  assert.equal(modalHtml.includes('type="button"'), true);

  // Verify nested modal scroll lock reference counting
  const previousDocument = globalThis.document;
  globalThis.document = { body: { style: { overflow: '' } } };
  try {
    resetModalScrollLockForTests();
    const releaseFirst = acquireModalScrollLock();
    const releaseSecond = acquireModalScrollLock();
    assert.equal(globalThis.document.body.style.overflow, 'hidden');

    releaseFirst();
    assert.equal(globalThis.document.body.style.overflow, 'hidden');

    releaseSecond();
    assert.equal(globalThis.document.body.style.overflow, '');
  } finally {
    resetModalScrollLockForTests();
    if (previousDocument === undefined) {
      delete globalThis.document;
    } else {
      globalThis.document = previousDocument;
    }
  }

  const errToastHtml = renderToStaticMarkup(
    React.createElement(Toast, {
      message: 'Settlement failed',
      type: 'error',
      onClose: () => {},
    })
  );
  assert.equal(errToastHtml.includes('role="alert"'), true);
  assert.equal(errToastHtml.includes('aria-live="assertive"'), true);
  assert.equal(errToastHtml.includes('aria-label="Close notification"'), true);

  const okToastHtml = renderToStaticMarkup(
    React.createElement(Toast, {
      message: 'Reward credited',
      type: 'success',
      onClose: () => {},
    })
  );
  assert.equal(okToastHtml.includes('role="status"'), true);
  assert.equal(okToastHtml.includes('aria-live="polite"'), true);
});

test('Modal preserves active focus across inline onClose re-renders, invokes latest Escape callback, and restores opener focus on close', async () => {
  class HTMLIFrameElement {}
  class MockElement {
    constructor(tag, doc) {
      this.tagName = tag.toUpperCase();
      this.nodeType = 1;
      this.ownerDocument = doc;
      this.children = [];
      this.style = {};
      this.attributes = {};
      this.parentNode = null;
      this.isConnected = true;
      this.offsetParent = {};
    }
    get childNodes() {
      return this.children;
    }
    get firstChild() {
      return this.children[0] || null;
    }
    get nextSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.children.indexOf(this);
      return this.parentNode.children[idx + 1] || null;
    }
    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    }
    removeChild(child) {
      this.children = this.children.filter((x) => x !== child);
      child.parentNode = null;
      return child;
    }
    insertBefore(child, refNode) {
      child.parentNode = this;
      const idx = refNode ? this.children.indexOf(refNode) : -1;
      if (idx >= 0) {
        this.children.splice(idx, 0, child);
      } else {
        this.children.push(child);
      }
      return child;
    }
    contains(target) {
      let cur = target;
      while (cur) {
        if (cur === this) return true;
        cur = cur.parentNode;
      }
      return false;
    }
    setAttribute(k, v) {
      this.attributes[k] = String(v);
    }
    removeAttribute(k) {
      delete this.attributes[k];
    }
    addEventListener() {}
    removeEventListener() {}
    focus() {
      this.ownerDocument.activeElement = this;
    }
    querySelectorAll() {
      const out = [];
      const walk = (node) => {
        for (const c of node.children || []) {
          if (c.nodeType === 1) {
            if ((c.tagName === 'BUTTON' || c.tagName === 'INPUT') && !c.disabled) {
              out.push(c);
            }
            walk(c);
          }
        }
      };
      walk(this);
      return out;
    }
  }
  class MockText {
    constructor(text, doc) {
      this.nodeType = 3;
      this.nodeValue = text;
      this.ownerDocument = doc;
      this.parentNode = null;
    }
  }

  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const prevGetComputedStyle = globalThis.getComputedStyle;
  const prevRaf = globalThis.requestAnimationFrame;
  const prevCancelRaf = globalThis.cancelAnimationFrame;

  const listeners = {};
  const rafQueue = [];
  const win = {
    HTMLIFrameElement,
    addEventListener(type, fn) {
      (listeners[type] ||= []).push(fn);
    },
    removeEventListener(type, fn) {
      listeners[type] = (listeners[type] || []).filter((x) => x !== fn);
    },
    event: undefined,
  };
  const doc = {
    nodeType: 9,
    defaultView: win,
    HTMLIFrameElement,
    documentElement: null,
    body: null,
    activeElement: null,
    createElement(tag) {
      return new MockElement(tag, doc);
    },
    createElementNS(_ns, tag) {
      return new MockElement(tag, doc);
    },
    createTextNode(text) {
      return new MockText(text, doc);
    },
    createComment(text) {
      return new MockText(text, doc);
    },
    addEventListener() {},
    removeEventListener() {},
  };
  doc.documentElement = new MockElement('html', doc);
  doc.body = new MockElement('body', doc);
  doc.documentElement.appendChild(doc.body);

  const opener = doc.createElement('button');
  doc.body.appendChild(opener);
  opener.focus();

  const container = doc.createElement('div');
  doc.body.appendChild(container);

  globalThis.document = doc;
  globalThis.window = win;
  globalThis.getComputedStyle = () => ({ getPropertyValue: () => '' });
  globalThis.requestAnimationFrame = (cb) => {
    rafQueue.push(cb);
    return rafQueue.length;
  };
  globalThis.cancelAnimationFrame = () => {};

  const flushRafs = () => {
    while (rafQueue.length > 0) {
      rafQueue.shift()(0);
    }
  };

  resetModalScrollLockForTests();
  const root = createRoot(container);
  let latestCloseCalls = 0;

  try {
    flushSync(() => {
      root.render(
        React.createElement(
          Modal,
          { isOpen: true, title: 'Settings', onClose: () => {} },
          React.createElement('input', { type: 'text', name: 'tin', value: '', readOnly: true })
        )
      );
    });
    flushRafs();

    const inputEl = doc.body.querySelectorAll().find((el) => el.tagName === 'INPUT');
    assert.ok(inputEl);
    inputEl.focus();
    assert.equal(doc.activeElement, inputEl);
    assert.equal(doc.body.style.overflow, 'hidden');

    // Re-render open modal with brand new inline onClose prop (simulates form typing re-render)
    flushSync(() => {
      root.render(
        React.createElement(
          Modal,
          {
            isOpen: true,
            title: 'Settings',
            onClose: () => {
              latestCloseCalls += 1;
            },
          },
          React.createElement('input', { type: 'text', name: 'tin', value: '0041289451', readOnly: true })
        )
      );
    });
    flushRafs();

    assert.equal(doc.activeElement, inputEl, 'Parent re-render must not yank focus off active modal input');
    assert.equal(doc.body.style.overflow, 'hidden');

    // Pressing Escape must invoke latest onClose callback via ref
    for (const fn of listeners.keydown || []) {
      fn({ key: 'Escape', preventDefault() {} });
    }
    assert.equal(latestCloseCalls, 1);

    // Closing modal must restore focus to original opener button, not inside-modal element
    flushSync(() => {
      root.render(
        React.createElement(
          Modal,
          { isOpen: false, title: 'Settings', onClose: () => {} },
          React.createElement('input', { type: 'text', name: 'tin', value: '0041289451', readOnly: true })
        )
      );
    });
    assert.equal(doc.activeElement, opener);
    assert.equal(doc.body.style.overflow, '');
  } finally {
    flushSync(() => {
      root.unmount();
    });
    await new Promise((resolve) => setTimeout(resolve, 20));
    resetModalScrollLockForTests();
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
    if (prevWin === undefined) delete globalThis.window;
    else globalThis.window = prevWin;
    if (prevGetComputedStyle === undefined) delete globalThis.getComputedStyle;
    else globalThis.getComputedStyle = prevGetComputedStyle;
    if (prevRaf === undefined) delete globalThis.requestAnimationFrame;
    else globalThis.requestAnimationFrame = prevRaf;
    if (prevCancelRaf === undefined) delete globalThis.cancelAnimationFrame;
    else globalThis.cancelAnimationFrame = prevCancelRaf;
  }
});
