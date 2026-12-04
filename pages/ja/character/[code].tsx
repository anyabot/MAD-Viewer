import { characterPaths, characterProps } from '@/lib/pageProps';
export { default } from '@/pages/character/[code]';
export const getStaticPaths = characterPaths;
export const getStaticProps = characterProps('ja');
