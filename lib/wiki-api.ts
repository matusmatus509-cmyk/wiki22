export interface WikiSection {
  id: number;
  anchor: string;
  line: string;
  text: string;
}

export interface WikiArticleResponse {
  lead: {
    displaytitle: string;
    sections: WikiSection[];
  };

  remaining: {
    sections: WikiSection[];
  };
}

export interface WikiSearchItem {
  key: string;
  title: string;
  description: string;
  thumbnail?: string;
}

const API_BASE = 'https://sk.wikipedia.org/api/rest_v1';

export async function fetchWikipediaArticle(
  slug: string,
): Promise<WikiArticleResponse | null> {
  const normalized = slug.replace(/ /g, '_');

  const response = await fetch(
    `${API_BASE}/page/mobile-sections/${encodeURIComponent(normalized)}`,
    {
      next: {
        revalidate: 60,
      },
    },
  );

  if (!response.ok) {
    return null;
  }

  return response.json();
}

export async function fetchWikipediaMainPage(): Promise<WikiArticleResponse> {
  const article = await fetchWikipediaArticle('Hlavná_stránka');

  if (!article) {
    throw new Error('Nepodarilo sa načítať hlavnú stránku');
  }

  return article;
}

export async function fetchWikipediaSearchSuggestions(
  query: string,
): Promise<WikiSearchItem[]> {
  if (!query.trim()) {
    return [];
  }

  const response = await fetch(
    `${API_BASE}/page/search/${encodeURIComponent(query)}`,
  );

  if (!response.ok) {
    return [];
  }

  const data = await response.json();

  return (data.pages || []).map((item: any) => ({
    key: item.key,
    title: item.title,
    description: item.description || '',
    thumbnail: item.thumbnail?.url,
  }));
}
