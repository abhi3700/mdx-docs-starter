import { isValidElement, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight, Check, Copy, FileText, Folder, Info, KeyRound, Lightbulb, TriangleAlert, Zap,
} from 'lucide-react';
import { withBase } from './urls.js';

const cardIcons = {
  bolt: Zap,
  'file-text': FileText,
  folder: Folder,
  key: KeyRound,
};

function assetUrl(url) {
  return url?.startsWith('/') && !url.startsWith('//') ? withBase(url) : url;
}

function Link({ href, ...props }) {
  return <a {...props} href={assetUrl(href)} />;
}

function Image({ src, ...props }) {
  return <img {...props} src={assetUrl(src)} />;
}

function CardGroup({ cols = 2, children }) {
  return <div className="card-group" data-cols={cols}>{children}</div>;
}

function Card({ title, icon, href, children }) {
  const Icon = Object.hasOwn(cardIcons, icon) ? cardIcons[icon] : null;
  const content = (
    <>
      {Icon && <Icon aria-hidden="true" className="doc-card-icon" size={20} />}
      <span className="doc-card-title">{title}</span>
      <div className="doc-card-content">{children}</div>
      {href && <ArrowUpRight aria-hidden="true" className="doc-card-arrow" size={16} />}
    </>
  );

  return href
    ? <Link className="doc-card" href={href}>{content}</Link>
    : <div className="doc-card">{content}</div>;
}

function Callout({ tone, icon: Icon, title, children }) {
  return (
    <aside className="callout" data-tone={tone}>
      <Icon aria-hidden="true" className="callout-icon" size={18} />
      <div className="callout-body">
        {title && <strong>{title}</strong>}
        {children}
      </div>
    </aside>
  );
}

function Note(props) {
  return <Callout {...props} tone="note" icon={Info} />;
}

function Tip(props) {
  return <Callout {...props} tone="tip" icon={Lightbulb} />;
}

function Warning(props) {
  return <Callout {...props} tone="warning" icon={TriangleAlert} />;
}

function Steps({ children }) {
  return <ol className="steps">{children}</ol>;
}

function Step({ title, children }) {
  return (
    <li className="step">
      <div className="step-content">
        {title && <p className="step-title">{title}</p>}
        {children}
      </div>
    </li>
  );
}

function CodeBlock({ children, ...props }) {
  const code = useRef(null);
  const [copyState, setCopyState] = useState('idle');
  const codeClass = isValidElement(children) ? children.props.className : '';
  const language = codeClass?.match(/(?:^|\s)language-([\w+#-]+)/)?.[1] ?? 'text';

  useEffect(() => {
    if (copyState === 'idle') return;
    const timeout = window.setTimeout(() => setCopyState('idle'), 2000);
    return () => window.clearTimeout(timeout);
  }, [copyState]);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code.current.textContent);
      setCopyState('copied');
    } catch {
      setCopyState('failed');
    }
  }

  const CopyIcon = copyState === 'copied' ? Check : Copy;
  const labels = { idle: 'Copy', copied: 'Copied', failed: 'Copy failed' };
  return (
    <div className="code-block">
      <div className="code-block-toolbar">
        <span className="code-block-language">{language}</span>
        <button className="code-block-copy" type="button" onClick={copyCode}>
          <CopyIcon aria-hidden="true" size={15} />
          <span aria-live="polite">{labels[copyState]}</span>
        </button>
      </div>
      <pre {...props} ref={code}>{children}</pre>
    </div>
  );
}

export const mdxComponents = {
  a: Link,
  img: Image,
  pre: CodeBlock,
  Card,
  CardGroup,
  Note,
  Tip,
  Warning,
  Steps,
  Step,
};
