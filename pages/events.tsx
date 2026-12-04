import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { Seo } from '@/components/seo';
import { hrefFor } from '@/lib/langPath';

export default function EventsRedirect() {
  const router = useRouter();
  useEffect(() => {
    void router.replace(hrefFor(router, '/stages?mode=event'));
  }, [router]);
  return <Seo noindex />;
}
