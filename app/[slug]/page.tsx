import { notFound } from 'next/navigation';
import WikiArticle from '@/components/WikiArticle';
import {
  fetchWikipediaArticle,
  fetchWikipediaMainPage,
} from '@/lib/wiki-api';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{
    slug: string;
  }>;

  searchParams: Promise<{
    force?: string;
  }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;

  return {
    title: `${decodeURIComponent(slug.replace(/_/g, ' '))} – Wikipédia`,
    description: 'Slobodná encyklopédia',
  };
}

export default async function Page({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const query = await searchParams;

  const decodedSlug = decodeURIComponent(slug);
  const forceMode = query.force === '1';

  try {
    if (decodedSlug === 'Hlavná_stránka') {
      const mainPage = await fetchWikipediaMainPage();

      return (
        <WikiArticle
          article={mainPage}
          slug={decodedSlug}
          forceMode={forceMode}
          isMainPage
        />
      );
    }

    const article = await fetchWikipediaArticle(decodedSlug);

    if (!article) {
      notFound();
    }

    return (
      <WikiArticle
        article={article}
        slug={decodedSlug}
        forceMode={forceMode}
      />
    );
  } catch (error) {
    notFound();
  }
}
