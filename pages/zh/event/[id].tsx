import { eventPaths, eventProps } from '@/lib/pageProps';
export { default } from '@/pages/event/[id]';
export const getStaticPaths = eventPaths;
export const getStaticProps = eventProps('zh');
