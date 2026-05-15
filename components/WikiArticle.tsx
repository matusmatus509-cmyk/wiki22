'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { WikiArticleResponse, WikiSearchItem } from '@/lib/wiki-api';
import { fetchWikipediaSearchSuggestions } from '@/lib/wiki-api';

const encyclopediaDb: Record<number, string[]> = {
  1: ['auto', 'dom', 'hora', 'mesto', 'strom', 'vlak'],
  2: ['hrad', 'rieka', 'pes', 'jazyk', 'život'],
  3: ['dedina', 'svetlo', 'cesta', 'zvuk'],
  4: ['strom', 'človek', 'voda', 'les'],
  5: ['most', 'hudba', 'mesto', 'národ'],
  6: ['vlak', 'slovo', 'list', 'hrad'],
};

const SLOVAK_ALPHABET = [
  'A', 'Á', 'Ä', 'B', 'C', 'Č', 'D', 'Ď', 'DZ', 'DŽ',
  'E', 'É', 'F', 'G', 'H', 'CH', 'I', 'Í', 'J', 'K',
  'L', 'Ĺ', 'Ľ', 'M', 'N', 'Ň', 'O', 'Ó', 'Ô', 'P',
  'Q', 'R', 'Ŕ', 'S', 'Š', 'T', 'Ť', 'U', 'Ú', 'V',
  'W', 'X', 'Y', 'Ý', 'Z', 'Ž',
];

function splitSlovakCharacters(word: string): string[] {
  const chars: string[] = [];
  const upper = word.toUpperCase();

  let i = 0;

  while (i < upper.length) {
    const two = upper.slice(i, i + 2);

    if (two === 'CH') {
      chars.push('CH');
      i += 2;
      continue;
    }

    if (two === 'DZ') {
      chars.push('DZ');
      i += 2;
      continue;
    }

    chars.push(upper[i]);
    i += 1;
  }

  return chars;
}

function shouldForceWord(word: string) {
  const clean = word.replace(/[^\p{L}]/gu, '');

  if (clean.length < 3) return false;

  const chars = splitSlovakCharacters(clean);
  const position = Math.min(chars.length, 6);
  const char = chars[position - 1];

  if (!char) return false;

  const index = SLOVAK_ALPHABET.indexOf(char);

  return index !== -1 && index % 3 === 0;
}

function transformForceHtml(html: string) {
  const paragraphs = html.split('</p>');

  return paragraphs
    .map((paragraph, index) => {
      if (index === 0) {
        return paragraph + '</p>';
      }

      return (
        paragraph.replace(/\b([\p{L}\-]+)\b/gu, (word) => {
          if (!shouldForceWord(word)) {
            return word;
          }

          return `<a href="#" class="force-link">${word}</a>`;
        }) + '</p>'
      );
    })
    .join('');
}

interface Props {
  article: WikiArticleResponse;
  slug: string;
  forceMode?: boolean;
  isMainPage?: boolean;
}

function WikiHeader() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<WikiSearchItem[]>([]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    const timeout = setTimeout(async () => {
      const data = await fetchWikipediaSearchSuggestions(query);
      setResults(data);
    }, 250);

    return () => clearTimeout(timeout);
  }, [query]);

  return (
    <header className="sticky top-0 z-50 border-b border-[#c8ccd1] bg-white">
      <div className="px-4 py-3">
        <Link href="/Hlavná_stránka" className="text-[22px] text-[#202122]">
          Wikipédia
        </Link>
      </div>

      <div className="relative px-4 pb-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Hľadať na Wikipédii"
          className="h-[40px] w-full border border-[#a2a9b1] px-3"
        />

        {results.length > 0 && (
          <div className="absolute left-4 right-4 top-[54px] bg-white border border-[#c8ccd1]">
            {results.map((item) => (
              <Link
                key={item.key}
                href={`/${encodeURIComponent(item.key)}`}
                className="block border-b border-[#eaecf0] px-4 py-3"
              >
                <div className="text-[#3366cc]">{item.title}</div>
                <div className="text-sm text-[#54595d]">
                  {item.description}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}

export default function WikiArticle({
  article,
  forceMode,
}: Props) {
  const leadHtml = useMemo(() => {
    const html = article.lead.sections
      .map((section) => section.text)
      .join('');

    return forceMode ? transformForceHtml(html) : html;
  }, [article, forceMode]);

  return (
    <div className="min-h-screen bg-white text-[#202122]">
      <WikiHeader />

      <main className="mx-auto max-w-[850px] px-4 pb-20">
        <h1 className="border-b border-[#eaecf0] py-4 text-[1.8rem]">
          {article.lead.displaytitle.replace(/<[^>]+>/g, '')}
        </h1>

        <div
          className="wiki-content pt-4"
          dangerouslySetInnerHTML={{
            __html: leadHtml,
          }}
        />

        {article.remaining.sections.map((section) => (
          <section key={section.id} id={section.anchor}>
            {section.line && (
              <h2 className="mt-8 border-b border-[#eaecf0] pb-1 text-[1.5em]">
                {section.line}
              </h2>
            )}

            <div
              className="wiki-content"
              dangerouslySetInnerHTML={{
                __html: forceMode
                  ? transformForceHtml(section.text)
                  : section.text,
              }}
            />
          </section>
        ))}
      </main>

      <style jsx global>{`
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
          font-size: 1.1rem;
          line-height: 1.65;
          color: #202122;
        }

        .wiki-content a {
          color: #3366cc;
          text-decoration: none;
        }

        .force-link {
          color: #3366cc !important;
        }

        .wiki-content img {
          max-width: 100%;
          height: auto;
        }
      `}</style>
    </div>
  );
}
