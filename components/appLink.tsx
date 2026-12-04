import NextLink from 'next/link';
import { forwardRef, type ComponentProps } from 'react';
import { useRouteLang } from '@/lib/i18n';
import { localizeHref } from '@/lib/langPath';

// Hover and touch still prefetch; only the fetch of every route linked in the viewport goes.
export default forwardRef<HTMLAnchorElement, ComponentProps<typeof NextLink>>(function AppLink({ href, ...props }, ref) {
  const lang = useRouteLang();
  return <NextLink ref={ref} prefetch={false} href={localizeHref(href, lang)} {...props} />;
});
