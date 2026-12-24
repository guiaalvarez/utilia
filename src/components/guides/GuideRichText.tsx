import { ExternalLink } from 'lucide-react';
import { Fragment } from 'react';
import { Link } from 'react-router-dom';

interface GuideRichTextProps {
  text: string;
}

const TOKEN_REGEX =
  /(\[[^\]]+\]\((?:https?:\/\/[^)\s]+|\/[^)\s]*)\)|\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g;

/**
 * Remove marcações leves de links/negrito/itálico/código para contagem real de palavras e JSON-LD.
 */
export function stripGuideMarkup(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\((?:https?:\/\/[^)\s]+|\/[^)\s]*)\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*\n]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1');
}

/**
 * Renderiza links oficiais inline (externos), links contextuais internos (React Router),
 * negrito, itálico e trechos de código de forma segura.
 */
export function GuideRichText({ text }: GuideRichTextProps) {
  const parts = text.split(TOKEN_REGEX);

  return (
    <>
      {parts.map((part, idx) => {
        if (!part) return null;

        // Markdown link: [label](url)
        const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (linkMatch) {
          const [, label, href] = linkMatch;
          if (href.startsWith('/')) {
            return (
              <Link
                key={idx}
                to={href}
                className="font-semibold text-emerald-700 underline decoration-emerald-300 underline-offset-2 transition-colors hover:text-emerald-900 hover:decoration-emerald-600"
              >
                {label}
              </Link>
            );
          }
          return (
            <a
              key={idx}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-baseline gap-0.5 font-medium text-emerald-800 underline decoration-emerald-400/70 underline-offset-2 transition-colors hover:text-emerald-950"
            >
              <span>{label}</span>
              <ExternalLink className="inline h-3 w-3 shrink-0 translate-y-[1px]" aria-hidden="true" />
            </a>
          );
        }

        // Bold: **text** (renderiza recursivamente links ou código internos)
        const boldMatch = part.match(/^\*\*([^*]+)\*\*$/);
        if (boldMatch) {
          return (
            <strong key={idx} className="font-semibold text-slate-900">
              <GuideRichText text={boldMatch[1]} />
            </strong>
          );
        }

        // Italic: *text*
        const italicMatch = part.match(/^\*([^*\n]+)\*$/);
        if (italicMatch) {
          return (
            <em key={idx} className="italic text-slate-800">
              <GuideRichText text={italicMatch[1]} />
            </em>
          );
        }

        // Inline code: `code`
        const codeMatch = part.match(/^`([^`]+)`$/);
        if (codeMatch) {
          return (
            <code
              key={idx}
              className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.85em] text-slate-800"
            >
              {codeMatch[1]}
            </code>
          );
        }

        return <Fragment key={idx}>{part}</Fragment>;
      })}
    </>
  );
}
